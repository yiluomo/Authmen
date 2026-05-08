"use client";
import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import Footer from "../../components/footer/page";
import {
  getContacts,
  getOrCreateMyKey,
  getOrCreateProfile,
  type Contact,
  type MyProfile,
  formatTime,
} from "../../lib/secret";
import { generateTOTP, getRemainingSeconds, deriveSharedSecret } from "../../lib/totp";

export default function HomePage() {
  const router = useRouter();
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [myProfile, setMyProfile] = useState<MyProfile | null>(null);
  const [showAddMenu, setShowAddMenu] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(getRemainingSeconds());
  // Map contactId -> current otp
  const [otpMap, setOtpMap] = useState<Record<string, string>>({});

  const loadData = useCallback(() => {
    getOrCreateMyKey();
    const profile = getOrCreateProfile();
    setMyProfile(profile);
    setContacts(getContacts());
  }, []);

  // Refresh OTPs for all contacts
  const refreshOTPs = useCallback(async () => {
    const myKey = getOrCreateMyKey();
    const list = getContacts();
    const entries = await Promise.all(
      list.map(async (c) => {
        const shared = await deriveSharedSecret(myKey, c.publicKey);
        const otp = await generateTOTP(shared);
        return [c.id, otp] as [string, string];
      })
    );
    setOtpMap(Object.fromEntries(entries));
  }, []);

  useEffect(() => {
    loadData();
    refreshOTPs();
  }, [loadData, refreshOTPs]);

  // Countdown timer + refresh OTP on step boundary
  useEffect(() => {
    const timer = setInterval(() => {
      const s = getRemainingSeconds();
      setSecondsLeft(s);
      if (s === 30) {
        refreshOTPs();
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [refreshOTPs]);

  const isExpiring = secondsLeft <= 5;

  return (
    <>
      {/* TopBar */}
      <header className="topbar">
        <span className="topbar-title">AuthenMen</span>
        <div style={{ display: "flex", gap: 8 }}>
          <button
            onClick={() => router.push("/views/profile")}
            style={{
              background: "transparent",
              border: "none",
              cursor: "pointer",
              color: "var(--text-secondary)",
              display: "flex",
              alignItems: "center",
              padding: "6px",
              borderRadius: "8px",
            }}
          >
            <span style={{ fontSize: 22 }}>{myProfile?.avatar ?? "👤"}</span>
          </button>
          <button
            onClick={() => setShowAddMenu(true)}
            style={{
              background: "var(--accent)",
              border: "none",
              cursor: "pointer",
              color: "white",
              display: "flex",
              alignItems: "center",
              gap: 4,
              padding: "6px 12px",
              borderRadius: "8px",
              fontWeight: 600,
              fontSize: 14,
            }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <path d="M12 5V19M5 12H19" stroke="white" strokeWidth="2.5" strokeLinecap="round" />
            </svg>
            添加
          </button>
        </div>
      </header>

      <div className="page-content">
        {/* 全局 OTP 倒计时条 */}
        {contacts.length > 0 && (
          <div style={{
            padding: "10px 16px",
            display: "flex",
            alignItems: "center",
            gap: 8,
            fontSize: 13,
            color: isExpiring ? "var(--warning)" : "var(--text-muted)",
          }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" />
              <path d="M12 7V12L15 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
            <span>验证码 {secondsLeft}s 后刷新</span>
            <div style={{
              flex: 1,
              height: 3,
              background: "var(--border)",
              borderRadius: 2,
              overflow: "hidden",
            }}>
              <div style={{
                height: "100%",
                width: `${(secondsLeft / 30) * 100}%`,
                background: isExpiring ? "var(--warning)" : "var(--accent)",
                borderRadius: 2,
                transition: "width 1s linear, background 0.3s ease",
              }} />
            </div>
          </div>
        )}

        {/* 联系人列表 */}
        {contacts.length === 0 ? (
          <div className="empty-state">
            <div className="icon">🔐</div>
            <div style={{ fontWeight: 600, fontSize: 16, color: "var(--text-primary)" }}>
              还没有联系人
            </div>
            <div style={{ fontSize: 14, lineHeight: 1.6 }}>
              点击「添加」扫描对方二维码，<br />或分享自己的二维码给对方
            </div>
            <button
              className="btn btn-primary"
              style={{ marginTop: 8 }}
              onClick={() => setShowAddMenu(true)}
            >
              + 添加第一个联系人
            </button>
          </div>
        ) : (
          <div style={{ paddingTop: 4 }}>
            {contacts.map((contact) => {
              const otp = otpMap[contact.id] ?? "------";
              const digits = otp.split("");
              return (
                <div
                  key={contact.id}
                  className="contact-item"
                  onClick={() => router.push(`/views/detail?id=${contact.id}`)}
                >
                  <div className="avatar">{contact.avatar}</div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: 15, marginBottom: 4 }}>
                      {contact.nickname}
                    </div>
                    <div className="otp-display" style={{ justifyContent: "flex-start", gap: 4 }}>
                      {digits.slice(0, 3).map((d, i) => (
                        <span key={i} style={{
                          width: 26, height: 30, background: "var(--bg-hover)",
                          border: `1px solid ${isExpiring ? "var(--warning)" : "var(--border)"}`,
                          borderRadius: 6, display: "flex", alignItems: "center", justifyContent: "center",
                          fontFamily: "'SF Mono', 'Fira Code', monospace",
                          fontWeight: 700, fontSize: 15,
                          color: isExpiring ? "var(--warning)" : "var(--accent)",
                          transition: "border-color 0.3s, color 0.3s",
                        }}>{d}</span>
                      ))}
                      <span style={{ color: "var(--text-muted)", margin: "0 2px" }}>·</span>
                      {digits.slice(3).map((d, i) => (
                        <span key={i + 3} style={{
                          width: 26, height: 30, background: "var(--bg-hover)",
                          border: `1px solid ${isExpiring ? "var(--warning)" : "var(--border)"}`,
                          borderRadius: 6, display: "flex", alignItems: "center", justifyContent: "center",
                          fontFamily: "'SF Mono', 'Fira Code', monospace",
                          fontWeight: 700, fontSize: 15,
                          color: isExpiring ? "var(--warning)" : "var(--accent)",
                          transition: "border-color 0.3s, color 0.3s",
                        }}>{d}</span>
                      ))}
                    </div>
                    {contact.lastVerified && (
                      <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 2 }}>
                        最近验证：{formatTime(contact.lastVerified)}
                      </div>
                    )}
                  </div>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
                    style={{ color: "var(--text-muted)", flexShrink: 0 }}>
                    <path d="M9 18L15 12L9 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <Footer />

      {/* 添加联系人菜单 */}
      {showAddMenu && (
        <div className="modal-overlay" onClick={() => setShowAddMenu(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-handle" />
            <div style={{ fontWeight: 700, fontSize: 18, marginBottom: 16 }}>添加联系人</div>

            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <button
                className="btn btn-primary btn-full"
                style={{ justifyContent: "flex-start", padding: "14px 16px" }}
                onClick={() => { setShowAddMenu(false); router.push("/views/scan"); }}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                  <path d="M3 7V5C3 3.89543 3.89543 3 5 3H7M17 3H19C20.1046 3 21 3.89543 21 5V7M21 17V19C21 20.1046 20.1046 21 19 21H17M7 21H5C3.89543 21 3 20.1046 3 19V17M9 9H9.01M15 9H15.01M9 15H9.01M15 15H15.01M12 12H12.01" stroke="white" strokeWidth="2" strokeLinecap="round" />
                </svg>
                扫描对方二维码
              </button>
              <button
                className="btn btn-ghost btn-full"
                style={{ justifyContent: "flex-start", padding: "14px 16px" }}
                onClick={() => { setShowAddMenu(false); router.push("/views/share"); }}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                  <path d="M8.684 13.342C8.886 12.938 9 12.482 9 12C9 11.518 8.886 11.062 8.684 10.658M8.684 13.342C8.26 14.174 7.404 14.75 6.41 14.75C5 14.75 3.858 13.608 3.858 12.2C3.858 10.792 5 9.65 6.41 9.65C7.404 9.65 8.26 10.226 8.684 11.058M8.684 13.342L15.316 16.958M15.316 7.042L8.684 10.658M15.316 7.042C15.74 7.876 16.596 8.452 17.59 8.452C19 8.452 20.142 7.31 20.142 5.902C20.142 4.494 19 3.352 17.59 3.352C16.18 3.352 15.038 4.494 15.038 5.902C15.038 6.325 15.139 6.723 15.316 7.042ZM15.316 16.958C15.139 17.277 15.038 17.675 15.038 18.098C15.038 19.506 16.18 20.648 17.59 20.648C19 20.648 20.142 19.506 20.142 18.098C20.142 16.69 19 15.548 17.59 15.548C16.596 15.548 15.74 16.124 15.316 16.958Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
                显示我的二维码
              </button>
              <button
                className="btn btn-ghost btn-full"
                style={{ justifyContent: "flex-start", padding: "14px 16px" }}
                onClick={() => { setShowAddMenu(false); router.push("/views/manual"); }}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                  <path d="M11 5H6C4.89543 5 4 5.89543 4 7V18C4 19.1046 4.89543 20 6 20H17C18.1046 20 19 19.1046 19 18V13M17.5 3.5C18.3284 2.67157 19.6716 2.67157 20.5 3.5C21.3284 4.32843 21.3284 5.67157 20.5 6.5L12 15L8 16L9 12L17.5 3.5Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                手动输入公钥
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}