import type { Metadata } from "next";
import "./globals.css";
import "./dashboard-setup.css";
import { NexaFloating } from "@/components/nexa-floating";

export const metadata: Metadata = {
  title: "CHANNELGUARD — The AI Growth Operator",
  description: "One command centre for understanding, growing, and protecting your online business."
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}<NexaFloating /></body></html>;
}