export type BrandForm =
  | "monolith"
  | "spire"
  | "fins"
  | "drum"
  | "twin"
  | "steps"
  | "rocket"
  | "boutique"
  | "slash"
  | "wave"
  | "stripes"
  | "ring"
  | "hall";

export type BrandLook = {
  body: number;
  accent: number;
  trim: number;
  metalness: number;
  roughness: number;
  form: BrandForm;
  mark: string;
  markBg: string;
  markFg: string;
};

const look = (
  body: number,
  accent: number,
  trim: number,
  form: BrandForm,
  mark: string,
  markBg: string,
  markFg: string,
  metalness = 0.42,
  roughness = 0.34,
): BrandLook => ({ body, accent, trim, metalness, roughness, form, mark, markBg, markFg });

export const BRANDS: Record<string, BrandLook> = {
  youtube: look(0xf4f6f8, 0xff0033, 0x282828, "spire", "▶", "#ff0033", "#ffffff", 0.28, 0.3),
  tiktok: look(0x111318, 0x25f4ee, 0xfe2c55, "fins", "♪", "#111111", "#25f4ee", 0.55, 0.22),
  instagram: look(0xf7f1ea, 0xe1306c, 0xf77737, "drum", "◎", "#e1306c", "#ffffff", 0.22, 0.28),
  x: look(0x0d0d0d, 0xffffff, 0x8a8a8a, "spire", "X", "#000000", "#ffffff", 0.62, 0.24),
  snapchat: look(0xfffcf2, 0xfffc00, 0x111111, "drum", "◉", "#fffc00", "#111111", 0.18, 0.32),
  discord: look(0x1e2140, 0x5865f2, 0xffffff, "hall", "◈", "#5865f2", "#ffffff", 0.4, 0.3),
  twitch: look(0x18181b, 0x9146ff, 0xbf94ff, "hall", "▣", "#9146ff", "#ffffff", 0.46, 0.28),
  spotify: look(0x191414, 0x1db954, 0x1ed760, "wave", "≋", "#191414", "#1db954", 0.38, 0.3),
  netflix: look(0x0b0b0b, 0xe50914, 0xffffff, "monolith", "N", "#000000", "#e50914", 0.5, 0.26),

  playstation: look(0xf4f7fb, 0x0070d1, 0x003791, "fins", "PS", "#ffffff", "#0070d1", 0.34, 0.26),
  xbox: look(0x101410, 0x9bf00b, 0x107c10, "monolith", "X", "#0e0e0e", "#9bf00b", 0.58, 0.28),
  steam: look(0x1b2838, 0x66c0f4, 0x2a475e, "steps", "S", "#1b2838", "#66c0f4", 0.5, 0.36),
  nintendo: look(0xf7f7f7, 0xe60012, 0xffffff, "ring", "N", "#e60012", "#ffffff", 0.22, 0.3),

  amazon: look(0x232f3e, 0xff9900, 0xffffff, "hall", "a", "#232f3e", "#ff9900", 0.36, 0.34),
  apple: look(0xf5f5f7, 0xa2aaad, 0xffffff, "drum", "A", "#f5f5f7", "#1d1d1f", 0.18, 0.16),
  nike: look(0xf4f4f4, 0x111111, 0xfa5400, "fins", "✓", "#111111", "#ffffff", 0.3, 0.28),
  adidas: look(0xf7f7f7, 0x000000, 0xffffff, "stripes", "///", "#000000", "#ffffff", 0.28, 0.3),
  zara: look(0xf8f6f2, 0x111111, 0xc8c2b8, "fins", "Z", "#111111", "#ffffff", 0.24, 0.28),
  stockx: look(0x0f0f0f, 0x00c805, 0xffffff, "steps", "SX", "#0f0f0f", "#00c805", 0.48, 0.3),
  goat: look(0xf3efe8, 0x111111, 0xc4a574, "hall", "G", "#111111", "#f3efe8", 0.26, 0.3),
  louisvuitton: look(0xf3e6c8, 0x5c4033, 0xc6a15b, "boutique", "LV", "#3b2a1d", "#e8d3a2", 0.34, 0.28),
  gucci: look(0xf6efe4, 0x1b4d3e, 0xc5a46e, "boutique", "GG", "#1b4d3e", "#c5a46e", 0.32, 0.28),
  supreme: look(0xf7f7f7, 0xe10600, 0xffffff, "monolith", "SUP", "#e10600", "#ffffff", 0.2, 0.32),
  lululemon: look(0xf7f4ef, 0xc8102e, 0x111111, "fins", "Ω", "#c8102e", "#ffffff", 0.22, 0.28),
  uniqlo: look(0xffffff, 0xff0000, 0x111111, "hall", "U", "#ff0000", "#ffffff", 0.16, 0.34),
  sephora: look(0x111111, 0xffffff, 0xf4c2c2, "fins", "S", "#000000", "#ffffff", 0.5, 0.24),
  tesla: look(0xd9dde3, 0xcc0000, 0x111111, "slash", "T", "#111111", "#cc0000", 0.7, 0.2),
  samsung: look(0xf2f6fb, 0x1428a0, 0xffffff, "twin", "S", "#1428a0", "#ffffff", 0.4, 0.26),
  sony: look(0x1a1a1a, 0xffffff, 0x8a8a8a, "twin", "SO", "#000000", "#ffffff", 0.55, 0.24),
  walmart: look(0xf4f8fc, 0x0071ce, 0xffc220, "hall", "W", "#0071ce", "#ffc220", 0.22, 0.34),
  target: look(0xffffff, 0xcc0000, 0xffffff, "ring", "◎", "#cc0000", "#ffffff", 0.18, 0.3),

  grok: look(0x0c0c0e, 0xffffff, 0x8d8d8d, "slash", "/", "#0c0c0e", "#ffffff", 0.62, 0.22),
  chatgpt: look(0xf4f7f6, 0x10a37f, 0x0d0d0d, "drum", "◎", "#10a37f", "#ffffff", 0.24, 0.28),
  claude: look(0xf6f1ea, 0xd97757, 0x1f1f1f, "boutique", "C", "#d97757", "#fff8f3", 0.22, 0.3),
  gemini: look(0xf5f8ff, 0x4e82ee, 0x9b72f2, "twin", "✦", "#1a1a2e", "#8ab4f8", 0.36, 0.24),
  antigravity: look(0xeef3f8, 0x4285f4, 0x34a853, "spire", "A", "#4285f4", "#ffffff", 0.3, 0.26),
  metaai: look(0xf4f7fb, 0x0668e1, 0xffffff, "drum", "∞", "#0668e1", "#ffffff", 0.28, 0.26),
  copilot: look(0xf3f6fb, 0x0078d4, 0x50e6ff, "steps", "✦", "#0078d4", "#ffffff", 0.34, 0.28),
  perplexity: look(0x0f1419, 0x22b8cd, 0xffffff, "fins", "P", "#0f1419", "#22b8cd", 0.48, 0.24),
  deepseek: look(0x0b1b33, 0x4d6bfe, 0xffffff, "spire", "D", "#0b1b33", "#4d6bfe", 0.5, 0.24),
  nvidia: look(0x1a1f16, 0x76b900, 0xb4e04a, "monolith", "N", "#1a1f16", "#76b900", 0.66, 0.22),
  palantir: look(0x101418, 0xffffff, 0x6f7c88, "monolith", "P", "#101418", "#ffffff", 0.58, 0.24),
  huggingface: look(0xfff6d8, 0xffd21e, 0x111111, "drum", "☺", "#ffd21e", "#111111", 0.18, 0.32),
  cursor: look(0x111111, 0xf5f5f5, 0x8a8a8a, "slash", "▸", "#111111", "#ffffff", 0.55, 0.24),
  midjourney: look(0xf7f4ef, 0x111111, 0xc8b8a0, "spire", "M", "#111111", "#f7f4ef", 0.26, 0.28),
  figma: look(0xf7f7f7, 0xa259ff, 0x0acf83, "twin", "F", "#1e1e1e", "#a259ff", 0.28, 0.28),
  canva: look(0xf4fbff, 0x00c4cc, 0x7d2ae8, "steps", "C", "#00c4cc", "#ffffff", 0.22, 0.3),
  notion: look(0xffffff, 0x111111, 0xe8e4dc, "steps", "N", "#ffffff", "#111111", 0.16, 0.34),
  blender: look(0x1d2b36, 0xe87d0d, 0xffffff, "ring", "B", "#e87d0d", "#ffffff", 0.4, 0.3),
  spacex: look(0xcfd5dc, 0x111111, 0xffffff, "rocket", "X", "#111111", "#ffffff", 0.78, 0.18),
  google: look(0xffffff, 0x4285f4, 0xea4335, "twin", "G", "#ffffff", "#4285f4", 0.22, 0.28),
};

export function brandFor(id: string, fallbackAccent: number, fallbackGlow: number): BrandLook {
  return BRANDS[id] ?? look(0xe8eef4, fallbackAccent, fallbackGlow, "hall", "•", "#122033", "#ffffff");
}