import { verifyKey } from "discord-interactions";
import { workerCommands } from "./commands.js";
import type { DiscordEmbed, Env } from "./types.js";

export const InteractionType = {
  Ping: 1,
  ApplicationCommand: 2
} as const;

export const InteractionResponseType = {
  Pong: 1,
  ChannelMessageWithSource: 4
} as const;

export function jsonResponse(body: unknown, init?: ResponseInit): Response {
  return new Response(JSON.stringify(body), {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...init?.headers
    }
  });
}

export function messageResponse(content: string, embeds: DiscordEmbed[] = []): Response {
  return jsonResponse({
    type: InteractionResponseType.ChannelMessageWithSource,
    data: {
      content,
      embeds
    }
  });
}

export async function verifyDiscordRequest(request: Request, env: Env, body: string): Promise<boolean> {
  const signature = request.headers.get("x-signature-ed25519");
  const timestamp = request.headers.get("x-signature-timestamp");
  if (!signature || !timestamp) {
    return false;
  }

  return verifyKey(body, signature, timestamp, env.DISCORD_PUBLIC_KEY);
}

export async function registerCommands(env: Env): Promise<Response> {
  const route = env.DISCORD_GUILD_ID
    ? `https://discord.com/api/v10/applications/${env.DISCORD_CLIENT_ID}/guilds/${env.DISCORD_GUILD_ID}/commands`
    : `https://discord.com/api/v10/applications/${env.DISCORD_CLIENT_ID}/commands`;

  const response = await fetch(route, {
    method: "PUT",
    headers: {
      Authorization: `Bot ${env.DISCORD_TOKEN}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(workerCommands)
  });

  if (!response.ok) {
    return new Response(await response.text(), { status: response.status });
  }
  return jsonResponse({
    ok: true,
    location: env.DISCORD_GUILD_ID ? `guild ${env.DISCORD_GUILD_ID}` : "global",
    commands: await response.json()
  });
}
