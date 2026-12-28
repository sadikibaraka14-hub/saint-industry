export type ThemeId = "day" | "night";

export type ThemeLook = {
  id: ThemeId;
  fog: number;
  fogDensity: number;
  skyZenith: number;
  skyHorizon: number;
  skyDusk: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  sun: number;
  sunIntensity: number;
  cloud: number;
  groundBase: number;
  groundLine: number;
  glow: number;
  exposure: number;
  clear: number;
  windowGlow: number;
};

export const THEMES: Record<ThemeId, ThemeLook> = {
  day: {
    id: "day",
    fog: 0xd7e6f4,
    fogDensity: 0.0032,
    skyZenith: 0x8eafc8,
    skyHorizon: 0xf4f8fc,
    skyDusk: 0xd2e0f0,
    hemiSky: 0xf7fbff,
    hemiGround: 0xc5d4e4,
    hemiIntensity: 1.12,
    sun: 0xf4f8fc,
    sunIntensity: 1.55,
    cloud: 0xffffff,
    groundBase: 0xd5dee8,
    groundLine: 0x8aa0b4,
    glow: 0.7,
    exposure: 1.06,
    clear: 0xcfe3f4,
    windowGlow: 0.16,
  },
  night: {
    id: "night",
    fog: 0x121418,
    fogDensity: 0.0062,
    skyZenith: 0x040612,
    skyHorizon: 0x1a2740,
    skyDusk: 0x363c46,
    hemiSky: 0xb9c7e6,
    hemiGround: 0x1a222c,
    hemiIntensity: 0.62,
    sun: 0xd7e4ff,
    sunIntensity: 0.72,
    cloud: 0xc5d0e0,
    groundBase: 0x1a2420,
    groundLine: 0x363c46,
    glow: 1.15,
    exposure: 1.02,
    clear: 0x121418,
    windowGlow: 1.05,
  },
};

export function isThemeId(value: string | null): value is ThemeId {
  return value === "day" || value === "night";
}