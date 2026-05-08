/**
 * 本地密钥与联系人管理
 * 所有数据都存储在 localStorage 中，完全离线
 */

const MY_SECRET_KEY = 'authenmen_my_secret';
const CONTACTS_KEY = 'authenmen_contacts';
const MY_PROFILE_KEY = 'authenmen_profile';

// ============= 类型定义 =============

export interface MyProfile {
  nickname: string;
  avatar: string; // emoji 作为头像
  createdAt: number;
}

export interface Contact {
  id: string;           // 唯一 ID
  nickname: string;     // 昵称
  avatar: string;       // emoji 头像
  publicKey: string;    // 对方公钥（64字符十六进制）
  addedAt: number;      // 添加时间
  lastVerified?: number; // 最近一次验证成功的时间
  verifyCount?: number;  // 累计验证次数
}

export interface SharePayload {
  version: number;
  publicKey: string;
  nickname: string;
  avatar: string;
}

// ============= 私钥管理 =============

/**
 * 生成新的随机私钥（32字节）
 */
function generateKey(): string {
  const array = new Uint8Array(32);
  crypto.getRandomValues(array);
  return Array.from(array).map(b => b.toString(16).padStart(2, '0')).join('');
}

/**
 * 获取我的私钥，若不存在则生成
 */
export function getOrCreateMyKey(): string {
  let key = localStorage.getItem(MY_SECRET_KEY);
  if (!key) {
    key = generateKey();
    localStorage.setItem(MY_SECRET_KEY, key);
  }
  return key;
}

/**
 * 获取我的私钥（可能为 null）
 */
export function getMyKey(): string | null {
  return localStorage.getItem(MY_SECRET_KEY);
}

/**
 * 重置私钥（危险操作，会导致所有共享密钥失效）
 */
export function resetMyKey(): string {
  const key = generateKey();
  localStorage.setItem(MY_SECRET_KEY, key);
  return key;
}

// ============= 个人资料管理 =============

const DEFAULT_AVATARS = ['🦊', '🐻', '🐼', '🐨', '🐯', '🦁', '🐸', '🐧', '🦄', '🐉', '🦋', '🌟'];

function randomAvatar(): string {
  return DEFAULT_AVATARS[Math.floor(Math.random() * DEFAULT_AVATARS.length)];
}

/**
 * 获取我的个人资料
 */
export function getMyProfile(): MyProfile | null {
  const stored = localStorage.getItem(MY_PROFILE_KEY);
  if (!stored) return null;
  try {
    return JSON.parse(stored) as MyProfile;
  } catch {
    return null;
  }
}

/**
 * 保存我的个人资料
 */
export function saveMyProfile(profile: MyProfile): void {
  localStorage.setItem(MY_PROFILE_KEY, JSON.stringify(profile));
}

/**
 * 获取或创建默认个人资料
 */
export function getOrCreateProfile(): MyProfile {
  const existing = getMyProfile();
  if (existing) return existing;
  
  const profile: MyProfile = {
    nickname: '我',
    avatar: randomAvatar(),
    createdAt: Date.now(),
  };
  saveMyProfile(profile);
  return profile;
}

// ============= 联系人管理 =============

/**
 * 获取所有联系人
 */
export function getContacts(): Contact[] {
  const stored = localStorage.getItem(CONTACTS_KEY);
  if (!stored) return [];
  try {
    return JSON.parse(stored) as Contact[];
  } catch {
    return [];
  }
}

/**
 * 保存联系人列表
 */
function saveContacts(contacts: Contact[]): void {
  localStorage.setItem(CONTACTS_KEY, JSON.stringify(contacts));
}

/**
 * 添加联系人
 */
export function addContact(contact: Omit<Contact, 'id' | 'addedAt'>): Contact {
  const contacts = getContacts();
  
  // 检查是否已存在相同公钥
  const existing = contacts.find(c => c.publicKey === contact.publicKey);
  if (existing) {
    return existing;
  }
  
  const newContact: Contact = {
    ...contact,
    id: generateId(),
    addedAt: Date.now(),
    verifyCount: 0,
  };
  
  contacts.unshift(newContact);
  saveContacts(contacts);
  return newContact;
}

/**
 * 更新联系人信息
 */
export function updateContact(id: string, updates: Partial<Contact>): Contact | null {
  const contacts = getContacts();
  const idx = contacts.findIndex(c => c.id === id);
  if (idx === -1) return null;
  
  contacts[idx] = { ...contacts[idx], ...updates };
  saveContacts(contacts);
  return contacts[idx];
}

/**
 * 记录验证成功
 */
export function recordVerification(contactId: string): void {
  const contacts = getContacts();
  const idx = contacts.findIndex(c => c.id === contactId);
  if (idx === -1) return;
  
  contacts[idx].lastVerified = Date.now();
  contacts[idx].verifyCount = (contacts[idx].verifyCount ?? 0) + 1;
  saveContacts(contacts);
}

/**
 * 删除联系人
 */
export function deleteContact(id: string): void {
  const contacts = getContacts().filter(c => c.id !== id);
  saveContacts(contacts);
}

/**
 * 根据 ID 获取联系人
 */
export function getContactById(id: string): Contact | null {
  return getContacts().find(c => c.id === id) ?? null;
}

// ============= 二维码分享数据 =============

/**
 * 生成分享载荷（用于二维码）
 */
export function createSharePayload(myKey: string, profile: MyProfile): SharePayload {
  return {
    version: 1,
    publicKey: myKey, // 公钥即私钥（此模式下双方协商共享密钥）
    nickname: profile.nickname,
    avatar: profile.avatar,
  };
}

/**
 * 将分享载荷编码为字符串
 */
export function encodeSharePayload(payload: SharePayload): string {
  const jsonStr = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(jsonStr);
  const binString = Array.from(bytes).map(b => String.fromCharCode(b)).join('');
  return btoa(binString);
}

/**
 * 解码分享载荷字符串
 */
export function decodeSharePayload(encoded: string): SharePayload | null {
  try {
    const binString = atob(encoded);
    const bytes = new Uint8Array(binString.length);
    for (let i = 0; i < binString.length; i++) {
      bytes[i] = binString.charCodeAt(i);
    }
    const jsonStr = new TextDecoder().decode(bytes);
    const payload = JSON.parse(jsonStr) as SharePayload;
    if (
      payload.version === 1 &&
      typeof payload.publicKey === 'string' &&
      payload.publicKey.length === 64 &&
      /^[0-9a-f]+$/.test(payload.publicKey)
    ) {
      return payload;
    }
    return null;
  } catch {
    return null;
  }
}

// ============= 工具函数 =============

function generateId(): string {
  const array = new Uint8Array(8);
  crypto.getRandomValues(array);
  return Array.from(array).map(b => b.toString(16).padStart(2, '0')).join('');
}

/**
 * 格式化时间戳为易读字符串
 */
export function formatTime(timestamp: number): string {
  const now = Date.now();
  const diff = now - timestamp;
  
  if (diff < 60_000) return '刚刚';
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)} 分钟前`;
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)} 小时前`;
  if (diff < 604_800_000) return `${Math.floor(diff / 86_400_000)} 天前`;
  
  return new Date(timestamp).toLocaleDateString('zh-CN');
}