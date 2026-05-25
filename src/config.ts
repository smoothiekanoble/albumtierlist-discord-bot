import "dotenv/config";

export type AppConfig = {
  discordToken: string;
  discordClientId: string;
  discordGuildId?: string;
  spotifyClientId: string;
  spotifyClientSecret: string;
};

function requiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export function loadConfig(): AppConfig {
  return {
    discordToken: requiredEnv("DISCORD_TOKEN"),
    discordClientId: requiredEnv("DISCORD_CLIENT_ID"),
    discordGuildId: process.env.DISCORD_GUILD_ID,
    spotifyClientId: requiredEnv("SPOTIFY_CLIENT_ID"),
    spotifyClientSecret: requiredEnv("SPOTIFY_CLIENT_SECRET")
  };
}
