"use client";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "./ConnectButton";

const ADDR = (process.env.NEXT_PUBLIC_CONTRACT_ADDRESS || "0x0") as `0x${string}`;
const ABI = [
  { name: "join", type: "function", stateMutability: "nonpayable", inputs: [], outputs: [] },
  { name: "claimDailyXP", type: "function", stateMutability: "nonpayable", inputs: [], outputs: [] },
  { name: "getStats", type: "function", stateMutability: "view", inputs: [{ name: "user", type: "address" }], outputs: [{ name: "xp", type: "uint256" }, { name: "level", type: "string" }, { name: "canClaimAt", type: "uint256" }, { name: "canClaim", type: "bool" }] },
  { name: "getLeaderboard", type: "function", stateMutability: "view", inputs: [{ name: "count", type: "uint256" }], outputs: [{ type: "tuple[]", components: [{ name: "wallet", type: "address" }, { name: "xp", type: "uint256" }, { name: "rank", type: "uint256" }, { name: "lastClaim", type: "uint256" }, { name: "joinedAt", type: "uint256" }] }] },
  { name: "registered", type: "function", stateMutability: "view", inputs: [{ name: "", type: "address" }], outputs: [{ type: "bool" }] },
  { name: "totalPlayers", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
] as const;

const fmt = (a: string) => `${a.slice(0,6)}...${a.slice(-4)}`;
const RANK_MEDAL = ["🥇","🥈","🥉"];
const LEVEL_COLOR: Record<string,string> = { "Arc God":"text-yellow-400","Legend":"text-purple-400","Veteran":"text-blue-400","Builder":"text-green-400","Explorer":"text-cyan-400","Newbie":"text-gray-400" };

export default function App() {
  const { address, isConnected } = useAccount();
  const { data: lb } = useReadContract({ address: ADDR, abi: ABI, functionName: "getLeaderboard", args: [BigInt(20)] });
  const { data: stats, refetch } = useReadContract({ address: ADDR, abi: ABI, functionName: "getStats", args: address ? [address] : undefined, query: { enabled: !!address } });
  const { data: isReg } = useReadContract({ address: ADDR, abi: ABI, functionName: "registered", args: address ? [address] : undefined, query: { enabled: !!address } });
  const { data: total } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalPlayers" });
  const { writeContract, data: txHash, isPending } = useWriteContract();
  const { isSuccess } = useWaitForTransactionReceipt({ hash: txHash });
  if (isSuccess) refetch();

  return (
    <div className="min-h-screen bg-gray-950 text-white flex flex-col">
      <header className="border-b border-gray-800 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-2xl">🏆</span><span className="font-bold text-lg">Arc Rank</span>
          <span className="text-xs bg-yellow-500/20 text-yellow-400 border border-yellow-500/30 px-2 py-0.5 rounded-full">{total?.toString() ?? "0"} players</span>
        </div>
        <ConnectButton />
      </header>
      <main className="flex-1 max-w-2xl mx-auto w-full px-4 py-8 space-y-6">
        <div className="text-center space-y-2">
          <h1 className="text-4xl font-extrabold bg-gradient-to-br from-yellow-300 to-orange-500 bg-clip-text text-transparent">Reputation Rank 🏆</h1>
          <p className="text-gray-400">Earn XP daily. Climb the leaderboard. Reach Arc God.</p>
        </div>
        {isConnected && !isReg && (
          <button onClick={()=>writeContract({address:ADDR,abi:ABI,functionName:"join"})} disabled={isPending} className="w-full py-3 font-bold rounded-xl bg-gradient-to-r from-yellow-400 to-orange-500 text-black hover:opacity-90 disabled:opacity-40">
            {isPending?"Joining...":"Join & Start Ranking"}
          </button>
        )}
        {isConnected && isReg && stats && (
          <div className="bg-gray-900 border border-yellow-500/30 rounded-2xl p-6 space-y-4">
            <div className="text-center">
              <div className={`text-2xl font-extrabold ${LEVEL_COLOR[stats[1]] ?? "text-gray-400"}`}>{stats[1]}</div>
              <div className="text-4xl font-black mt-1">{stats[0].toString()} <span className="text-lg font-normal text-gray-500">XP</span></div>
            </div>
            <button onClick={()=>writeContract({address:ADDR,abi:ABI,functionName:"claimDailyXP"})} disabled={!stats[3]||isPending} className="w-full py-3 font-bold rounded-xl bg-yellow-500 text-black hover:bg-yellow-400 disabled:opacity-40 disabled:cursor-not-allowed">
              {isPending?"Claiming...":(stats[3]?"Claim Daily XP (+10)":"Already claimed today")}
            </button>
          </div>
        )}
        <div className="space-y-2">
          <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider">Leaderboard</h2>
          {lb?.map((p,i)=>(
            <div key={i} className={`flex items-center gap-4 bg-gray-900 border rounded-xl px-4 py-3 ${address?.toLowerCase()===p.wallet.toLowerCase()?"border-yellow-500/50":"border-gray-800"}`}>
              <span className="text-xl w-8 text-center">{RANK_MEDAL[i] ?? `#${i+1}`}</span>
              <span className="font-mono text-gray-300 flex-1">{fmt(p.wallet)}</span>
              <span className="font-bold text-yellow-400">{p.xp.toString()} XP</span>
            </div>
          ))}
          {(!lb||lb.length===0)&&<p className="text-center text-gray-600 py-8">No players yet. Be first!</p>}
        </div>
      </main>
      <footer className="border-t border-gray-800 py-4 text-center text-gray-600 text-sm">Built on <a href="https://arc.network" className="text-yellow-400 hover:underline">Arc Network</a> · <a href={`https://testnet.arcscan.app/address/${ADDR}`} target="_blank" rel="noopener noreferrer" className="text-yellow-400 hover:underline">Contract</a></footer>
    </div>
  );
}
