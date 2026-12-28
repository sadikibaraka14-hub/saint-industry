import { DISTRICTS, domainFromUrl, type DistrictId, type Site } from "./catalog";

const PIN_KEY = "saint-city-pins-v2";
const CUSTOM_KEY = "saint-city-custom-v2";
const WAITLIST_KEY = "saint-industry-waitlist-v1";

export type CustomDraft = {
  name: string;
  url: string;
  district: DistrictId;
};

export function loadPins(): string[] {
  try {
    const raw = localStorage.getItem(PIN_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === "string") : [];
  } catch {
    return [];
  }
}

export function savePins(ids: string[]): void {
  localStorage.setItem(PIN_KEY, JSON.stringify([...new Set(ids)]));
}

export function loadCustomSites(): Site[] {
  try {
    const raw = localStorage.getItem(CUSTOM_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed.flatMap((item) => {
      if (!item || typeof item !== "object") return [];
      const record = item as Partial<Site>;
      if (!record.id || !record.name || !record.url || !record.district) return [];
      if (!DISTRICTS.some((district) => district.id === record.district)) return [];
      const safe = normalizeUrl(record.url);
      if (!safe) return [];
      const district = DISTRICTS.find((entry) => entry.id === record.district)!;
      return [{
        id: record.id,
        name: String(record.name).replace(/[\u0000-\u001f]/g, "").trim().slice(0, 32),
        url: safe,
        domain: domainFromUrl(safe),
        tagline: "A personal building in My City.",
        district: record.district,
        accent: district.accent,
        glow: district.glow,
        shape: 8,
        custom: true,
      }];
    });
  } catch {
    return [];
  }
}

export function saveCustomSites(sites: Site[]): void {
  localStorage.setItem(
    CUSTOM_KEY,
    JSON.stringify(sites.map((site) => ({ id: site.id, name: site.name, url: site.url, district: site.district }))),
  );
}

export function normalizeUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const url = new URL(candidate);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    if (!url.hostname.includes(".")) return null;
    return url.toString();
  } catch {
    return null;
  }
}

export function loadWaitlistEmail(): string | null {
  try {
    const raw = localStorage.getItem(WAITLIST_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { email?: unknown };
    return typeof parsed.email === "string" ? parsed.email : null;
  } catch {
    return null;
  }
}

export function loadWaitlistName(): string | null {
  try {
    const raw = localStorage.getItem(WAITLIST_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { name?: unknown };
    return typeof parsed.name === "string" ? parsed.name : null;
  } catch {
    return null;
  }
}

export function saveWaitlistEmail(email: string, name = ""): void {
  localStorage.setItem(WAITLIST_KEY, JSON.stringify({ email, name, joinedAt: Date.now() }));
}

export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export function makeCustomSite(draft: CustomDraft): Site | null {
  const name = draft.name.replace(/[\u0000-\u001f]/g, "").trim().slice(0, 32);
  const url = normalizeUrl(draft.url);
  if (!name || !url) return null;
  const district = DISTRICTS.find((entry) => entry.id === draft.district);
  if (!district) return null;
  return {
    id: `custom-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    name,
    url,
    domain: domainFromUrl(url),
    tagline: "A personal building in My City.",
    district: district.id,
    accent: district.accent,
    glow: district.glow,
    shape: 8,
    custom: true,
  };
}