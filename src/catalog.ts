export type DistrictId = "platforms" | "gaming" | "shopping" | "ai";

export type Site = {
  id: string;
  name: string;
  url: string;
  domain: string;
  tagline: string;
  district: DistrictId;
  accent: number;
  glow: number;
  shape: number;
  custom?: boolean;
};

export type District = {
  id: DistrictId;
  name: string;
  short: string;
  accent: number;
  glow: number;
  center: { x: number; z: number };
  angle: number;
};

export const DISTRICTS: District[] = [
  { id: "platforms", name: "Social Media Platforms", short: "Social", accent: 0xd2e0f0, glow: 0xffffff, center: { x: -26, z: -22 }, angle: Math.PI * 1.25 },
  { id: "gaming", name: "Gaming", short: "Gaming", accent: 0x8aa0b4, glow: 0xd2e0f0, center: { x: 26, z: -22 }, angle: -Math.PI * 0.25 },
  { id: "shopping", name: "Shopping & Brands", short: "Shopping", accent: 0xffffff, glow: 0xd2e0f0, center: { x: -26, z: 22 }, angle: Math.PI * 0.75 },
  { id: "ai", name: "AI & Tech Tools", short: "AI & Tech", accent: 0xd2e0f0, glow: 0xe8f1fa, center: { x: 26, z: 22 }, angle: Math.PI * 0.25 },
];

function site(
  id: string,
  name: string,
  url: string,
  district: DistrictId,
  tagline: string,
  shape: number,
): Site {
  const districtInfo = DISTRICTS.find((item) => item.id === district)!;
  const host = new URL(url).hostname.replace(/^www\./, "");
  return {
    id,
    name,
    url,
    domain: host,
    tagline,
    district,
    accent: districtInfo.accent,
    glow: districtInfo.glow,
    shape,
  };
}

export const SITES: Site[] = [
  site("youtube", "YouTube", "https://www.youtube.com", "platforms", "Video, channels, and a global watchtower.", 1),
  site("tiktok", "TikTok", "https://www.tiktok.com", "platforms", "Short videos and a live creator stage.", 0),
  site("instagram", "Instagram", "https://www.instagram.com", "platforms", "Photos, stories, and a luminous gallery.", 2),
  site("x", "X", "https://x.com", "platforms", "Public conversation in a sharp media spire.", 5),
  site("snapchat", "Snapchat", "https://www.snapchat.com", "platforms", "Camera-first messages and quick stories.", 4),
  site("discord", "Discord", "https://discord.com", "platforms", "Communities gathered in a signal hall.", 7),
  site("twitch", "Twitch", "https://www.twitch.tv", "platforms", "Live streams from a broadcast arena.", 6),
  site("spotify", "Spotify", "https://www.spotify.com", "platforms", "Music, podcasts, and a pulsing pavilion.", 3),
  site("netflix", "Netflix", "https://www.netflix.com", "platforms", "Series and films from a studio tower.", 1),

  site("playstation", "PlayStation", "https://www.playstation.com", "gaming", "A flagship console hub above the clouds.", 0),
  site("xbox", "Xbox", "https://www.xbox.com", "gaming", "A green-lit arena for play and community.", 2),
  site("steam", "Steam", "https://store.steampowered.com", "gaming", "A vast storefront of PC worlds.", 5),
  site("nintendo", "Nintendo", "https://www.nintendo.com", "gaming", "Playful landmarks and shared adventures.", 3),

  site("amazon", "Amazon", "https://www.amazon.com", "shopping", "A glass market hall with warm interior light.", 2),
  site("apple", "Apple", "https://www.apple.com", "shopping", "A circular glass campus with soft light.", 4),
  site("nike", "Nike", "https://www.nike.com", "shopping", "Athletic retail in a swept pavilion.", 0),
  site("adidas", "Adidas", "https://www.adidas.com", "shopping", "Three-stripe geometry in a sport hall.", 6),
  site("zara", "Zara", "https://www.zara.com", "shopping", "A fashion house with tall glass fins.", 7),
  site("stockx", "StockX", "https://stockx.com", "shopping", "A trading floor for verified goods.", 5),
  site("goat", "GOAT", "https://www.goat.com", "shopping", "A sneaker gallery with clean display decks.", 1),
  site("louisvuitton", "Louis Vuitton", "https://www.louisvuitton.com", "shopping", "A couture house with a quiet ice crown.", 3),
  site("gucci", "Gucci", "https://www.gucci.com", "shopping", "An Italian fashion tower with deep color.", 2),
  site("supreme", "Supreme", "https://supreme.com", "shopping", "A compact streetwear block with a bold mark.", 6),
  site("lululemon", "Lululemon", "https://shop.lululemon.com", "shopping", "A bright athletic studio above the avenue.", 0),
  site("uniqlo", "Uniqlo", "https://www.uniqlo.com", "shopping", "A clean apparel hall with simple lines.", 4),
  site("sephora", "Sephora", "https://www.sephora.com", "shopping", "A beauty gallery with luminous shelves.", 7),
  site("tesla", "Tesla", "https://www.tesla.com", "shopping", "An electric design campus with a sharp spine.", 5),
  site("samsung", "Samsung", "https://www.samsung.com", "shopping", "A technology plaza of glass and light.", 1),
  site("sony", "Sony", "https://www.sony.com", "shopping", "An entertainment house with a dark glass face.", 2),
  site("walmart", "Walmart", "https://www.walmart.com", "shopping", "A broad retail hall for everyday goods.", 3),
  site("target", "Target", "https://www.target.com", "shopping", "A bright market with a circular crown.", 4),

  site("grok", "Grok", "https://grok.com", "ai", "A bright reasoning tower with a teal core.", 0),
  site("chatgpt", "ChatGPT", "https://chatgpt.com", "ai", "A conversational studio of quiet light.", 2),
  site("claude", "Claude", "https://claude.ai", "ai", "A calm crystal hall for careful work.", 5),
  site("gemini", "Google Gemini", "https://gemini.google.com", "ai", "A twin-light tower for multimodal work.", 1),
  site("antigravity", "Google Antigravity", "https://antigravity.google/", "ai", "An experimental studio for agentic building.", 6),
  site("metaai", "Meta AI", "https://www.meta.ai", "ai", "A social intelligence hall with open glass.", 4),
  site("copilot", "Microsoft Copilot", "https://copilot.microsoft.com", "ai", "A companion tower for everyday work.", 3),
  site("perplexity", "Perplexity", "https://www.perplexity.ai", "ai", "An answer engine with a precise aperture.", 7),
  site("deepseek", "DeepSeek", "https://chat.deepseek.com", "ai", "A deep research spire with cool light.", 5),
  site("nvidia", "NVIDIA", "https://www.nvidia.com", "ai", "A compute citadel for accelerated intelligence.", 2),
  site("palantir", "Palantir", "https://www.palantir.com", "ai", "A dark glass observatory for complex systems.", 6),
  site("huggingface", "Hugging Face", "https://huggingface.co", "ai", "An open model garden above the avenue.", 0),
  site("cursor", "Cursor", "https://cursor.com", "ai", "A coding studio with a precise light spine.", 7),
  site("midjourney", "Midjourney", "https://www.midjourney.com", "ai", "An image atelier with a luminous aperture.", 1),
  site("figma", "Figma", "https://www.figma.com", "ai", "A collaborative canvas in a glass frame.", 4),
  site("canva", "Canva", "https://www.canva.com", "ai", "A design loft with layered color planes.", 3),
  site("notion", "Notion", "https://www.notion.so", "ai", "A modular workspace of stacked rooms.", 2),
  site("blender", "Blender", "https://www.blender.org", "ai", "An open 3D studio with a sculpted crown.", 6),
  site("spacex", "SpaceX", "https://www.spacex.com", "ai", "A launch tower rising through the cloud line.", 5),
  site("google", "Google", "https://www.google.com", "ai", "A search campus with bright primary light.", 1),
];

export const SEARCH_TARGETS = [
  { id: "youtube", name: "YouTube", href: (q: string) => `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}` },
  { id: "amazon", name: "Amazon", href: (q: string) => `https://www.amazon.com/s?k=${encodeURIComponent(q)}` },
  { id: "google", name: "Google", href: (q: string) => `https://www.google.com/search?q=${encodeURIComponent(q)}` },
  { id: "grok", name: "Grok", href: (q: string) => `https://grok.com/?q=${encodeURIComponent(q)}` },
] as const;

export function districtById(id: DistrictId): District {
  return DISTRICTS.find((district) => district.id === id) ?? DISTRICTS[0];
}

export function domainFromUrl(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export function sitesInDistrict(district: DistrictId): Site[] {
  return SITES.filter((site) => site.district === district);
}