export type OriginalEpisode = {
  id: string;
  number: string;
  title: string;
  summary: string;
  duration: string;
  tiktokUrl?: string;
  instagramUrl?: string;
};

export const SOCIAL_CHANNELS = {
  tiktok: process.env.NEXT_PUBLIC_TIKTOK_URL || "",
  instagram: process.env.NEXT_PUBLIC_INSTAGRAM_URL || "",
};

/**
 * Adicione aqui os episódios publicados da série animada Propoz Originals
 * conforme forem indo ao ar no TikTok e Instagram.
 */
export const ORIGINAL_EPISODES: OriginalEpisode[] = [];
