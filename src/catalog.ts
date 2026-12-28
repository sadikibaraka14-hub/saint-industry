export type DistrictId = "ai";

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
  site("tesla", "Tesla", "https://www.tesla.com", "ai", "An electric design campus with a sharp spine.", 5),
  site("spacex", "SpaceX", "https://www.spacex.com", "ai", "A launch tower rising through the cloud line.", 5),
  site("google", "Google", "https://www.google.com", "ai", "A search campus with bright primary light.", 1),
];

export const SEARCH_TARGETS = [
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
