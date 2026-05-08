/**
 * TOTP (Time-based One-Time Password) 引擎
 * 基于 RFC 6238 标准实现，完全在浏览器端运行
 * 用于 P2P 离线身份验证
 */

// TOTP 时间步长（秒）
const TOTP_STEP = 30;
// 验证码位数
const TOTP_DIGITS = 6;
// 允许的时间偏差窗口（前后各N个时间步）
const TOTP_WINDOW = 1;

/**
 * 将十六进制字符串转为 Uint8Array
 */
function hexToBytes(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < hex.length; i += 2) {
    bytes[i / 2] = parseInt(hex.substring(i, i + 2), 16);
  }
  return bytes;
}

/**
 * 将数字转为 8 字节大端序 Uint8Array
 */
function counterToBytes(counter: number): Uint8Array {
  const bytes = new Uint8Array(8);
  let tmp = counter;
  for (let i = 7; i >= 0; i--) {
    bytes[i] = tmp & 0xff;
    tmp = Math.floor(tmp / 256);
  }
  return bytes;
}

/**
 * HMAC-SHA1 实现（使用 Web Crypto API）
 */
async function hmacSha1(keyBytes: Uint8Array, data: Uint8Array): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey(
    'raw',
    keyBytes,
    { name: 'HMAC', hash: 'SHA-1' },
    false,
    ['sign']
  );
  const signature = await crypto.subtle.sign('HMAC', key, data);
  return new Uint8Array(signature);
}

/**
 * 生成 HOTP 验证码
 */
async function generateHOTP(secret: string, counter: number): Promise<string> {
  const keyBytes = hexToBytes(secret.padEnd(40, '0').substring(0, 40));
  const counterBytes = counterToBytes(counter);
  
  const hmac = await hmacSha1(keyBytes, counterBytes);
  
  // 动态截断
  const offset = hmac[hmac.length - 1] & 0x0f;
  const code =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  
  const otp = code % Math.pow(10, TOTP_DIGITS);
  return otp.toString().padStart(TOTP_DIGITS, '0');
}

/**
 * 获取当前时间计数器
 */
function getTimeCounter(timestamp?: number): number {
  const ts = timestamp ?? Date.now();
  return Math.floor(ts / 1000 / TOTP_STEP);
}

/**
 * 生成当前 TOTP 验证码
 * @param sharedSecret 双方共享的密钥（由双方私钥派生）
 */
export async function generateTOTP(sharedSecret: string): Promise<string> {
  const counter = getTimeCounter();
  return generateHOTP(sharedSecret, counter);
}

/**
 * 验证 TOTP 验证码（允许时间窗口偏差）
 * @param sharedSecret 双方共享的密钥
 * @param token 用户输入的验证码
 */
export async function verifyTOTP(sharedSecret: string, token: string): Promise<boolean> {
  const counter = getTimeCounter();
  
  for (let delta = -TOTP_WINDOW; delta <= TOTP_WINDOW; delta++) {
    const expected = await generateHOTP(sharedSecret, counter + delta);
    if (expected === token.trim()) {
      return true;
    }
  }
  return false;
}

/**
 * 获取当前时间步剩余秒数
 */
export function getRemainingSeconds(): number {
  const now = Math.floor(Date.now() / 1000);
  return TOTP_STEP - (now % TOTP_STEP);
}

/**
 * 获取当前时间步进度（0-1）
 */
export function getStepProgress(): number {
  const remaining = getRemainingSeconds();
  return (TOTP_STEP - remaining) / TOTP_STEP;
}

/**
 * 从两个私钥派生共享密钥
 * 使用确定性哈希确保双方计算结果一致
 * @param myKey 我的私钥
 * @param theirKey 对方的公钥
 */
export async function deriveSharedSecret(myKey: string, theirKey: string): Promise<string> {
  // 将两个密钥排序后拼接，确保双方计算结果一致
  const keys = [myKey, theirKey].sort();
  const combined = keys.join(':authenmen:');
  
  const encoder = new TextEncoder();
  const data = encoder.encode(combined);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = new Uint8Array(hashBuffer);
  
  return Array.from(hashArray)
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}
