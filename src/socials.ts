export const SAINT_SOCIAL_LINKS = {
  x: "https://x.com/saint2xindustry",
  instagramSaint: "https://www.instagram.com/iim.saint",
  instagramDreams: "https://www.instagram.com/dreams.2x",
  tiktokSaint: "https://www.tiktok.com/@iim.saint",
  tiktokFeed: "https://www.tiktok.com/@saints2x_feed",
  youtubeSaint: "https://www.youtube.com/@iimsaint",
  youtubeDoctor: "https://www.youtube.com/@Dr.saintx",
  snapchat: "https://snapchat.com/t/FDXJ4ICg",
} as const;

export type SaintSocialId = "x" | "instagram" | "tiktok" | "youtube" | "snapchat";

export type SaintSocialLink = {
  handle: string;
  href: string;
};

export type SaintSocialGroup = {
  id: SaintSocialId;
  platform: string;
  links: SaintSocialLink[];
};

export const SAINT_SOCIAL_GROUPS: SaintSocialGroup[] = [
  {
    id: "x",
    platform: "X",
    links: [{ handle: "@saint2xindustry", href: SAINT_SOCIAL_LINKS.x }],
  },
  {
    id: "instagram",
    platform: "Instagram",
    links: [
      { handle: "@iim.saint", href: SAINT_SOCIAL_LINKS.instagramSaint },
      { handle: "@dreams.2x", href: SAINT_SOCIAL_LINKS.instagramDreams },
    ],
  },
  {
    id: "tiktok",
    platform: "TikTok",
    links: [
      { handle: "@iim.saint", href: SAINT_SOCIAL_LINKS.tiktokSaint },
      { handle: "@saints2x_feed", href: SAINT_SOCIAL_LINKS.tiktokFeed },
    ],
  },
  {
    id: "youtube",
    platform: "YouTube",
    links: [
      { handle: "@iimsaint", href: SAINT_SOCIAL_LINKS.youtubeSaint },
      { handle: "@Dr.saintx", href: SAINT_SOCIAL_LINKS.youtubeDoctor },
    ],
  },
  {
    id: "snapchat",
    platform: "Snapchat",
    links: [{ handle: "Snapchat", href: SAINT_SOCIAL_LINKS.snapchat }],
  },
];
