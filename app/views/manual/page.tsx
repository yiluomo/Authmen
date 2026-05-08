"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { getOrCreateMyKey, decodeSharePayload, addContact } from "../../lib/secret";

export default function ManualPage() {
  const router = useRouter();
  const [nickname, setNickname] = useState("");
  const [publicKey, setPublicKey] = useState("");
  const [avatar, setAvatar] = useState("🦊");
  const [error, setError] = useState("");

  const AVATARS = ["🦊", "🐻", "🐼", "🐨", "🐯", "🦁", "🐸", "🐧", "🦄", "🐉", "🦋", "🌟", "🎯", "🔥", "💎", "🌈"];

  const validate = (): boolean => {
    setError("");
    if (!nickname.trim()) { setError("请输入昵称"); return false; }
    const key = publicKey.trim().toLowerCase();
    if (key.length !== 64) { setError("公钥必须是 64 位十六进制字符"); return false; }
    if (!/^[0-9a-f]+$/.test(key)) { setError("公钥只能包含十六进制字符（0-9, a-f）"); return false; }
    const myKey = getOrCreateMyKey();
    if (key === myKey) { setError("不能添加自己的公钥"); return false; }
    return true;
  };

  const handleAdd = () => {
    if (!validate()) return;
    const c = addContact({
      nickname: nickname.trim(),
      avatar,
      publicKey: publicKey.trim().toLowerCase(),
    });
    router.replace(`/views/detail?id=${c.id}`);
  };

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg-primary)" }}>
      <header className="topbar">
        <button className="back-btn" onClick={() => router.back()}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <path d="M19 12H5M12 19L5 12L12 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <span style={{ fontWeight: 700, fontSize: 17 }}>手动添加</span>
        <div style={{ width: 36 }} />
      </header>

      <div style={{ padding: "20px 16px", display: "flex", flexDirection: "column", gap: 16 }}>
        {/* 头像选择 */}
        <div className="card" style={{ padding: 16 }}>
          <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 12 }}>选择头像</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
            {AVATARS.map(a => (
              <button
                key={a}
                onClick={() => setAvatar(a)}
                style={{
                  width: 44, height: 44, fontSize: 24, borderRadius: "50%",
                  background: avatar === a ? "var(--accent-light)" : "var(--bg-hover)",
                  border: `2px solid ${avatar === a ? "var(--accent)" : "var(--border)"}`,
                  cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
                  transition: "all 0.15s ease",
                }}
              >
                {a}
              </button>
            ))}
          </div>
        </div>

        {/* 昵称 */}
        <div className="card" style={{ padding: 16 }}>
          <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 10 }}>昵称</div>
          <input
            className="input"
            placeholder="输入联系人昵称…"
            value={nickname}
            onChange={e => setNickname(e.target.value)}
            maxLength={20}
          />
        </div>

        {/* 公钥 */}
        <div className="card" style={{ padding: 16 }}>
          <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 4 }}>对方公钥</div>
          <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 10 }}>
            64 位十六进制字符串，可在对方的「我的二维码」页面找到
          </div>
          <textarea
            className="input"
            rows={3}
            placeholder="e.g. a1b2c3d4e5f6...（64位）"
            value={publicKey}
            onChange={e => setPublicKey(e.target.value.trim())}
            style={{ fontFamily: "monospace", fontSize: 12, resize: "none" }}
            maxLength={64}
          />
          <div style={{ textAlign: "right", fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>
            {publicKey.trim().length} / 64
          </div>
        </div>

        {error && (
          <div style={{
            padding: 12, background: "var(--danger-light)", border: "1px solid var(--danger)",
            borderRadius: "var(--radius)", color: "var(--danger)", fontSize: 14,
            display: "flex", gap: 8,
          }}>
            ⚠️ {error}
          </div>
        )}

        <button className="btn btn-primary btn-full" style={{ fontSize: 16, padding: "14px" }} onClick={handleAdd}>
          添加联系人
        </button>
        <button className="btn btn-ghost btn-full" onClick={() => router.back()}>
          取消
        </button>
      </div>
    </div>
  );
}
