import * as THREE from "three";
import {
  siAdidas,
  siApple,
  siBlender,
  siClaude,
  siCursor,
  siDeepseek,
  siDiscord,
  siFigma,
  siGithubcopilot,
  siGoogle,
  siGooglegemini,
  siHuggingface,
  siInstagram,
  siMeta,
  siNetflix,
  siNike,
  siNotion,
  siNvidia,
  siPalantir,
  siPerplexity,
  siPlaystation,
  siSamsung,
  siSnapchat,
  siSony,
  siSpacex,
  siSpotify,
  siSteam,
  siStockx,
  siTarget,
  siTesla,
  siTiktok,
  siTwitch,
  siUniqlo,
  siX,
  siYoutube,
  siZara,
  type SimpleIcon,
} from "simple-icons";

export type BrandLogo = {
  title: string;
  bg: string;
  fg: string;
  svg: string;
};

const SIMPLE: Record<string, SimpleIcon> = {
  youtube: siYoutube,
  tiktok: siTiktok,
  instagram: siInstagram,
  x: siX,
  snapchat: siSnapchat,
  discord: siDiscord,
  twitch: siTwitch,
  spotify: siSpotify,
  netflix: siNetflix,
  playstation: siPlaystation,
  steam: siSteam,
  apple: siApple,
  nike: siNike,
  adidas: siAdidas,
  zara: siZara,
  stockx: siStockx,
  uniqlo: siUniqlo,
  tesla: siTesla,
  samsung: siSamsung,
  sony: siSony,
  target: siTarget,
  claude: siClaude,
  gemini: siGooglegemini,
  metaai: siMeta,
  copilot: siGithubcopilot,
  perplexity: siPerplexity,
  deepseek: siDeepseek,
  nvidia: siNvidia,
  palantir: siPalantir,
  huggingface: siHuggingface,
  cursor: siCursor,
  figma: siFigma,
  notion: siNotion,
  blender: siBlender,
  spacex: siSpacex,
  google: siGoogle,
};

const CUSTOM: Record<string, { title: string; bg: string; fg: string; body: string }> = {
  saint: {
    title: "Saint Industry",
    bg: "#121418",
    fg: "#d2e0f0",
    body: `<path fill="#d2e0f0" d="M8.6 4.2c-1.8-.2-3.6.8-4.2 2.4-.6 1.7.4 3 2.2 3.6 1.5.5 2.3 1 2.2 1.8-.1.9-1.3 1.4-2.6 1.2-1.1-.2-2-.8-2.5-1.6L2.4 13c.8 1.4 2.4 2.3 4.2 2.3 2.2 0 3.8-1.3 3.7-3.1-.1-1.6-1.4-2.4-3.2-3-1.2-.4-1.8-.8-1.7-1.5.1-.7 1-1.1 2-1 .8.1 1.5.5 1.9 1.1l1.3-1.2C10 4.8 9.4 4.3 8.6 4.2z"/><path fill="#ffffff" d="M11.4 6.4h1.7l1.8 6.2h-1.3l-.3-1.2H12l-.3 1.2h-1.3zm.8 3.8h1.2l-.6-2.2zm2.8-3.8h1.1v6.2H15zm1.8 0h1.1l2.2 3.8V6.4h1.1v6.2h-1.1l-2.2-3.8v3.8h-1.1zm4.2 0h4.2v1.1h-1.5v5.1h-1.2V7.5h-1.5z"/>`,
  },
  xbox: {
    title: "Xbox",
    bg: "#0e0e0e",
    fg: "#9bf00b",
    body: `<circle cx="12" cy="12" r="9.2" fill="none" stroke="#9bf00b" stroke-width="1.6"/><path fill="#9bf00b" d="M7.1 6.4c2.2 1.5 3.6 3.6 4.9 6.4 1.3-2.8 2.7-4.9 4.9-6.4-1.5 2.8-2.4 5.2-2.6 8.2h-4.6c-.2-3-1.1-5.4-2.6-8.2zm.2 11.1c1.6-1.2 3-2.9 4.7-5.6 1.7 2.7 3.1 4.4 4.7 5.6-2.9-.4-6.5-.4-9.4 0z"/>`,
  },
  nintendo: {
    title: "Nintendo",
    bg: "#e60012",
    fg: "#ffffff",
    body: `<rect x="3.2" y="7.2" width="17.6" height="9.6" rx="4.8" fill="none" stroke="#fff" stroke-width="1.7"/><circle cx="8.2" cy="12" r="1.5" fill="#fff"/><path stroke="#fff" stroke-width="1.5" d="M14.2 10.2h3.2M15.8 8.6v3.2"/>`,
  },
  amazon: {
    title: "Amazon",
    bg: "#232f3e",
    fg: "#ff9900",
    body: `<path fill="#fff" d="M6.2 9.1c1.7-1.5 4.1-2.2 6.6-1.8 1.5.2 2.8.9 3.7 1.8l-1.3 1.1c-.6-.6-1.5-1.1-2.6-1.3-1.8-.3-3.6.3-4.8 1.4zm.4 5.4c2.4 1.8 6.3 2.3 9.4.8l.7 1.3c-3.6 1.8-8.2 1.2-11.1-1z"/><path fill="#ff9900" d="M16.8 15.2c.9.2 2.3.8 2.8 1.5-.9.2-2.1-.2-2.8-.7z"/>`,
  },
  goat: {
    title: "GOAT",
    bg: "#111111",
    fg: "#f3efe8",
    body: `<path fill="#f3efe8" d="M5 16.5 8.2 7h2.1l1.6 5.1L13.6 7h2.1L19 16.5h-2.2l-.7-2.3h-3.3l-.7 2.3H9.9l-.7-2.3H6zm3.1-4h1.8L9 9.4zm5.2 0h1.8l-.9-3.1z"/>`,
  },
  louisvuitton: {
    title: "Louis Vuitton",
    bg: "#3b2a1d",
    fg: "#e8d3a2",
    body: `<path fill="#e8d3a2" d="M5.2 6.4h2.3l2.4 8.1 2.4-8.1h2.2L10.8 17.6H8.9zm8.1 0H15l2.5 8.4 1.1-3.3h-2.1l-.5 1.6-1.7-6.7z"/>`,
  },
  gucci: {
    title: "Gucci",
    bg: "#1b4d3e",
    fg: "#c5a46e",
    body: `<path fill="#c5a46e" d="M8.1 6.2c-2.4 0-4.1 1.9-4.1 4.3 0 2.5 1.7 4.4 4.2 4.4 1.5 0 2.6-.6 3.3-1.6v1.4h1.8V10h-4.2v1.6h2.2c-.3 1.1-1.2 1.8-2.5 1.8-1.5 0-2.5-1.2-2.5-2.9s1-2.8 2.5-2.8c1 0 1.8.5 2.2 1.3l1.6-.8C12 7 10.3 6.2 8.1 6.2zm8.3.2c-2.4 0-4.1 1.9-4.1 4.3 0 2.5 1.7 4.4 4.2 4.4 1.5 0 2.6-.6 3.3-1.6v1.4H21V10h-4.2v1.6h2.2c-.3 1.1-1.2 1.8-2.5 1.8-1.5 0-2.5-1.2-2.5-2.9s1-2.8 2.5-2.8c1 0 1.8.5 2.2 1.3l1.6-.8c-.6-1.3-2.3-2.1-4.5-2.1z"/>`,
  },
  supreme: {
    title: "Supreme",
    bg: "#e10600",
    fg: "#ffffff",
    body: `<rect x="2.4" y="8.2" width="19.2" height="7.6" fill="#e10600"/><text x="12" y="13.8" text-anchor="middle" font-family="Impact, Arial Black, sans-serif" font-size="6.2" fill="#fff">Supreme</text>`,
  },
  lululemon: {
    title: "Lululemon",
    bg: "#c8102e",
    fg: "#ffffff",
    body: `<path fill="#fff" d="M12 4.2c.4 2.6 1.8 4.4 4.4 5.2-2.6.8-4 2.6-4.4 5.2-.4-2.6-1.8-4.4-4.4-5.2 2.6-.8 4-2.6 4.4-5.2zm0 8.2c.3 1.8 1.2 3 3 3.6-1.8.6-2.7 1.8-3 3.6-.3-1.8-1.2-3-3-3.6 1.8-.6 2.7-1.8 3-3.6z"/>`,
  },
  sephora: {
    title: "Sephora",
    bg: "#000000",
    fg: "#ffffff",
    body: `<path fill="#fff" d="M6.2 7.2h3.1c2.3 0 3.6 1.2 3.6 3.1 0 1.9-1.3 3.1-3.6 3.1H8.1v3.4H6.2zm1.9 4.6h1c1.2 0 1.8-.6 1.8-1.5s-.6-1.5-1.8-1.5h-1zm6.1-4.6H19v1.6h-2.9v1.6H18.7v1.6h-2.6v1.8H19v1.6h-4.8z"/>`,
  },
  walmart: {
    title: "Walmart",
    bg: "#0071ce",
    fg: "#ffc220",
    body: `<g fill="#ffc220"><rect x="11.1" y="3.4" width="1.8" height="6.2" rx=".9"/><rect x="11.1" y="14.4" width="1.8" height="6.2" rx=".9"/><rect x="3.4" y="11.1" width="6.2" height="1.8" rx=".9"/><rect x="14.4" y="11.1" width="6.2" height="1.8" rx=".9"/><rect x="5.2" y="5.2" width="1.8" height="5.4" rx=".9" transform="rotate(-40 6.1 7.9)"/><rect x="17" y="13.4" width="1.8" height="5.4" rx=".9" transform="rotate(-40 17.9 16.1)"/><rect x="13.4" y="5.2" width="5.4" height="1.8" rx=".9" transform="rotate(-40 16.1 6.1)"/><rect x="5.2" y="17" width="5.4" height="1.8" rx=".9" transform="rotate(-40 7.9 17.9)"/></g>`,
  },
  grok: {
    title: "Grok",
    bg: "#0c0c0e",
    fg: "#ffffff",
    body: `<path fill="#fff" d="M14.8 3.4 8.2 20.6h2.5l1.5-4.1h4.7l1.5 4.1h2.6zm-.4 10.8-1.6-4.5-1.6 4.5z"/><path fill="#fff" d="M4.2 4.1h2.3l4.1 16.5H8.3z"/>`,
  },
  chatgpt: {
    title: "ChatGPT",
    bg: "#10a37f",
    fg: "#ffffff",
    body: `<path fill="#fff" d="M12 3.4c1.7 0 3.2.8 4.1 2.1 1.6.2 3 1.3 3.6 2.9.9 1.4.9 3.2.1 4.6.5 1.6.1 3.3-1.1 4.5-1.1 1.3-2.8 1.9-4.4 1.6-1.3 1.1-3.1 1.4-4.7.8-1.7-.4-3-1.7-3.5-3.3-1.5-.7-2.5-2.2-2.6-3.9-.2-1.7.6-3.3 2-4.2.3-1.7 1.5-3.1 3.1-3.7C9.3 4 10.6 3.4 12 3.4zm0 2.1c-.8 0-1.5.3-2.1.8l3.7 2.1v2.5l-2.2 1.3-2.2-1.3V8.7L6.8 7.4C6.3 8 6 8.8 6 9.6c0 .8.3 1.5.8 2.1l3.7-2.1 2.2 1.3v2.5l-2.2 1.3-2.2-1.3v-1.1l-2.4 1.4c.3 1.3 1.3 2.3 2.6 2.7.8.3 1.6.2 2.3-.1l.1-4.3 2.2-1.3 2.2 1.3.1 4.3c.7.3 1.5.4 2.3.1 1.3-.4 2.3-1.4 2.6-2.7l-2.4-1.4v1.1l-2.2 1.3-2.2-1.3V12l2.2-1.3 3.7 2.1c.5-.6.8-1.3.8-2.1 0-.8-.3-1.6-.8-2.2l-2.4 1.3V8.7l-2.2-1.3-2.2 1.3v2.2l-3.7-2.1c.5-.5 1.2-.8 2-.8z"/>`,
  },
  antigravity: {
    title: "Google Antigravity",
    bg: "#4285f4",
    fg: "#ffffff",
    body: `<path fill="#fff" d="M12 3.2 19.4 18H16l-1.3-3.1H9.3L8 18H4.6zm0 4.3-1.8 4.4h3.6z"/><path fill="#fbbc05" d="M7.2 19.4h9.6v1.5H7.2z"/>`,
  },
  midjourney: {
    title: "Midjourney",
    bg: "#111111",
    fg: "#f7f4ef",
    body: `<path fill="#f7f4ef" d="M4.4 16.8c2.4-5.6 5-8.8 7.6-8.8 2.6 0 5.2 3.2 7.6 8.8h-2.3c-1.8-4-3.6-6.2-5.3-6.2s-3.5 2.2-5.3 6.2z"/><circle cx="12" cy="7.2" r="1.5" fill="#f7f4ef"/>`,
  },
  canva: {
    title: "Canva",
    bg: "#00c4cc",
    fg: "#ffffff",
    body: `<circle cx="12" cy="12" r="8.4" fill="none" stroke="#fff" stroke-width="1.8"/><path fill="#fff" d="M14.8 8.6c-.7-.6-1.6-.9-2.6-.9-2.4 0-4.1 1.8-4.1 4.3s1.7 4.3 4.1 4.3c1 0 1.9-.3 2.6-.9l-1-1.4c-.4.4-1 .6-1.6.6-1.3 0-2.2-1-2.2-2.6s.9-2.6 2.2-2.6c.6 0 1.2.2 1.6.6z"/>`,
  },
};

const cache = new Map<string, BrandLogo>();
const textures = new Map<string, THREE.CanvasTexture>();

function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function simpleSvg(icon: SimpleIcon, bg: string, fg: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" role="img" aria-label="${escapeXml(icon.title)}"><rect width="24" height="24" rx="5" fill="${bg}"/><path fill="${fg}" d="${icon.path}"/></svg>`;
}

function customSvg(entry: { title: string; bg: string; fg: string; body: string }): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" role="img" aria-label="${escapeXml(entry.title)}"><rect width="24" height="24" rx="5" fill="${entry.bg}"/>${entry.body}</svg>`;
}

function fallbackLogo(id: string, name = id): BrandLogo {
  const safeName = name.trim() || id;
  const rawLetter = (safeName[0] || "S").toUpperCase();
  const letter = /^[A-Z0-9]$/.test(rawLetter) ? rawLetter : "S";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" role="img" aria-label="${escapeXml(safeName)}"><rect width="24" height="24" rx="5" fill="#122033"/><text x="12" y="16" text-anchor="middle" font-family="Avenir Next, Segoe UI, sans-serif" font-size="11" font-weight="700" fill="#fff">${letter}</text></svg>`;
  return { title: safeName, bg: "#122033", fg: "#ffffff", svg };
}

export function brandLogo(id: string, name?: string): BrandLogo {
  const cached = cache.get(id);
  if (cached) return cached;
  const simple = SIMPLE[id];
  if (simple) {
    const hex = simple.hex.toLowerCase();
    const light = hex === "ffffff" || hex === "fff" || hex === "fffc00" || hex === "ffd21e";
    const bg = light ? "#111111" : `#${simple.hex}`;
    const fg = "#ffffff";
    const logo = { title: simple.title, bg, fg, svg: simpleSvg(simple, bg, light && hex !== "ffffff" && hex !== "fff" ? `#${simple.hex}` : fg) };
    cache.set(id, logo);
    return logo;
  }
  const custom = CUSTOM[id];
  if (custom) {
    const logo = { title: custom.title, bg: custom.bg, fg: custom.fg, svg: customSvg(custom) };
    cache.set(id, logo);
    return logo;
  }
  const logo = fallbackLogo(id, name);
  cache.set(id, logo);
  return logo;
}

function rasterize(svg: string, size: number): Promise<HTMLCanvasElement> {
  return new Promise((resolve, reject) => {
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      reject(new Error("Canvas unavailable"));
      return;
    }
    const image = new Image();
    image.onload = () => {
      ctx.clearRect(0, 0, size, size);
      ctx.drawImage(image, 0, 0, size, size);
      resolve(canvas);
    };
    image.onerror = () => reject(new Error("Logo raster failed"));
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  });
}

export async function preloadBrandLogos(ids: string[]): Promise<void> {
  const unique = [...new Set(["saint", ...ids])];
  await Promise.all(
    unique.map(async (id) => {
      if (textures.has(id)) return;
      const logo = brandLogo(id);
      try {
        const canvas = await rasterize(logo.svg, 384);
        const texture = new THREE.CanvasTexture(canvas);
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = 8;
        texture.needsUpdate = true;
        textures.set(id, texture);
      } catch {
        const canvas = document.createElement("canvas");
        canvas.width = 256;
        canvas.height = 256;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.fillStyle = logo.bg;
          ctx.fillRect(0, 0, 256, 256);
          ctx.fillStyle = logo.fg;
          ctx.font = "700 120px sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(logo.title.slice(0, 1), 128, 136);
        }
        const texture = new THREE.CanvasTexture(canvas);
        texture.colorSpace = THREE.SRGBColorSpace;
        textures.set(id, texture);
      }
    }),
  );
}

export function logoTexture(id: string, name?: string): THREE.CanvasTexture {
  const existing = textures.get(id);
  if (existing) return existing;
  const logo = brandLogo(id, name);
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = logo.bg;
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = logo.fg;
    ctx.font = "700 120px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText((name || logo.title).slice(0, 1), 128, 136);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  textures.set(id, texture);
  return texture;
}

export function logoMarkup(id: string, name?: string): string {
  return brandLogo(id, name).svg;
}

export function mountLogo(target: HTMLElement, id: string, name?: string): void {
  const image = document.createElement("img");
  image.alt = "";
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(logoMarkup(id, name))}`;
  target.replaceChildren(image);
}