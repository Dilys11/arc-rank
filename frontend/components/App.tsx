"use client";
import { useEffect, useState } from "react";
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
const LEVEL_COLOR: Record<string,string> = {
  "Arc God": "text-yellow-300", "Legend": "text-purple-400", "Veteran": "text-blue-400",
  "Builder": "text-green-400", "Explorer": "text-cyan-400", "Newbie": "text-gray-400",
};
const LEVEL_EMOJI: Record<string,string> = {
  "Arc God": "👑", "Legend": "⚡", "Veteran": "🔥", "Builder": "🔨", "Explorer": "🧭", "Newbie": "🌱",
};
const XP_THRESHOLDS: Record<string, number> = {
  "Newbie": 0, "Explorer": 100, "Builder": 500, "Veteran": 2000, "Legend": 5000, "Arc God": 10000,
};
const LEVEL_ORDER = ["Newbie","Explorer","Builder","Veteran","Legend","Arc God"];

function xpProgress(xp: number, level: string): number {
  const idx = LEVEL_ORDER.indexOf(level);
  if (idx === LEVEL_ORDER.length - 1) return 100;
  const cur = XP_THRESHOLDS[level];
  const next = XP_THRESHOLDS[LEVEL_ORDER[idx + 1]];
  return Math.min(100, Math.round(((xp - cur) / (next - cur)) * 100));
}

function Countdown({ canClaimAt }: { canClaimAt: bigint }) {
  const [remaining, setRemaining] = useState("");
  useEffect(() => {
    const update = () => {
      const diff = Number(canClaimAt) * 1000 - Date.now();
      if (diff <= 0) { setRemaining(""); return; }
      const h = Math.floor(diff / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      setRemaining(`${h}h ${m}m ${s}s`);
    };
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, [canClaimAt]);
  if (!remaining) return null;
  return <span className="text-xs text-gray-500 block text-center mt-1">Next claim in {remaining}</span>;
}

export default function App() {
  const { address, isConnected } = useAccount();

  const { data: lb, refetch: refetchLb } = useReadContract({
    address: ADDR, abi: ABI, functionName: "getLeaderboard", args: [BigInt(20)],
  });
  const { data: stats, refetch: refetchStats } = useReadContract({
    address: ADDR, abi: ABI, functionName: "getStats",
    args: address ? [address] : undefined,
    query: { enabled: !!address },
  });
  const { data: isReg, refetch: refetchReg } = useReadContract({
    address: ADDR, abi: ABI, functionName: "registered",
    args: address ? [address] : undefined,
    query: { enabled: !!address },
  });
  const { data: total, refetch: refetchTotal } = useReadContract({
    address: ADDR, abi: ABI, functionName: "totalPlayers",
  });

  const { writeContract, data: txHash, isPending, reset } = useWriteContract();
  const { isSuccess, isLoading: isConfirming } = useWaitForTransactionReceipt({
    hash: txHash,
    query: { enabled: !!txHash },
  });

  useEffect(() => {
    if (!isSuccess) return;
    refetchStats();
    refetchReg();
    refetchLb();
    refetchTotal();
    reset();
  }, [isSuccess]); // eslint-disable-line react-hooks/exhaustive-deps

  const xp = stats ? Number(stats[0]) : 0;
  const level = stats?.[1] ?? "Newbie";
  const canClaim = stats?.[3] ?? false;
  const canClaimAt = stats?.[2] ?? BigInt(0);
  const progress = xpProgress(xp, level);

  const busy = isPending || isConfirming;

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white flex flex-col">
      <header className="border-b border-gray-800 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-2xl">🏆</span>
          <span className="font-bold text-lg tracking-tight">Arc Rank</span>
          <span className="text-xs bg-yellow-500/20 text-yellow-400 border border-yellow-500/30 px-2 py-0.5 rounded-full">
            {total?.toString() ?? "0"} players
          </span>
        </div>
        <ConnectButton />
      </header>

      <main className="flex-1 max-w-2xl mx-auto w-full px-4 py-8 space-y-6">
        <div className="text-center space-y-2">
          <h1 className="text-4xl font-extrabold bg-gradient-to-br from-yellow-300 to-orange-500 bg-clip-text text-transparent">
            Reputation Rank 🏆
          </h1>
          <p className="text-gray-400 text-sm">Earn XP daily. Climb the leaderboard. Reach Arc God.</p>
        </div>

        {/* Pending tx banner */}
        {busy && (
          <div className="text-center text-sm text-yellow-400 bg-yellow-500/10 border border-yellow-500/20 rounded-xl py-3 animate-pulse">
            {isPending ? "Confirm in wallet..." : "Waiting for confirmation..."}
          </div>
        )}

        {/* Join CTA */}
        {isConnected && !isReg && (
          <button
            onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "join" })}
            disabled={busy}
            className="w-full py-3 font-bold rounded-xl bg-gradient-to-r from-yellow-400 to-orange-500 text-black hover:opacity-90 disabled:opacity-40 transition-all"
          >
            {busy ? "Processing..." : "Join & Start Ranking"}
          </button>
        )}

        {/* Rank Card */}
        {isConnected && isReg && stats && (
          <div className="bg-gray-900 border border-yellow-500/30 rounded-2xl p-6 space-y-4 shadow-[0_0_40px_rgba(234,179,8,0.08)]">
            <div className="text-center space-y-1">
              <div className={`text-3xl font-black ${LEVEL_COLOR[level] ?? "text-gray-400"}`}>
                {LEVEL_EMOJI[level]} {level}
              </div>
              <div className="text-5xl font-black tabular-nums">
                {xp.toLocaleString()} <span className="text-xl font-normal text-gray-500">XP</span>
              </div>
            </div>

            {level !== "Arc God" && (
              <div>
                <div className="flex justify-between text-xs text-gray-500 mb-1">
                  <span>{level}</span>
                  <span>
                    {LEVEL_ORDER[LEVEL_ORDER.indexOf(level) + 1]}{" "}
                    ({XP_THRESHOLDS[LEVEL_ORDER[LEVEL_ORDER.indexOf(level) + 1]].toLocaleString()} XP)
                  </span>
                </div>
                <div className="h-2 bg-gray-800 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-yellow-400 to-orange-500 transition-all duration-700"
                    style={{ width: `${progress}%` }}
                  />
                </div>
                <div className="text-right text-xs text-gray-600 mt-0.5">{progress}%</div>
              </div>
            )}

            <button
              onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "claimDailyXP" })}
              disabled={!canClaim || busy}
              className="w-full py-3 font-bold rounded-xl bg-yellow-500 text-black hover:bg-yellow-400 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
            >
              {busy ? "Processing..." : canClaim ? "Claim Daily XP (+10)" : "Already claimed today"}
            </button>
            {!canClaim && <Countdown canClaimAt={canClaimAt} />}
          </div>
        )}

        {!isConnected && (
          <div className="text-center py-8 border border-dashed border-gray-800 rounded-2xl text-gray-600">
            Connect your wallet to join the ranking
          </div>
        )}

        {/* Leaderboard */}
        <div className="space-y-2">
          <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-widest">Leaderboard</h2>
          {lb?.filter(p => p.xp > BigInt(0)).map((p, i) => (
            <div
              key={i}
              className={`flex items-center gap-4 bg-gray-900 border rounded-xl px-4 py-3 transition-all ${
                address?.toLowerCase() === p.wallet.toLowerCase()
                  ? "border-yellow-500/50 shadow-[0_0_20px_rgba(234,179,8,0.1)]"
                  : "border-gray-800 hover:border-gray-700"
              }`}
            >
              <span className="text-xl w-8 text-center">{RANK_MEDAL[i] ?? `#${i+1}`}</span>
              <span className="font-mono text-gray-300 flex-1 text-sm">{fmt(p.wallet)}</span>
              {address?.toLowerCase() === p.wallet.toLowerCase() && (
                <span className="text-xs text-yellow-500 bg-yellow-500/10 px-2 py-0.5 rounded-full">You</span>
              )}
              <span className="font-bold text-yellow-400 tabular-nums">{Number(p.xp).toLocaleString()} XP</span>
            </div>
          ))}
          {(!lb || lb.filter(p => p.xp > BigInt(0)).length === 0) && (
            <p className="text-center text-gray-600 py-8">No players yet. Be the first! 🚀</p>
          )}
        </div>
      </main>

      <footer className="border-t border-gray-800 py-4 text-center text-gray-600 text-xs">
        Built on{" "}
        <a href="https://arc.network" target="_blank" rel="noopener noreferrer" className="text-yellow-400 hover:underline">
          Arc Network
        </a>
      </footer>
    </div>
  );
}
