import { InteractionType, jsonResponse, messageResponse, registerCommands, verifyDiscordRequest } from "./discord.js";
import { listAlbums, removeAlbum, resetGuild, upsertAlbum } from "./d1.js";
import { resolveAlbum } from "./spotify.js";
import type { DiscordInteraction, DiscordOption, Env } from "./types.js";
import { buildImageEmbed, buildTextEmbed, renderTierListHtml, renderTierListSvg } from "./views.js";
import { normalizeTier } from "../src/tiers.js";

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (request.method === "GET" && url.pathname === "/") {
      return new Response("Spotify tier list bot is running.");
    }

    if (request.method === "GET" && url.pathname === "/admin/register") {
      return registerCommands(env);
    }

    const tierListMatch = /^\/tierlist\/([^/.]+)(?:\.(svg))?$/.exec(url.pathname);
    if (request.method === "GET" && tierListMatch) {
      const guildId = decodeURIComponent(tierListMatch[1]);
      const albums = await listAlbums(env, guildId);
      const baseUrl = `${url.protocol}//${url.host}`;
      if (tierListMatch[2] === "svg") {
        return new Response(renderTierListSvg(albums), {
          headers: {
            "Content-Type": "image/svg+xml; charset=utf-8",
            "Cache-Control": "no-store"
          }
        });
      }
      return new Response(renderTierListHtml(guildId, albums, baseUrl), {
        headers: { "Content-Type": "text/html; charset=utf-8" }
      });
    }

    if (request.method !== "POST" || url.pathname !== "/interactions") {
      return new Response("Not found", { status: 404 });
    }

    const rawBody = await request.text();
    if (!(await verifyDiscordRequest(request, env, rawBody))) {
      return new Response("Bad request signature", { status: 401 });
    }

    const interaction = JSON.parse(rawBody) as DiscordInteraction;
    if (interaction.type === InteractionType.Ping) {
      return jsonResponse({ type: 1 });
    }

    if (interaction.type !== InteractionType.ApplicationCommand) {
      return messageResponse("Unsupported interaction.");
    }

    try {
      return await handleCommand(request, env, interaction);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Something went wrong.";
      return messageResponse(`Sorry, I couldn't do that: ${message}`);
    }
  }
};

async function handleCommand(request: Request, env: Env, interaction: DiscordInteraction): Promise<Response> {
  if (!interaction.guild_id) {
    return messageResponse("Tier lists only work inside a Discord server.");
  }

  const command = interaction.data?.name;
  if (command === "rank") {
    return handleRank(request, env, interaction);
  }

  if (command === "tierlist") {
    return handleTierList(request, env, interaction);
  }

  return messageResponse("Unknown command.");
}

async function handleRank(request: Request, env: Env, interaction: DiscordInteraction): Promise<Response> {
  const guildId = requireGuildId(interaction);
  const albumInput = optionString(interaction.data?.options, "album");
  const tierInput = optionString(interaction.data?.options, "tier");
  const tier = normalizeTier(tierInput);

  if (!tier) {
    return messageResponse("Invalid tier. Use one of: S, A, B, C, D, F.");
  }

  const album = await resolveAlbum(env, albumInput);
  await upsertAlbum(env, guildId, album, tier);
  const albums = await listAlbums(env, guildId);
  const embed = buildImageEmbed(baseUrl(request), guildId, albums);

  return messageResponse(`Ranked **${album.name}** by **${album.artists}** in **${tier}**.`, [embed]);
}

async function handleTierList(request: Request, env: Env, interaction: DiscordInteraction): Promise<Response> {
  const guildId = requireGuildId(interaction);
  const subcommand = interaction.data?.options?.[0];

  if (!subcommand) {
    return messageResponse("Choose a tierlist subcommand.");
  }

  if (subcommand.name === "show") {
    const albums = await listAlbums(env, guildId);
    return messageResponse("Current tier list:", [buildImageEmbed(baseUrl(request), guildId, albums)]);
  }

  if (subcommand.name === "text") {
    const albums = await listAlbums(env, guildId);
    return messageResponse("Current tier list:", [buildTextEmbed(albums)]);
  }

  if (subcommand.name === "remove") {
    const query = optionString(subcommand.options, "album");
    const removed = await removeAlbum(env, guildId, query);
    if (!removed) {
      return messageResponse(`I couldn't find a ranked album matching "${query}".`);
    }
    const albums = await listAlbums(env, guildId);
    return messageResponse(`Removed **${removed.name}**.`, [buildImageEmbed(baseUrl(request), guildId, albums)]);
  }

  if (subcommand.name === "reset") {
    await resetGuild(env, guildId);
    return messageResponse("Reset the tier list.", [buildImageEmbed(baseUrl(request), guildId, [])]);
  }

  return messageResponse("Unknown tierlist subcommand.");
}

function requireGuildId(interaction: DiscordInteraction): string {
  if (!interaction.guild_id) {
    throw new Error("This command only works inside a server.");
  }
  return interaction.guild_id;
}

function optionString(options: DiscordOption[] | undefined, name: string): string {
  const value = options?.find((option) => option.name === name)?.value;
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error(`Missing ${name}.`);
  }
  return value;
}

function baseUrl(request: Request): string {
  const url = new URL(request.url);
  return `${url.protocol}//${url.host}`;
}
