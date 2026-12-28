import type { DistrictId, Site } from "./catalog";
import { normalizeUrl } from "./storage";

export type SharedCity = {
  pins: string[];
  custom: Array<{ name: string; url: string; district: DistrictId }>;
};

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(value: string): string {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((value.length + 3) % 4);
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export function encodeCity(pins: string[], custom: Site[]): string {
  const payload: SharedCity = {
    pins,
    custom: custom.map((site) => ({ name: site.name, url: site.url, district: site.district })),
  };
  return toBase64Url(JSON.stringify(payload));
}

export function decodeCity(value: string): SharedCity | null {
  try {
    const parsed = JSON.parse(fromBase64Url(value)) as Partial<SharedCity>;
    const pins = Array.isArray(parsed.pins) ? parsed.pins.filter((id): id is string => typeof id === "string").slice(0, 80) : [];
    const custom = Array.isArray(parsed.custom)
      ? parsed.custom.flatMap((item) => {
          if (!item || typeof item !== "object") return [];
          const name = typeof item.name === "string" ? item.name.replace(/[\u0000-\u001f]/g, "").trim().slice(0, 32) : "";
          const url = typeof item.url === "string" ? normalizeUrl(item.url) : null;
          const district = item.district;
          if (!name || !url) return [];
          if (district !== "platforms" && district !== "gaming" && district !== "shopping" && district !== "ai") return [];
          return [{ name, url, district }];
        }).slice(0, 24)
      : [];
    return { pins, custom };
  } catch {
    return null;
  }
}

export function shareUrl(encoded: string): string {
  const url = new URL(window.location.href);
  url.searchParams.set("city", encoded);
  return url.toString();
}