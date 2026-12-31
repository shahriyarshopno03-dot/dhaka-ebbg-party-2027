import type { GuestEntry } from './types';

export const LS_DEVICE_ID = 'dhaka-ebbg-2027-device-id';
export const LS_LOCKED_PASS = 'dhaka-ebbg-2027-locked-pass';
export const COOKIE_DEVICE_ID = 'ebq_device_id';

// Legacy keys (gracefully migrated so existing users keep their 1 locked pass)
const LEGACY_VIP_PASS = 'dhaka-ebbg-2027-vip-pass';
const LEGACY_STD_PASS = 'dhaka-ebbg-2027-std-pass';

function readCookie(name: string): string | null {
  if (typeof document === 'undefined') return null;
  const parts = document.cookie.split(';');
  for (const part of parts) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return decodeURIComponent(v.join('='));
  }
  return null;
}

function writeCookie(name: string, value: string, maxAgeSec = 31536000) {
  if (typeof document === 'undefined') return;
  try {
    document.cookie = `${name}=${encodeURIComponent(value)}; Path=/; Max-Age=${maxAgeSec}; SameSite=Lax`;
  } catch {
    // ignore cookie errors in restricted webviews
  }
}

function makeUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `dev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function getOrCreateDeviceId(): string {
  if (typeof window === 'undefined') return '';
  let existing = '';
  try {
    existing = localStorage.getItem(LS_DEVICE_ID) || '';
  } catch {
    // ignore
  }
  if (!existing) {
    existing = readCookie(COOKIE_DEVICE_ID) || '';
  }
  if (!existing || existing.length < 8) {
    existing = makeUuid();
  }
  try {
    localStorage.setItem(LS_DEVICE_ID, existing);
  } catch {
    // ignore
  }
  writeCookie(COOKIE_DEVICE_ID, existing);
  return existing;
}

export function getLockedLocalPass(): GuestEntry | null {
  if (typeof window === 'undefined') return null;
  try {
    const lockedRaw = localStorage.getItem(LS_LOCKED_PASS);
    if (lockedRaw) {
      const parsed = JSON.parse(lockedRaw) as GuestEntry;
      if (parsed?.passCode && parsed?.name) return parsed;
    }

    // One-time migration from legacy v1/v2 keys
    const legacyVip = localStorage.getItem(LEGACY_VIP_PASS);
    if (legacyVip) {
      const parsed = JSON.parse(legacyVip) as GuestEntry;
      if (parsed?.passCode && parsed?.name) {
        saveLockedLocalPass(parsed);
        return parsed;
      }
    }
    const legacyStd = localStorage.getItem(LEGACY_STD_PASS);
    if (legacyStd) {
      const parsed = JSON.parse(legacyStd) as GuestEntry;
      if (parsed?.passCode && parsed?.name) {
        saveLockedLocalPass(parsed);
        return parsed;
      }
    }
  } catch {
    // ignore parse/storage errors
  }
  return null;
}

export function saveLockedLocalPass(guest: GuestEntry): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(LS_LOCKED_PASS, JSON.stringify(guest));
    // Clear legacy dual slots so strictly 1 pass exists per device
    localStorage.removeItem(LEGACY_VIP_PASS);
    localStorage.removeItem(LEGACY_STD_PASS);
  } catch {
    // ignore
  }
}
