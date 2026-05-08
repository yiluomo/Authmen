"use client";
import { useState, useCallback, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Html5Qrcode } from "html5-qrcode";
import {
  getOrCreateMyKey,
  decodeSharePayload,
  addContact,
} from "../../lib/secret";

export default function ScanPage() {
  const router = useRouter();
  const [input, setInput] = useState("");
  const [error, setError] = useState("");
  const [preview, setPreview] = useState<{ nickname: string; avatar: string; publicKey: string } | null>(null);
  
  // 扫码相关状态
  const [isScanning, setIsScanning] = useState(false);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const [hasCamera, setHasCamera] = useState(true);

  // 解析联系人码逻辑
  const processRawData = useCallback((raw: string) => {
    setError("");
    setPreview(null);
    if (!raw) { setError("未获取到联系人码"); return; }

    const payload = decodeSharePayload(raw);
    if (!payload) {
      setError("无法识别此内容，请确认是否为 AuthenMen 联系人码");
      return;
    }
    const myKey = getOrCreateMyKey();
    if (payload.publicKey === myKey) {
      setError("这是你自己的联系人码，不能添加自己");
      return;
    }
    setPreview({ nickname: payload.nickname, avatar: payload.avatar, publicKey: payload.publicKey });
    setInput(raw);
  }, []);

  const handleParse = useCallback(() => {
    processRawData(input.trim());
  }, [input, processRawData]);

  const handleAdd = () => {
    if (!preview) return;
    const c = addContact({ nickname: preview.nickname, avatar: preview.avatar, publicKey: preview.publicKey });
    router.replace(`/views/detail?id=${c.id}`);
  };

  // 启动相机扫码
  const startScanner = async () => {
    try {
      setIsScanning(true);
      setError("");
      setPreview(null);
      
      const html5QrCode = new Html5Qrcode("reader");
      scannerRef.current = html5QrCode;

      await html5QrCode.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 250, height: 250 } },
        (decodedText) => {
          // 扫码成功
          stopScanner();
          processRawData(decodedText.trim());
        },
        () => {
          // 扫码中，忽略错误
        }
      );
    } catch (err) {
      setIsScanning(false);
      setHasCamera(false);
      setError("无法启动摄像头，请检查权限或设备是否支持");
    }
  };

  // 停止相机
  const stopScanner = () => {
    if (scannerRef.current) {
      scannerRef.current.stop().then(() => {
        scannerRef.current?.clear();
        scannerRef.current = null;
        setIsScanning(false);
      }).catch(console.error);
    }
  };

  // 组件卸载时停止相机
  useEffect(() => {
    return () => {
      stopScanner();
    };
  }, []);

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg-primary)" }}>
      <header className="topbar">
        <button className="back-btn" onClick={() => { stopScanner(); router.back(); }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <path d="M19 12H5M12 19L5 12L12 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <span style={{ fontWeight: 700, fontSize: 17 }}>扫描添加</span>
        <div style={{ width: 36 }} />
      </header>

      <div style={{ padding: "24px 16px", display: "flex", flexDirection: "column", gap: 16 }}>
        
        {/* 摄像头扫码区域 */}
        {isScanning ? (
          <div className="card" style={{ padding: 16, display: "flex", flexDirection: "column", alignItems: "center" }}>
            <div id="reader" style={{ width: "100%", maxWidth: "400px", borderRadius: 12, overflow: "hidden" }}></div>
            <button className="btn btn-ghost btn-full" style={{ marginTop: 16 }} onClick={stopScanner}>
              取消扫码
            </button>
          </div>
        ) : (
          hasCamera && !preview && (
            <button className="btn btn-primary btn-full" style={{ padding: "16px", fontSize: 16 }} onClick={startScanner}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" style={{ marginRight: 8 }}>
                <path d="M3 7V5C3 3.89543 3.89543 3 5 3H7M17 3H19C20.1046 3 21 3.89543 21 5V7M21 17V19C21 20.1046 20.1046 21 19 21H17M7 21H5C3.89543 21 3 20.1046 3 19V17M9 9H9.01M15 9H15.01M9 15H9.01M15 15H15.01M12 12H12.01" stroke="white" strokeWidth="2" strokeLinecap="round" />
              </svg>
              使用摄像头扫码
            </button>
          )
        )}

        {/* 手动输入区 */}
        {!isScanning && (
          <div className="card" style={{ padding: 16 }}>
            <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 10 }}>或粘贴联系人码</div>
            <textarea
              className="input"
              rows={4}
              placeholder="粘贴对方的联系人码…"
              value={input}
              onChange={e => { setInput(e.target.value); setError(""); setPreview(null); }}
              style={{ resize: "none", fontFamily: "monospace", fontSize: 12 }}
            />
            
            {error && (
              <div style={{ color: "var(--danger)", fontSize: 13, marginTop: 8, display: "flex", gap: 6 }}>
                ⚠️ {error}
              </div>
            )}

            {/* 预览 */}
            {preview && (
              <div className="scale-in" style={{
                marginTop: 12, padding: 14, background: "var(--success-light)",
                border: "1px solid var(--success)", borderRadius: "var(--radius)",
              }}>
                <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 14 }}>
                  <div style={{
                    fontSize: 36, width: 56, height: 56, background: "rgba(63,185,80,0.15)",
                    borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center",
                    border: "2px solid var(--success)",
                  }}>
                    {preview.avatar}
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 17 }}>{preview.nickname}</div>
                    <div style={{ fontSize: 11, color: "var(--text-muted)", fontFamily: "monospace", marginTop: 2 }}>
                      {preview.publicKey.substring(0, 16)}…
                    </div>
                    <span className="badge badge-success" style={{ marginTop: 4 }}>✓ 已验证格式</span>
                  </div>
                </div>
                <button className="btn btn-primary btn-full" onClick={handleAdd}>
                  添加为联系人
                </button>
              </div>
            )}

            {!preview && (
              <button
                className="btn btn-ghost btn-full"
                style={{ marginTop: 12 }}
                onClick={handleParse}
              >
                解析代码
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
