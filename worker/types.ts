import type { Tier } from "../src/tiers.js";

export type Env = {
  DB: D1Database;
  DISCORD_PUBLIC_KEY: string;
  DISCORD_TOKEN: string;
  DISCORD_CLIENT_ID: string;
  DISCORD_GUILD_ID?: string;
  SPOTIFY_CLIENT_ID: string;
  SPOTIFY_CLIENT_SECRET: string;
};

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

export type DiscordInteraction = {
  id: string;
  type: number;
  token: string;
  guild_id?: string;
  data?: {
    name: string;
    options?: DiscordOption[];
  };
};

export type DiscordOption = {
  name: string;
  type: number;
  value?: string;
  options?: DiscordOption[];
};

export type DiscordEmbed = {
  title?: string;
  description?: string;
  color?: number;
  fields?: Array<{
    name: string;
    value: string;
    inline?: boolean;
  }>;
  image?: {
    url: string;
  };
};
