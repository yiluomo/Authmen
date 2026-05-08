"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  getOrCreateMyKey,
  saveMyProfile,
  type MyProfile,
} from "../../lib/secret";

const AVATARS = ["🦊", "🐻", "🐼", "🐨", "🐯", "🦁", "🐸", "🐧", "🦄", "🐉", "🦋", "🌟", "🎯", "🔥", "💎", "🌈"];

export default function SetupPage() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [nickname, setNickname] = useState("");
  const [avatar, setAvatar] = useState("🦊");
  const [generatedKey, setGeneratedKey] = useState("");
  const [error, setError] = useState("");

  const handleNext1 = () => {
    if (!nickname.trim()) { setError("请输入你的昵称"); return; }
    if (nickname.trim().length < 1 || nickname.trim().length > 20) { setError("昵称长度 1-20 个字符"); return; }
    setError("");
    setStep(2);
  };

  const handleNext2 = () => {
    setStep(3);
    // 生成私钥
    const key = getOrCreateMyKey();
    setGeneratedKey(key);
  };

  const handleFinish = () => {
    const profile: MyProfile = {
      nickname: nickname.trim(),
      avatar,
      createdAt: Date.now(),
    };
    saveMyProfile(profile);
    router.replace("/");
  };

  return (
    <div style={{
      minHeight: "100vh",
      background: "var(--bg-primary)",
      display: "flex",
      flexDirection: "column",
    }}>
      {/* 顶部进度条 */}
      <div style={{ padding: "16px 16px 0", display: "flex", gap: 6 }}>
        {[1, 2, 3].map(s => (
          <div key={s} style={{
            flex: 1, height: 4, borderRadius: 2,
            background: s <= step ? "var(--accent)" : "var(--border)",
            transition: "background 0.3s ease",
          }} />
        ))}
      </div>

      <div style={{ flex: 1, display: "flex", flexDirection: "column", padding: "0 20px" }}>

        {/* ===== 步骤1：设置昵称 ===== */}
        {step === 1 && (
          <div className="fade-in" style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", gap: 20 }}>
            <div style={{ textAlign: "center" }}>
              <div style={{ fontSize: 56, marginBottom: 12 }}>👋</div>
              <h1 style={{ fontSize: 26, fontWeight: 800, marginBottom: 8, background: "linear-gradient(135deg, #1682e7, #38a7ff)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
                欢迎使用 AuthenMen
              </h1>
              <p style={{ fontSize: 15, color: "var(--text-secondary)", lineHeight: 1.7, maxWidth: 320, margin: "0 auto" }}>
                P2P 离线身份验证器<br />
                用动态验证码防止 AI 伪造视频/语音诈骗
              </p>
            </div>

            <div>
              <label style={{ fontSize: 14, fontWeight: 600, display: "block", marginBottom: 8 }}>
                设置你的昵称
              </label>
              <input
                className="input"
                placeholder="输入昵称（朋友们能看到）…"
                value={nickname}
                onChange={e => { setNickname(e.target.value); setError(""); }}
                maxLength={20}
                autoFocus
                onKeyDown={e => { if (e.key === "Enter") handleNext1(); }}
                style={{ fontSize: 16, padding: "14px 16px" }}
              />
              {error && (
                <div style={{ color: "var(--danger)", fontSize: 13, marginTop: 6 }}>⚠️ {error}</div>
              )}
              <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 6 }}>
                昵称将展示在你的二维码和联系人列表中
              </div>
            </div>

            <button
              className="btn btn-primary btn-full"
              style={{ fontSize: 16, padding: 14, marginTop: 8 }}
              onClick={handleNext1}
            >
              下一步
            </button>
          </div>
        )}

        {/* ===== 步骤2：选择头像 ===== */}
        {step === 2 && (
          <div className="fade-in" style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", gap: 20 }}>
            <div style={{ textAlign: "center" }}>
              <div style={{
                fontSize: 64, width: 96, height: 96, margin: "0 auto 16px",
                background: "var(--accent-light)", borderRadius: "50%",
                display: "flex", alignItems: "center", justifyContent: "center",
                border: "3px solid var(--border-active)",
                transition: "all 0.2s ease",
              }}>
                {avatar}
              </div>
              <h2 style={{ fontSize: 22, fontWeight: 700, marginBottom: 6 }}>选择你的头像</h2>
              <p style={{ fontSize: 14, color: "var(--text-secondary)" }}>
                选一个代表你的 emoji
              </p>
            </div>

            <div style={{
              display: "grid", gridTemplateColumns: "repeat(4, 1fr)",
              gap: 12, maxWidth: 280, margin: "0 auto", width: "100%",
            }}>
              {AVATARS.map(a => (
                <button
                  key={a}
                  onClick={() => setAvatar(a)}
                  style={{
                    aspectRatio: "1", fontSize: 28, borderRadius: 16,
                    background: avatar === a ? "var(--accent-light)" : "var(--bg-card)",
                    border: `2px solid ${avatar === a ? "var(--accent)" : "var(--border)"}`,
                    cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
                    transition: "all 0.15s ease",
                    transform: avatar === a ? "scale(1.1)" : "scale(1)",
                  }}
                >
                  {a}
                </button>
              ))}
            </div>

            <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
              <button className="btn btn-ghost" style={{ flex: 1 }} onClick={() => setStep(1)}>
                上一步
              </button>
              <button
                className="btn btn-primary"
                style={{ flex: 2, fontSize: 16, padding: 14 }}
                onClick={handleNext2}
              >
                生成我的密钥
              </button>
            </div>
          </div>
        )}

        {/* ===== 步骤3：密钥已生成 ===== */}
        {step === 3 && (
          <div className="fade-in" style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", gap: 20 }}>
            <div style={{ textAlign: "center" }}>
              <div className="scale-in" style={{ fontSize: 64, marginBottom: 12 }}>🔐</div>
              <h2 style={{ fontSize: 22, fontWeight: 700, marginBottom: 6 }}>密钥已生成！</h2>
              <p style={{ fontSize: 14, color: "var(--text-secondary)", lineHeight: 1.6 }}>
                你的专属密钥已安全保存在本地设备中<br />
                不会上传到任何服务器
              </p>
            </div>

            {/* 密钥卡片 */}
            <div className="card" style={{ padding: 16 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
                <div style={{
                  fontSize: 36, width: 56, height: 56,
                  background: "var(--accent-light)", borderRadius: "50%",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  border: "2px solid var(--border-active)",
                }}>
                  {avatar}
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 17 }}>{nickname}</div>
                  <span className="badge badge-success" style={{ marginTop: 2 }}>✓ 已就绪</span>
                </div>
              </div>

              <div style={{ fontSize: 12, fontWeight: 600, color: "var(--text-muted)", marginBottom: 6 }}>
                我的公钥
              </div>
              <div style={{
                fontFamily: "'SF Mono', 'Fira Code', monospace",
                fontSize: 10, color: "var(--text-secondary)",
                wordBreak: "break-all", lineHeight: 1.8,
                background: "var(--bg-hover)", borderRadius: 8,
                padding: "10px 12px", border: "1px solid var(--border)",
              }}>
                {generatedKey}
              </div>
            </div>

            {/* 安全提示 */}
            <div className="card" style={{ padding: 14, background: "var(--accent-light)", border: "1px solid var(--border-active)" }}>
              <div style={{ display: "flex", gap: 10 }}>
                <span style={{ fontSize: 18, flexShrink: 0 }}>🛡️</span>
                <div style={{ fontSize: 12, color: "var(--text-secondary)", lineHeight: 1.7 }}>
                  <strong style={{ color: "var(--accent)" }}>安全机制：</strong>
                  密钥仅存储在本设备，通过 TOTP 算法每 30 秒生成新验证码。双方互换公钥后，可随时验证对方真实身份，有效防御 AI 深伪诈骗。
                </div>
              </div>
            </div>

            <button
              className="btn btn-primary btn-full"
              style={{ fontSize: 16, padding: 14 }}
              onClick={handleFinish}
            >
              🚀 开始使用
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
