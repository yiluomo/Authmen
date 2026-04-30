import { createHash } from 'crypto';

interface StoredSecret {
  privateKey: string;
  createdAt: number;
  lastUsed?: number;
}

const STORAGE_KEY = 'app_user_secret';

/**
 * 生成一个随机私钥
 * @returns 32字节的随机私钥
 */
function generatePrivateKey(): string {
  // 使用更安全的随机数生成器
  const array = new Uint8Array(32);
  crypto.getRandomValues(array);
  return Array.from(array)
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * 根据设备指纹生成一个稳定的用户标识
 * @returns 设备指纹哈希
 */
function generateDeviceFingerprint(): string {
  // 收集设备信息
  const fingerprintData = {
    userAgent: navigator.userAgent,
    language: navigator.language,
    platform: navigator.platform,
    hardwareConcurrency: navigator.hardwareConcurrency || 0,
    deviceMemory: (navigator as any).deviceMemory || 4,
    screenResolution: `${screen.width}x${screen.height}`,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    // 添加一些随机性来确保唯一性
    random: Math.random().toString(36).substring(2, 15)
  };

  // 生成指纹哈希
  return createHash('sha256')
    .update(JSON.stringify(fingerprintData))
    .digest('hex');
}

/**
 * 检查是否已存在私钥
 * @returns 是否已存在私钥
 */
export function hasPrivateKey(): boolean {
  const stored = localStorage.getItem(STORAGE_KEY);
  return stored !== null;
}

/**
 * 获取现有私钥
 * @returns 私钥字符串，如果不存在则返回null
 */
export function getPrivateKey(): string | null {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const secret: StoredSecret = JSON.parse(stored);
      // 更新最后使用时间
      secret.lastUsed = Date.now();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(secret));
      return secret.privateKey;
    }
  } catch (error) {
    console.error('Failed to get private key:', error);
    // 清除可能损坏的数据
    localStorage.removeItem(STORAGE_KEY);
  }
  return null;
}

/**
 * 生成并保存新的私钥
 * @returns 新生成的私钥
 */
export function generateAndSavePrivateKey(): string {
  const privateKey = generatePrivateKey();
  const secret: StoredSecret = {
    privateKey,
    createdAt: Date.now(),
    lastUsed: Date.now()
  };

  localStorage.setItem(STORAGE_KEY, JSON.stringify(secret));
  return privateKey;
}

/**
 * 获取或创建私钥（首次使用时创建）
 * @returns 现有私钥或新创建的私钥
 */
export function getOrCreatePrivateKey(): string {
  let privateKey = getPrivateKey();
  if (!privateKey) {
    privateKey = generateAndSavePrivateKey();
  }
  return privateKey;
}

/**
 * 获取私钥元数据
 * @returns 包含创建和使用时间的对象
 */
export function getSecretMetadata(): { createdAt: number; lastUsed?: number } | null {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const secret: StoredSecret = JSON.parse(stored);
      return {
        createdAt: secret.createdAt,
        lastUsed: secret.lastUsed
      };
    }
  } catch (error) {
    console.error('Failed to get secret metadata:', error);
  }
  return null;
}

/**
 * 生成用于绑定的验证码
 * @param targetPublicKey 目标用户的公钥
 * @returns 动态验证码
 */
export function generateVerificationCode(targetPublicKey: string): string {
  const privateKey = getOrCreatePrivateKey();

  // 结合两个私钥和时间戳生成验证码
  const timestamp = Date.now();
  const combined = `${privateKey}:${targetPublicKey}:${timestamp}`;

  // 使用SHA256哈希生成验证码
  return createHash('sha256')
    .update(combined)
    .digest('hex')
    .substring(0, 8); // 取前8位作为验证码
}

/**
 * 清除存储的私钥（用于重置或安全清除）
 */
export function clearPrivateKey(): void {
  localStorage.removeItem(STORAGE_KEY);
}

/**
 * 验证私钥是否存在且有效
 * @returns 是否有效
 */
export function validatePrivateKey(): boolean {
  const privateKey = getPrivateKey();
  if (!privateKey) return false;

  // 检查私钥格式（32字节，64个十六进制字符）
  return privateKey.length === 64 && /^[0-9a-fA-F]+$/.test(privateKey);
}