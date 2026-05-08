import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AuthenMen - P2P 身份验证器",
  description: "本地离线身份验证器，通过动态验证码防止 AI 伪造视频/语音诈骗",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN" className="h-full">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
