"use client";
import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import QRCode from "qrcode";
import {
  getOrCreateMyKey,
  getOrCreateProfile,
  createSharePayload,
  encodeSharePayload,
  type MyProfile,
} from "../../lib/secret";

export default function SharePage() {
  const router = useRouter();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [profile, setProfile] = useState<MyProfile | null>(null);
  const [encoded, setEncoded] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const myKey = getOrCreateMyKey();
    const myProfile = getOrCreateProfile();
    setProfile(myProfile);
    const payload = createSharePayload(myKey, myProfile);
    const code = encodeSharePayload(payload);
    setEncoded(code);

    if (canvasRef.current) {
      QRCode.toCanvas(canvasRef.current, code, {
        width: 240,
        margin: 2,
        color: { dark: "#000000", light: "#ffffff" },
        errorCorrectionLevel: "M",
      });
    }
  }, []);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(encoded);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg-primary)" }}>
      {/* TopBar */}
      <header className="topbar">
        <button className="back-btn" onClick={() => router.back()}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <path d="M19 12H5M12 19L5 12L12 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <span style={{ fontWeight: 700, fontSize: 17 }}>我的二维码</span>
        <div style={{ width: 36 }} />
      </header>

      <div style={{ padding: "24px 16px", display: "flex", flexDirection: "column", alignItems: "center", gap: 20 }}>
        {/* 头像 + 名字 */}
        {profile && (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
            <div style={{
              fontSize: 48, width: 72, height: 72,
              background: "var(--accent-light)", borderRadius: "50%",
              display: "flex", alignItems: "center", justifyContent: "center",
              border: "2px solid var(--border-active)",
            }}>
              {profile.avatar}
            </div>
            <div style={{ fontWeight: 700, fontSize: 18 }}>{profile.nickname}</div>
            <div className="badge badge-accent">AuthenMen 联系人</div>
          </div>
        )}

        {/* 二维码 */}
        <div className="qr-container" style={{ boxShadow: "0 0 40px rgba(22,130,231,0.3)" }}>
          <canvas ref={canvasRef} />
        </div>

        {/* 说明 */}
        <div style={{
          textAlign: "center", fontSize: 13, color: "var(--text-secondary)",
          maxWidth: 280, lineHeight: 1.6,
        }}>
          让对方扫描此二维码，或复制联系人码发送给对方，完成互相添加后即可使用动态验证码验证身份
        </div>

        {/* 复制按钮 */}
        <div style={{ display: "flex", flexDirection: "column", gap: 10, width: "100%" }}>
          <button
            className={`btn ${copied ? "btn-ghost" : "btn-primary"} btn-full`}
            onClick={handleCopy}
            style={{ fontSize: 15 }}
          >
            {copied ? (
              <>✅ 已复制到剪贴板</>
            ) : (
              <>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                  <rect x="9" y="9" width="13" height="13" rx="2" stroke="white" strokeWidth="2" />
                  <path d="M5 15H4C2.89543 15 2 14.1046 2 13V4C2 2.89543 2.89543 2 4 2H13C14.1046 2 15 2.89543 15 4V5" stroke="white" strokeWidth="2" strokeLinecap="round" />
                </svg>
                复制联系人码
              </>
            )}
          </button>

          <button className="btn btn-ghost btn-full" onClick={() => router.back()}>
            返回
          </button>
        </div>

        {/* 安全提示 */}
        <div className="card" style={{ padding: 14, width: "100%", background: "var(--warning-light)", border: "1px solid var(--warning)" }}>
          <div style={{ display: "flex", gap: 10 }}>
            <span style={{ fontSize: 18, flexShrink: 0 }}>⚠️</span>
            <div style={{ fontSize: 12, color: "var(--text-secondary)", lineHeight: 1.6 }}>
              <strong style={{ color: "var(--warning)" }}>安全提示：</strong>
              只将联系人码分享给你信任的人。此码包含你的公钥，对方添加后方可互相验证身份。
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
