import { DISTRICTS, SITES, type DistrictId, type Site } from "./catalog";
import type { ThemeId } from "./theme";

export type SaintAiActions = {
  flyToSite: (site: Site) => void;
  flyToDistrict: (id: DistrictId | "all") => void;
  setTheme: (theme: ThemeId) => void;
};

export type SaintAiReply = {
  text: string;
  askGrok: boolean;
};

function normalize(text: string): string {
  return text.trim().toLowerCase();
}

function findSite(query: string): Site | undefined {
  const q = normalize(query);
  return SITES.find((site) => q.includes(site.name.toLowerCase()) || q.includes(site.id) || q.includes(site.domain));
}

function findDistrict(query: string): DistrictId | "all" | null {
  const q = normalize(query);
  if (/\b(all worlds|whole city|entire city|show all)\b/.test(q)) return "all";
  if (/\b(social|platform)/.test(q)) return "platforms";
  if (/\bgaming\b/.test(q)) return "gaming";
  if (/\b(shop|brand)/.test(q)) return "shopping";
  if (/\b(ai|tech tool)/.test(q)) return "ai";
  return null;
}

function recommend(query: string): string | null {
  const q = normalize(query);
  if (/\b(video|watch|stream)\b/.test(q)) return "For video, start with YouTube, Netflix, or Twitch in Social Media Platforms.";
  if (/\b(game|play|console)\b/.test(q)) return "Gaming is gathered around PlayStation, Xbox, Steam, and Nintendo.";
  if (/\b(shop|buy|fashion|sneaker)\b/.test(q)) return "Shopping & Brands includes Nike, Apple, Amazon, StockX, and the fashion houses.";
  if (/\b(ai|model|code|design tool)\b/.test(q)) return "AI & Tech Tools includes Grok, ChatGPT, Claude, Cursor, Figma, and Google.";
  if (/\brecommend\b/.test(q)) return "Tell me a goal — watch, play, shop, or build — and I will point you to a district.";
  return null;
}

export function answerSaintAi(raw: string, actions: SaintAiActions): SaintAiReply {
  const query = raw.trim();
  const q = normalize(query);
  if (!q) return { text: "Ask about Saint Industry, a brand, or a city action.", askGrok: false };

  if (/\b(night mode|switch to night|go dark)\b/.test(q)) {
    actions.setTheme("night");
    return { text: "Night mode is on. The towers keep their warm window light.", askGrok: false };
  }
  if (/\b(day mode|switch to day|go bright)\b/.test(q)) {
    actions.setTheme("day");
    return { text: "Day mode is on. The city is back in sunlit glass and cloud light.", askGrok: false };
  }

  const district = findDistrict(q);
  if (district && /\b(show|open|fly|go|visit|switch)\b/.test(q)) {
    actions.flyToDistrict(district);
    const name = district === "all" ? "the whole city" : DISTRICTS.find((item) => item.id === district)?.name;
    return { text: `Flying to ${name}.`, askGrok: false };
  }

  const site = findSite(q);
  if (site && /\b(fly|go|show|open|find|take me)\b/.test(q)) {
    actions.flyToSite(site);
    return { text: `Flying to ${site.name}. Tap Visit Website on the card to open ${site.domain}.`, askGrok: false };
  }
  if (site) {
    actions.flyToSite(site);
    return { text: `${site.name} is in ${DISTRICTS.find((item) => item.id === site.district)?.name}. ${site.tagline}`, askGrok: false };
  }

  if (/\b(what is saint industry|about saint|who are you|what is this)\b/.test(q)) {
    return {
      text: "Saint Industry is an independent visual directory of four worlds in one floating city: Social Media Platforms, Gaming, Shopping & Brands, and AI & Tech Tools. It is not affiliated with the listed companies.",
      askGrok: false,
    };
  }

  const suggestion = recommend(q);
  if (suggestion) return { text: suggestion, askGrok: true };

  return {
    text: "I can fly the city, switch day or night, and recommend a district. For a general question, Ask Grok opens the same prompt on grok.com.",
    askGrok: true,
  };
}

export function grokAskUrl(query: string): string {
  return `https://grok.com/?q=${encodeURIComponent(query.trim())}`;
}