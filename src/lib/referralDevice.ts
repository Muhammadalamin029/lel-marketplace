import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Crypto from "expo-crypto";
import * as Linking from "expo-linking";

const DEVICE_KEY = "lel_device_id";
const REFERRAL_CODE_KEY = "lel_referral_code";

let memoryDeviceId: string | null = null;

function fallbackDeviceId(): string {
  if (memoryDeviceId) return memoryDeviceId;
  try {
    memoryDeviceId = Crypto.randomUUID();
  } catch {
    memoryDeviceId = `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
  }
  return memoryDeviceId;
}

/**
 * Stable per-install identifier used by the backend device cap.
 * It is only ever sent as a salted hash to the referrals service.
 */
export async function getDeviceId(): Promise<string> {
  try {
    const existing = await AsyncStorage.getItem(DEVICE_KEY);
    if (existing) return existing;
    const id = fallbackDeviceId();
    await AsyncStorage.setItem(DEVICE_KEY, id);
    return id;
  } catch {
    // Storage unavailable — still return a stable value for this session so
    // the backend can apply its device rules.
    return fallbackDeviceId();
  }
}

function normalizeCode(value: unknown): string | null {
  const raw = Array.isArray(value) ? value[0] : value;
  if (typeof raw !== "string") return null;
  const code = raw.trim().toUpperCase().slice(0, 32);
  return code.length > 0 ? code : null;
}

function extractCodeFromUrl(url: string): string | null {
  try {
    const parsed = Linking.parse(url);
    const query = parsed.queryParams ?? {};
    const fromQuery =
      normalizeCode(query.ref) ??
      normalizeCode(query.referral_code) ??
      normalizeCode(query.code);
    if (fromQuery) return fromQuery;
  } catch {
    // Fall through to a plain query-string regex.
  }
  const match = url.match(/[?&](?:ref|referral_code|code)=([^&#]+)/i);
  if (!match) return null;
  try {
    return normalizeCode(decodeURIComponent(match[1]));
  } catch {
    return normalizeCode(match[1]);
  }
}

export async function setPendingReferralCode(code: string): Promise<void> {
  const normalized = normalizeCode(code);
  if (!normalized) return;
  await AsyncStorage.setItem(REFERRAL_CODE_KEY, normalized);
}

export async function getPendingReferralCode(): Promise<string | null> {
  try {
    return normalizeCode(await AsyncStorage.getItem(REFERRAL_CODE_KEY));
  } catch {
    return null;
  }
}

export async function clearPendingReferralCode(): Promise<void> {
  try {
    await AsyncStorage.removeItem(REFERRAL_CODE_KEY);
  } catch {
    // Best effort only.
  }
}

/** Capture a `?ref=CODE` from any deep link and persist it for signup. */
export async function captureReferralFromUrl(url: string | null): Promise<void> {
  if (!url) return;
  const code = extractCodeFromUrl(url);
  if (code) await setPendingReferralCode(code);
}

/**
 * Watch for referral links for the lifetime of the app. Returns a cleanup
 * function. Safe to call once from the root layout.
 */
export async function initReferralCapture(): Promise<() => void> {
  try {
    const initial = await Linking.getInitialURL();
    await captureReferralFromUrl(initial);
  } catch {
    // Ignore malformed initial URLs.
  }
  const subscription = Linking.addEventListener("url", ({ url }) => {
    captureReferralFromUrl(url).catch(() => {});
  });
  return () => subscription.remove();
}

function webBase(): string {
  return (process.env.EXPO_PUBLIC_WEB_URL ?? "https://lelstore.com").replace(
    /\/+$/,
    "",
  );
}

/** Public signup link shared with friends (works without the app installed). */
export function buildReferralLink(code: string): string {
  return `${webBase()}/?ref=${encodeURIComponent(code)}`;
}
