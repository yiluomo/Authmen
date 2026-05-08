"use client";
import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import Footer from "../../components/footer/page";
import {
  getOrCreateMyKey,
  getOrCreateProfile,
  decodeSharePayload,
  addContact,
} from "../../lib/secret";

export default function IdentifyPage() {
  const router = useRouter();
  const [tab, setTab] = useState<"scan" | "verify">("verify");
  const [scanInput, setScanInput] = useState("");
  const [parseError, setParseError] = useState("");
  const [parseSuccess, setParseSuccess] = useState<{ nickname: string; avatar: string; publicKey: string } | null>(null);

  const handleParseCode = useCallback(() => {
    setParseError("");
    setParseSuccess(null);
    const raw = scanInput.trim();
    if (!raw) { setParseError("请输入内容"); return; }

    const payload = decodeSharePayload(raw);
    if (!payload) {
      setParseError("无效的 AuthenMen 联系人数据，请确认来源");
      return;
    }

    // 防止添加自己
    const myKey = getOrCreateMyKey();
    if (payload.publicKey === myKey) {
      setParseError("这是你自己的二维码，不能添加自己");
      return;
    }

    setParseSuccess({ nickname: payload.nickname, avatar: payload.avatar, publicKey: payload.publicKey });
  }, [scanInput]);

  const handleAddContact = () => {
    if (!parseSuccess) return;
    const contact = addContact({
      nickname: parseSuccess.nickname,
      avatar: parseSuccess.avatar,
      publicKey: parseSuccess.publicKey,
    });
    router.push(`/views/detail?id=${contact.id}`);
  };

  return (
    <>
      <header className="topbar">
        <span className="topbar-title">验证身份</span>
      </header>

      <div className="page-content" style={{ padding: "16px 16px 80px" }}>

        {/* 说明卡 */}
        <div className="card" style={{ padding: 16, marginBottom: 16, background: "var(--accent-light)", border: "1px solid var(--border-active)" }}>
          <div style={{ display: "flex", gap: 10 }}>
            <span style={{ fontSize: 20, flexShrink: 0 }}>🛡️</span>
            <div>
              <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 4 }}>如何防止 AI 深伪诈骗？</div>
              <div style={{ fontSize: 13, color: "var(--text-secondary)", lineHeight: 1.6 }}>
                当通话者声称是你认识的人时，要求对方报出 <strong style={{ color: "var(--accent)" }}>6位动态验证码</strong>，并在此处核验。
                真正的本人才能生成正确的验证码。
              </div>
            </div>
          </div>
        </div>

        {/* 快速添加联系人 */}
        <div style={{ marginBottom: 8 }} className="section-title">添加联系人</div>

        <div className="card" style={{ padding: 16, marginBottom: 16 }}>
          <div style={{ fontSize: 13, color: "var(--text-secondary)", marginBottom: 12 }}>
            粘贴对方分享的联系人代码（或扫描二维码后复制的文本）：
          </div>
          <textarea
            className="input"
            rows={4}
            placeholder="粘贴联系人代码…"
            value={scanInput}
            onChange={e => { setScanInput(e.target.value); setParseError(""); setParseSuccess(null); }}
            style={{ resize: "none", fontFamily: "monospace", fontSize: 13 }}
          />
          {parseError && (
            <div style={{ color: "var(--danger)", fontSize: 13, marginTop: 8, display: "flex", alignItems: "center", gap: 6 }}>
              <span>⚠️</span> {parseError}
            </div>
          )}
          {parseSuccess && (
            <div className="card" style={{ marginTop: 12, padding: 12, background: "var(--success-light)", border: "1px solid var(--success)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
                <div style={{ fontSize: 36, width: 52, height: 52, background: "rgba(63,185,80,0.15)", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  {parseSuccess.avatar}
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 16 }}>{parseSuccess.nickname}</div>
                  <div style={{ fontSize: 11, color: "var(--text-muted)", fontFamily: "monospace" }}>
                    {parseSuccess.publicKey.substring(0, 16)}…
                  </div>
                </div>
              </div>
              <button className="btn btn-primary btn-full" onClick={handleAddContact}>
                ✓ 添加为联系人
              </button>
            </div>
          )}
          {!parseSuccess && (
            <button
              className="btn btn-primary btn-full"
              style={{ marginTop: 12 }}
              onClick={handleParseCode}
            >
              解析联系人代码
            </button>
          )}
        </div>

        {/* 步骤说明 */}
        <div className="section-title">使用流程</div>
        <div className="card" style={{ padding: 0 }}>
          {[
            { icon: "1️⃣", title: "互换联系人码", desc: "双方各自打开「我的二维码」，将联系人码发送给对方" },
            { icon: "2️⃣", title: "添加联系人", desc: "将对方的联系人码粘贴到此处完成添加" },
            { icon: "3️⃣", title: "验证身份", desc: "通话时要求对方报验证码，在联系人详情页核验" },
          ].map((step, i) => (
            <div key={i} className="list-item" style={{ cursor: "default" }}>
              <span style={{ fontSize: 20, flexShrink: 0 }}>{step.icon}</span>
              <div>
                <div style={{ fontWeight: 600, fontSize: 14 }}>{step.title}</div>
                <div style={{ fontSize: 12, color: "var(--text-secondary)", marginTop: 2 }}>{step.desc}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <Footer />
    </>
  );
}