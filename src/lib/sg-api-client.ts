import { ApiError } from "@/lib/api-client";

const SG_TOKEN_KEY = "bold_sg_admin_api_token";

export function sgApiEnabled(): boolean {
  const base = import.meta.env.PUBLIC_SG_API_BASE;
  return typeof base === "string" && base.trim().length > 0;
}

export function sgApiBaseUrl(): string {
  return String(import.meta.env.PUBLIC_SG_API_BASE ?? "")
    .trim()
    .replace(/\/$/, "");
}

export type SgApiSession = {
  id: string;
  date: string;
  time: string;
  capacity: number;
  booked: number;
  closed: boolean;
};

export type SgPublishedContent = {
  venueName?: string;
  locationText?: string;
  gallery?: { src: string; alt?: string; objectPosition?: string }[];
};

async function sgGuestFetch<T>(path: string, init?: RequestInit): Promise<T | null> {
  if (!sgApiEnabled()) return null;
  try {
    const res = await fetch(`${sgApiBaseUrl()}${path}`, init);
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export function fetchSgSessions(): Promise<SgApiSession[] | null> {
  return sgGuestFetch<SgApiSession[]>("/social-games/sessions");
}

export function fetchSgPublishedContent(): Promise<SgPublishedContent | null> {
  return sgGuestFetch<SgPublishedContent>("/social-games/content");
}

export function getSgAdminToken(): string | null {
  if (typeof localStorage === "undefined") return null;
  return localStorage.getItem(SG_TOKEN_KEY);
}

export function setSgAdminToken(token: string): void {
  localStorage.setItem(SG_TOKEN_KEY, token);
}

export function clearSgAdminToken(): void {
  localStorage.removeItem(SG_TOKEN_KEY);
}

export async function sgAdminApiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const token = getSgAdminToken();
  const headers = new Headers(init?.headers);
  if (!headers.has("Content-Type") && init?.body) headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const res = await fetch(`${sgApiBaseUrl()}${path}`, { ...init, headers });
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { message?: string | string[] } | null;
    const msg = body?.message;
    const text = Array.isArray(msg) ? msg[0] : typeof msg === "string" ? msg : res.statusText;
    throw new ApiError(res.status, text || "Request failed");
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export async function sgAdminLogin(username: string, password: string) {
  if (!sgApiEnabled()) return { ok: false as const, error: "API not configured" };
  try {
    const res = await fetch(`${sgApiBaseUrl()}/auth/social-games-admin/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    if (!res.ok) {
      const body = (await res.json().catch(() => null)) as { message?: string } | null;
      return { ok: false as const, error: body?.message ?? "Login failed" };
    }
    const data = (await res.json()) as { accessToken: string };
    setSgAdminToken(data.accessToken);
    return { ok: true as const };
  } catch {
    return { ok: false as const, error: "Network error" };
  }
}

export function isSgAdminLoggedIn(): boolean {
  return Boolean(getSgAdminToken());
}

export type SgGuestOrder = {
  id: string;
  date: string;
  time: string;
  partySize: number;
  bookingStatus: string;
  bookingStatusLabelZh: string;
  bookingStatusLabelEn?: string;
  paymentProofUploaded?: boolean;
  remainingSeats?: number;
  createdAt?: string;
};

export type SgAdminBooking = {
  id: string;
  date: string;
  time: string;
  guestName: string;
  dialCode: string;
  phone: string;
  partySize: number;
  bookingStatus: string;
  sessionId?: string;
  paymentProofUploaded?: boolean;
  createdAt?: string;
};

export async function sgCreatePendingBooking(body: {
  sessionId: string;
  guestName: string;
  dialCode: string;
  phone: string;
  partySize: number;
}): Promise<{ ok: true; booking: { id: string } } | { ok: false; error: string }> {
  if (!sgApiEnabled()) return { ok: false, error: "API not configured" };
  try {
    const res = await fetch(`${sgApiBaseUrl()}/social-games/bookings`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const payload = (await res.json().catch(() => null)) as { message?: string | string[] } | null;
      const msg = payload?.message;
      const text = Array.isArray(msg) ? msg[0] : typeof msg === "string" ? msg : res.statusText;
      return { ok: false, error: text || "Request failed" };
    }
    const booking = (await res.json()) as { id: string };
    return { ok: true, booking };
  } catch {
    return { ok: false, error: "Network error" };
  }
}

export async function sgLookupOrders(query: {
  id?: string;
  phone?: string;
  dialCode?: string;
}): Promise<SgGuestOrder[] | null> {
  if (!sgApiEnabled()) return null;
  const q = new URLSearchParams();
  if (query.id?.trim()) q.set("id", query.id.trim());
  if (query.dialCode?.trim()) q.set("dialCode", query.dialCode.trim());
  if (query.phone?.trim()) q.set("phone", query.phone.trim());
  if (![...q.keys()].length) return [];
  const res = await fetch(`${sgApiBaseUrl()}/social-games/orders/lookup?${q}`);
  if (!res.ok) return null;
  return res.json() as Promise<SgGuestOrder[]>;
}

export async function sgUploadPaymentProof(
  orderId: string,
  phone: string,
  file: File,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!sgApiEnabled()) return { ok: false, error: "API not configured" };
  const fd = new FormData();
  fd.append("phone", phone.replace(/\s/g, ""));
  fd.append("file", file, file.name || "proof.jpg");
  try {
    const res = await fetch(`${sgApiBaseUrl()}/social-games/bookings/${encodeURIComponent(orderId)}/payment-proof`, {
      method: "POST",
      body: fd,
    });
    if (!res.ok) {
      const payload = (await res.json().catch(() => null)) as { message?: string | string[] } | null;
      const msg = payload?.message;
      const text = Array.isArray(msg) ? msg[0] : typeof msg === "string" ? msg : res.statusText;
      return { ok: false, error: text || "Upload failed" };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: "Network error" };
  }
}

export async function sgAdminFetchPaymentProofObjectUrl(bookingId: string): Promise<string | null> {
  const token = getSgAdminToken();
  if (!token || !sgApiEnabled()) return null;
  const res = await fetch(
    `${sgApiBaseUrl()}/social-games/admin/bookings/${encodeURIComponent(bookingId)}/payment-proof`,
    { headers: { Authorization: `Bearer ${token}` } },
  );
  if (!res.ok) return null;
  const blob = await res.blob();
  return URL.createObjectURL(blob);
}