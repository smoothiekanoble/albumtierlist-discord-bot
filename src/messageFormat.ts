import { EmbedBuilder } from "discord.js";
import { TIERS, type Tier } from "./tiers.js";
import type { RankedAlbum } from "./types.js";

const FIELD_LIMIT = 1024;

export function buildTierListEmbed(albums: RankedAlbum[]): EmbedBuilder {
  const embed = new EmbedBuilder()
    .setTitle("Spotify Album Tier List")
    .setColor(0xff7f7f)
    .setDescription(`${albums.length} ranked album${albums.length === 1 ? "" : "s"}.`);

  for (const tier of TIERS) {
    const tierAlbums = albums.filter((album) => album.tier === tier);
    embed.addFields({
      name: tier,
      value: formatTierValue(tierAlbums),
      inline: false
    });
  }

  return embed;
}

function formatTierValue(albums: RankedAlbum[]): string {
  if (albums.length === 0) {
    return "_Empty_";
  }

  const lines: string[] = [];
  let hiddenCount = 0;

  for (const album of albums) {
    const line = `• [${escapeMarkdown(album.name)}](${album.spotifyUrl}) - ${escapeMarkdown(album.artists)}`;
    const next = [...lines, line].join("\n");
    if (next.length > FIELD_LIMIT) {
      hiddenCount += 1;
      continue;
    }
    lines.push(line);
  }

  if (hiddenCount > 0) {
    const suffix = `\n…and ${hiddenCount} more`;
    while (lines.length > 0 && `${lines.join("\n")}${suffix}`.length > FIELD_LIMIT) {
      lines.pop();
      hiddenCount += 1;
    }
    lines.push(`…and ${hiddenCount} more`);
  }

  return lines.join("\n");
}

function escapeMarkdown(value: string): string {
  return value.replace(/([\\`*_{}[\]()#+\-.!|>])/g, "\\$1");
}
