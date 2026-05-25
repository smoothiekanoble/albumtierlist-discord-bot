import type { Tier } from "./tiers.js";

export type Album = {
  spotifyId: string;
  name: string;
  artists: string;
  coverUrl: string;
  spotifyUrl: string;
};

export type RankedAlbum = Album & {
  guildId: string;
  tier: Tier;
  createdAt: string;
  updatedAt: string;
};
