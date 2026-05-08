"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getMyProfile, getMyKey } from "./lib/secret";
import HomePage from "./views/home/page";

export default function Home() {
  const router = useRouter();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // 检查是否已完成注册（有 profile 且有 key）
    const profile = getMyProfile();
    const key = getMyKey();
    if (!profile || !key) {
      router.replace("/views/setup");
    } else {
      setReady(true);
    }
  }, [router]);

  if (!ready) {
    return (
      <div style={{
        minHeight: "100vh",
        background: "var(--bg-primary)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexDirection: "column",
        gap: 16,
      }}>
        <div style={{ fontSize: 48 }}>🔐</div>
        <div style={{
          fontWeight: 700, fontSize: 20,
          background: "linear-gradient(135deg, #1682e7, #38a7ff)",
          WebkitBackgroundClip: "text",
          WebkitTextFillColor: "transparent",
        }}>
          AuthenMen
        </div>
        <div style={{
          width: 32, height: 32, borderRadius: "50%",
          border: "3px solid var(--border)",
          borderTopColor: "var(--accent)",
          animation: "spin 0.8s linear infinite",
        }} />
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  return <HomePage />;
}
