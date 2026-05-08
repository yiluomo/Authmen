"use client";
import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import QRCode from "qrcode";
import {
  getOrCreateMyKey,
  getOrCreateProfile,
  saveMyProfile,
  getContacts,
  resetMyKey,
  createSharePayload,
  encodeSharePayload,
  type MyProfile,
} from "../../lib/secret";

const AVATARS = ["🦊", "🐻", "🐼", "🐨", "🐯", "🦁", "🐸", "🐧", "🦄", "🐉", "🦋", "🌟", "🎯", "🔥", "💎", "🌈"];

export default function ProfilePage() {
  const router = useRouter();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [profile, setProfile] = useState<MyProfile | null>(null);
  const [myKey, setMyKey] = useState("");
  const [editNickname, setEditNickname] = useState(false);
  const [nicknameInput, setNicknameInput] = useState("");
  const [contactCount, setContactCount] = useState(0);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [copied, setCopied] = useState(false);
  const [keyCopied, setKeyCopied] = useState(false);

  const refreshQR = (key: string, p: MyProfile) => {
    if (!canvasRef.current) return;
    const payload = createSharePayload(key, p);
    const code = encodeSharePayload(payload);
    QRCode.toCanvas(canvasRef.current, code, {
      width: 180, margin: 1,
      color: { dark: "#000000", light: "#ffffff" },
      errorCorrectionLevel: "M",
    });
  };

  useEffect(() => {
    const key = getOrCreateMyKey();
    const p = getOrCreateProfile();
    setMyKey(key);
    setProfile(p);
    setNicknameInput(p.nickname);
    setContactCount(getContacts().length);
    setTimeout(() => refreshQR(key, p), 100);
  }, []);

  const handleSaveNickname = () => {
    if (!nicknameInput.trim() || !profile) return;
    const updated = { ...profile, nickname: nicknameInput.trim() };
    saveMyProfile(updated);
    setProfile(updated);
    setEditNickname(false);
    setTimeout(() => refreshQR(myKey, updated), 100);
  };

  const handleAvatarChange = (a: string) => {
    if (!profile) return;
    const updated = { ...profile, avatar: a };
    saveMyProfile(updated);
    setProfile(updated);
    setTimeout(() => refreshQR(myKey, updated), 100);
  };

  const handleCopyKey = async () => {
    await navigator.clipboard.writeText(myKey);
    setKeyCopied(true);
    setTimeout(() => setKeyCopied(false), 2500);
  };

  const handleCopyShareCode = async () => {
    if (!profile) return;
    const payload = createSharePayload(myKey, profile);
    const code = encodeSharePayload(payload);
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleResetKey = () => {
    const newKey = resetMyKey();
    setMyKey(newKey);
    setShowResetConfirm(false);
    if (profile) setTimeout(() => refreshQR(newKey, profile), 100);
  };

  if (!profile) return null;

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg-primary)", paddingBottom: 32 }}>
      {/* TopBar */}
      <header className="topbar">
        <button className="back-btn" onClick={() => router.back()}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <path d="M19 12H5M12 19L5 12L12 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <span style={{ fontWeight: 700, fontSize: 17 }}>我的资料</span>
        <div style={{ width: 36 }} />
      </header>

      {/* 头部背景 */}
      <div style={{
        background: "linear-gradient(135deg, #0d2a5e 0%, #1682e7 100%)",
        padding: "28px 16px 32px",
        display: "flex", flexDirection: "column", alignItems: "center", gap: 10,
      }}>
        <div style={{ fontSize: 56, marginBottom: 4 }}>{profile.avatar}</div>
        {editNickname ? (
          <div style={{ display: "flex", gap: 8 }}>
            <input
              value={nicknameInput}
              onChange={e => setNicknameInput(e.target.value)}
              onKeyDown={e => { if (e.key === "Enter") handleSaveNickname(); if (e.key === "Escape") setEditNickname(false); }}
              autoFocus
              style={{
                background: "rgba(255,255,255,0.2)", border: "1px solid rgba(255,255,255,0.4)",
                borderRadius: 8, color: "white", fontSize: 18, fontWeight: 700,
                padding: "6px 12px", outline: "none", textAlign: "center",
              }}
            />
            <button onClick={handleSaveNickname} style={{ background: "rgba(255,255,255,0.2)", border: "none", cursor: "pointer", color: "white", padding: "6px 12px", borderRadius: 8, fontWeight: 700 }}>保存</button>
          </div>
        ) : (
          <button
            onClick={() => setEditNickname(true)}
            style={{ background: "none", border: "none", cursor: "pointer", color: "white", fontSize: 22, fontWeight: 700, display: "flex", alignItems: "center", gap: 6 }}
          >
            {profile.nickname}
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" style={{ opacity: 0.7 }}>
              <path d="M11 5H6C4.89543 5 4 5.89543 4 7V18C4 19.1046 4.89543 20 6 20H17C18.1046 20 19 19.1046 19 18V13M17.5 3.5C18.3284 2.67157 19.6716 2.67157 20.5 3.5C21.3284 4.32843 21.3284 5.67157 20.5 6.5L12 15L8 16L9 12L17.5 3.5Z" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        )}
        <div style={{ display: "flex", gap: 12, fontSize: 12, color: "rgba(255,255,255,0.7)" }}>
          <span>联系人 {contactCount} 人</span>
          <span>•</span>
          <span>TOTP 离线验证</span>
        </div>
      </div>

      <div style={{ padding: "16px 16px 0", display: "flex", flexDirection: "column", gap: 16 }}>
        {/* 二维码 */}
        <div className="card" style={{ padding: 16, display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
          <div style={{ fontSize: 14, fontWeight: 600, alignSelf: "flex-start" }}>我的联系人二维码</div>
          <div className="qr-container">
            <canvas ref={canvasRef} />
          </div>
          <button className={`btn ${copied ? "btn-ghost" : "btn-primary"} btn-full`} onClick={handleCopyShareCode}>
            {copied ? "✅ 已复制" : "复制联系人码"}
          </button>
        </div>

        {/* 头像选择 */}
        <div className="card" style={{ padding: 16 }}>
          <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 12 }}>更换头像</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
            {AVATARS.map(a => (
              <button
                key={a}
                onClick={() => handleAvatarChange(a)}
                style={{
                  width: 44, height: 44, fontSize: 24, borderRadius: "50%",
                  background: profile.avatar === a ? "var(--accent-light)" : "var(--bg-hover)",
                  border: `2px solid ${profile.avatar === a ? "var(--accent)" : "var(--border)"}`,
                  cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
                  transition: "all 0.15s ease",
                }}
              >
                {a}
              </button>
            ))}
          </div>
        </div>

        {/* 公钥信息 */}
        <div className="card">
          <div className="info-row">
            <span className="info-label">我的公钥（完整）</span>
            <button
              onClick={handleCopyKey}
              style={{ background: "none", border: "none", cursor: "pointer", color: "var(--accent)", fontSize: 13, fontWeight: 600 }}
            >
              {keyCopied ? "✅ 已复制" : "复制"}
            </button>
          </div>
          <div style={{ padding: "8px 16px 14px" }}>
            <div style={{
              fontFamily: "monospace", fontSize: 11, color: "var(--text-secondary)",
              wordBreak: "break-all", lineHeight: 1.8, background: "var(--bg-hover)",
              borderRadius: 8, padding: "10px 12px", border: "1px solid var(--border)",
            }}>
              {myKey}
            </div>
          </div>
        </div>

        {/* 危险区 */}
        <div className="card" style={{ border: "1px solid var(--danger-light)" }}>
          <div style={{ padding: 14 }}>
            <div style={{ fontWeight: 600, fontSize: 14, color: "var(--danger)", marginBottom: 4 }}>危险操作</div>
            <div style={{ fontSize: 12, color: "var(--text-secondary)", marginBottom: 12, lineHeight: 1.6 }}>
              重置私钥将使所有已添加的联系人的验证码失效，需要重新互相添加联系人才能验证身份。
            </div>
            <button className="btn btn-danger btn-full" onClick={() => setShowResetConfirm(true)}>
              重置我的私钥
            </button>
          </div>
        </div>
      </div>

      {/* 重置确认模态 */}
      {showResetConfirm && (
        <div className="modal-overlay" onClick={() => setShowResetConfirm(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-handle" />
            <div style={{ fontSize: 32, textAlign: "center", marginBottom: 8 }}>⚠️</div>
            <div style={{ fontWeight: 700, fontSize: 18, marginBottom: 8, textAlign: "center" }}>确认重置私钥？</div>
            <div style={{ color: "var(--text-secondary)", fontSize: 14, marginBottom: 20, lineHeight: 1.6, textAlign: "center" }}>
              重置后，所有联系人的动态验证码将全部失效。你需要重新与所有联系人互换联系人码。
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              <button className="btn btn-ghost" style={{ flex: 1 }} onClick={() => setShowResetConfirm(false)}>取消</button>
              <button className="btn btn-danger" style={{ flex: 1 }} onClick={handleResetKey}>确认重置</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
