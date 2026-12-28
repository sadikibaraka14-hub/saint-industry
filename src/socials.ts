export const SAINT_SOCIAL_LINKS = {
  x: "https://x.com",
  instagram: "https://instagram.com",
  tiktok: "https://tiktok.com",
  youtube: "https://youtube.com",
} as const;

export type SaintSocialId = keyof typeof SAINT_SOCIAL_LINKS;

export const SAINT_SOCIAL_ITEMS: Array<{ id: SaintSocialId; label: string; href: string }> = [
  { id: "x", label: "X", href: SAINT_SOCIAL_LINKS.x },
  { id: "instagram", label: "Instagram", href: SAINT_SOCIAL_LINKS.instagram },
  { id: "tiktok", label: "TikTok", href: SAINT_SOCIAL_LINKS.tiktok },
  { id: "youtube", label: "YouTube", href: SAINT_SOCIAL_LINKS.youtube },
];
