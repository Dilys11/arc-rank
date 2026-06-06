import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";
const inter = Inter({ subsets: ["latin"] });
export const metadata: Metadata = {
  title: "Arc Rank — On-Chain Reputation",
  description: "Earn XP by interacting on Arc Network. Climb the global leaderboard.",
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body className={`${inter.className} bg-gray-950 text-white antialiased min-h-screen`}><Providers>{children}</Providers></body></html>;
}
