"use client";
import { useEffect, useState, useCallback, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  getContactById,
  recordVerification,
  deleteContact,
  updateContact,
  getOrCreateMyKey,
  formatTime,
  type Contact,
} from "../../lib/secret";
import { generateTOTP, verifyTOTP, deriveSharedSecret, getRemainingSeconds } from "../../lib/totp";
import { Suspense } from "react";

function DetailContent() {
  const router = useRouter();
  const params = useSearchParams();
  const contactId = params.get("id") ?? "";

  const [contact, setContact] = useState<Contact | null>(null);
  const [myOtp, setMyOtp] = useState("------");
  const [secondsLeft, setSecondsLeft] = useState(getRemainingSeconds());
  const [inputOtp, setInputOtp] = useState(["", "", "", "", "", ""]);
  const [verifyResult, setVerifyResult] = useState<"idle" | "success" | "fail">("idle");
  const [showDelete, setShowDelete] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState("");
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const sharedSecretRef = useRef<string>("");

  const loadContact = useCallback(async () => {
    const c = getContactById(contactId);
    if (!c) { router.replace("/"); return; }
    setContact(c);
    setNameInput(c.nickname);
    const myKey = getOrCreateMyKey();
    const shared = await deriveSharedSecret(myKey, c.publicKey);
    sharedSecretRef.current = shared;
    const otp = await generateTOTP(shared);
    setMyOtp(otp);
  }, [contactId, router]);

  useEffect(() => {
    loadContact();
  }, [loadContact]);

  // Countdown + refresh OTP
  useEffect(() => {
    const timer = setInterval(async () => {
      const s = getRemainingSeconds();
      setSecondsLeft(s);
      if (s === 30 && sharedSecretRef.current) {
        const otp = await generateTOTP(sharedSecretRef.current);
        setMyOtp(otp);
      }
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const isExpiring = secondsLeft <= 5;

  // Handle OTP input
  const handleOtpInput = (idx: number, value: string) => {
    if (!/^\d*$/.test(value)) return;
    const ch = value.slice(-1);
    const next = [...inputOtp];
    next[idx] = ch;
    setInputOtp(next);
    setVerifyResult("idle");
    if (ch && idx < 5) {
      inputRefs.current[idx + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (idx: number, e: React.KeyboardEvent) => {
    if (e.key === "Backspace" && !inputOtp[idx] && idx > 0) {
      inputRefs.current[idx - 1]?.focus();
    }
  };

  const handleVerify = async () => {
    const token = inputOtp.join("");
    if (token.length < 6 || !sharedSecretRef.current) return;
    const ok = await verifyTOTP(sharedSecretRef.current, token);
    setVerifyResult(ok ? "success" : "fail");
    if (ok) {
      recordVerification(contactId);
      const updated = getContactById(contactId);
      if (updated) setContact(updated);
    }
    // Auto clear after 3s
    setTimeout(() => {
      setVerifyResult("idle");
      setInputOtp(["", "", "", "", "", ""]);
      inputRefs.current[0]?.focus();
    }, 3000);
  };

  const handleDelete = () => {
    deleteContact(contactId);
    router.replace("/");
  };

  const handleSaveName = () => {
    if (nameInput.trim() && contact) {
      updateContact(contact.id, { nickname: nameInput.trim() });
      setContact({ ...contact, nickname: nameInput.trim() });
    }
    setEditingName(false);
  };

  if (!contact) return null;

  const circumference = 2 * Math.PI * 14; // radius=14
  const progress = secondsLeft / 30;

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg-primary)" }}>
      {/* 顶部蓝色区域 */}
      <div style={{
        background: "linear-gradient(135deg, #0d2a5e 0%, #1682e7 100%)",
        paddingTop: "env(safe-area-inset-top)",
        paddingBottom: 24,
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 16px" }}>
          <button className="back-btn" onClick={() => router.back()}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
              <path d="M19 12H5M12 19L5 12L12 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <button
            onClick={() => setShowDelete(true)}
            style={{ background: "rgba(255,255,255,0.15)", border: "none", cursor: "pointer", color: "white", padding: "6px 12px", borderRadius: 8, fontSize: 13 }}
          >
            ⋯
          </button>
        </div>

        {/* 联系人信息 */}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8, padding: "0 16px 8px" }}>
          <div style={{ fontSize: 56, width: 80, height: 80, background: "rgba(255,255,255,0.15)", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", border: "2px solid rgba(255,255,255,0.3)" }}>
            {contact.avatar}
          </div>
          {editingName ? (
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <input
                value={nameInput}
                onChange={e => setNameInput(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter") handleSaveName(); if (e.key === "Escape") setEditingName(false); }}
                autoFocus
                style={{
                  background: "rgba(255,255,255,0.2)", border: "1px solid rgba(255,255,255,0.4)",
                  borderRadius: 8, color: "white", fontSize: 18, fontWeight: 700,
                  padding: "6px 12px", outline: "none", textAlign: "center",
                }}
              />
              <button onClick={handleSaveName} style={{ background: "rgba(255,255,255,0.2)", border: "none", cursor: "pointer", color: "white", padding: "6px 10px", borderRadius: 8 }}>✓</button>
            </div>
          ) : (
            <button
              onClick={() => setEditingName(true)}
              style={{ background: "none", border: "none", cursor: "pointer", color: "white", fontSize: 22, fontWeight: 700, display: "flex", alignItems: "center", gap: 6 }}
            >
              {contact.nickname}
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" style={{ opacity: 0.7 }}>
                <path d="M11 5H6C4.89543 5 4 5.89543 4 7V18C4 19.1046 4.89543 20 6 20H17C18.1046 20 19 19.1046 19 18V13M17.5 3.5C18.3284 2.67157 19.6716 2.67157 20.5 3.5C21.3284 4.32843 21.3284 5.67157 20.5 6.5L12 15L8 16L9 12L17.5 3.5Z" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          )}
          <div style={{ fontSize: 12, color: "rgba(255,255,255,0.6)" }}>
            添加于 {formatTime(contact.addedAt)}
            {contact.verifyCount ? ` · 已验证 ${contact.verifyCount} 次` : ""}
          </div>
        </div>
      </div>

      {/* 我方 OTP 展示 */}
      <div style={{ padding: "16px 16px 0" }}>
        <div className="card" style={{ padding: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
            <div>
              <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 2 }}>我的动态验证码</div>
              <div style={{ fontSize: 11, color: "var(--text-secondary)" }}>将此码告知对方，供对方核验你的身份</div>
            </div>
            {/* 倒计时圆环 */}
            <svg width="36" height="36" viewBox="0 0 36 36">
              <circle cx="18" cy="18" r="14" fill="none" stroke="var(--border)" strokeWidth="3" />
              <circle
                cx="18" cy="18" r="14" fill="none"
                stroke={isExpiring ? "var(--warning)" : "var(--accent)"}
                strokeWidth="3"
                strokeDasharray={circumference}
                strokeDashoffset={circumference * (1 - progress)}
                strokeLinecap="round"
                className="progress-ring"
                style={{ transform: "rotate(-90deg)", transformOrigin: "center", transition: "stroke-dashoffset 1s linear, stroke 0.3s" }}
              />
              <text x="18" y="22" textAnchor="middle" fill={isExpiring ? "var(--warning)" : "var(--text-primary)"}
                style={{ fontSize: 10, fontWeight: 700, fontFamily: "monospace" }}>
                {secondsLeft}
              </text>
            </svg>
          </div>

          <div className="otp-display">
            {myOtp.split("").slice(0, 3).map((d, i) => (
              <div key={i} className={`otp-digit ${isExpiring ? "expiring" : ""}`}>{d}</div>
            ))}
            <div className="otp-separator" />
            {myOtp.split("").slice(3).map((d, i) => (
              <div key={i + 3} className={`otp-digit ${isExpiring ? "expiring" : ""}`}>{d}</div>
            ))}
          </div>
        </div>
      </div>

      {/* 验证对方 OTP */}
      <div style={{ padding: "12px 16px 0" }}>
        <div className="card" style={{ padding: 16 }}>
          <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 4 }}>验证对方身份</div>
          <div style={{ fontSize: 11, color: "var(--text-secondary)", marginBottom: 14 }}>
            输入对方告知你的 6 位验证码，核验其真实身份
          </div>

          {verifyResult === "idle" && (
            <>
              <div className="otp-input" style={{ marginBottom: 14 }}>
                {inputOtp.map((v, i) => (
                  <input
                    key={i}
                    ref={el => { inputRefs.current[i] = el; }}
                    value={v}
                    onChange={e => handleOtpInput(i, e.target.value)}
                    onKeyDown={e => handleOtpKeyDown(i, e)}
                    inputMode="numeric"
                    maxLength={1}
                  />
                ))}
              </div>
              <button
                className="btn btn-primary btn-full"
                onClick={handleVerify}
                disabled={inputOtp.join("").length < 6}
                style={{ opacity: inputOtp.join("").length < 6 ? 0.5 : 1 }}
              >
                验证身份
              </button>
            </>
          )}

          {verifyResult === "success" && (
            <div className="scale-in" style={{
              display: "flex", flexDirection: "column", alignItems: "center", gap: 8, padding: "16px 0"
            }}>
              <div style={{ fontSize: 48 }}>✅</div>
              <div style={{ fontWeight: 700, fontSize: 17, color: "var(--success)" }}>身份验证通过</div>
              <div style={{ fontSize: 13, color: "var(--text-secondary)" }}>这确实是 {contact.nickname} 本人</div>
            </div>
          )}

          {verifyResult === "fail" && (
            <div className="scale-in" style={{
              display: "flex", flexDirection: "column", alignItems: "center", gap: 8, padding: "16px 0"
            }}>
              <div style={{ fontSize: 48 }}>❌</div>
              <div style={{ fontWeight: 700, fontSize: 17, color: "var(--danger)" }}>验证失败</div>
              <div style={{ fontSize: 13, color: "var(--text-secondary)" }}>验证码不匹配，请警惕诈骗！</div>
            </div>
          )}
        </div>
      </div>

      {/* 公钥信息 */}
      <div style={{ padding: "12px 16px 32px" }}>
        <div className="card">
          <div className="info-row">
            <span className="info-label">公钥（前8位）</span>
            <span className="info-value" style={{ fontFamily: "monospace", fontSize: 12 }}>
              {contact.publicKey.substring(0, 8)}...
            </span>
          </div>
          <div className="info-row">
            <span className="info-label">验证模式</span>
            <span className="badge badge-accent">TOTP 离线</span>
          </div>
          {contact.lastVerified && (
            <div className="info-row">
              <span className="info-label">最近验证</span>
              <span className="info-value">{formatTime(contact.lastVerified)}</span>
            </div>
          )}
        </div>
      </div>

      {/* 删除确认模态 */}
      {showDelete && (
        <div className="modal-overlay" onClick={() => setShowDelete(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-handle" />
            <div style={{ fontWeight: 700, fontSize: 18, marginBottom: 8 }}>删除联系人</div>
            <div style={{ color: "var(--text-secondary)", fontSize: 14, marginBottom: 20 }}>
              确定要删除「{contact.nickname}」吗？删除后共享密钥将失效，需重新添加。
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              <button className="btn btn-ghost" style={{ flex: 1 }} onClick={() => setShowDelete(false)}>取消</button>
              <button className="btn btn-danger" style={{ flex: 1 }} onClick={handleDelete}>确认删除</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function DetailPage() {
  return (
    <Suspense fallback={<div style={{ color: "var(--text-secondary)", padding: 32, textAlign: "center" }}>加载中…</div>}>
      <DetailContent />
    </Suspense>
  );
}
