import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CHANNELGUARD — The AI Growth Operator",
  description: "One command centre for understanding, growing, and protecting your online business."
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
