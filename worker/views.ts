import { TIERS, type Tier } from "../src/tiers.js";
import type { DiscordEmbed, RankedAlbum } from "./types.js";

const TIER_COLORS: Record<Tier, string> = {
  S: "#ff7f7f",
  A: "#ffbf7f",
  B: "#ffdf7f",
  C: "#ffff7f",
  D: "#bfff7f",
  F: "#7fffff"
};

const FIELD_LIMIT = 1024;
const LABEL_WIDTH = 96;
const TILE_SIZE = 88;
const TILE_GAP = 6;
const ROW_PADDING = 8;
const CONTENT_WIDTH = 920;
const MIN_ROW_HEIGHT = TILE_SIZE + ROW_PADDING * 2;

export function buildTextEmbed(albums: RankedAlbum[]): DiscordEmbed {
  return {
    title: "Spotify Album Tier List",
    description: `${albums.length} ranked album${albums.length === 1 ? "" : "s"}.`,
    color: 0xff7f7f,
    fields: TIERS.map((tier) => ({
      name: tier,
      value: formatTierValue(albums.filter((album) => album.tier === tier)),
      inline: false
    }))
  };
}

export function buildImageEmbed(baseUrl: string, guildId: string, albums: RankedAlbum[]): DiscordEmbed {
  return {
    title: "Spotify Album Tier List",
    description: `${albums.length} ranked album${albums.length === 1 ? "" : "s"}. [Open full tier list](${baseUrl}/tierlist/${guildId})`,
    color: 0xff7f7f,
    image: {
      url: `${baseUrl}/tierlist/${guildId}.svg?updated=${Date.now()}`
    }
  };
}

export function renderTierListHtml(guildId: string, albums: RankedAlbum[], baseUrl: string): string {
  const title = "Spotify Album Tier List";
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${title}</title>
    <style>
      body { margin: 0; background: #111; color: #f5f5f5; font-family: Arial, Helvetica, sans-serif; }
      main { max-width: 1100px; margin: 0 auto; padding: 24px; }
      h1 { margin: 0 0 16px; font-size: 28px; }
      img { width: 100%; height: auto; display: block; background: #111; }
    </style>
  </head>
  <body>
    <main>
      <h1>${escapeHtml(title)}</h1>
      <img alt="${escapeHtml(title)}" src="${baseUrl}/tierlist/${encodeURIComponent(guildId)}.svg">
    </main>
  </body>
</html>`;
}

export function renderTierListSvg(albums: RankedAlbum[]): string {
  const maxTilesPerLine = Math.max(1, Math.floor((CONTENT_WIDTH - ROW_PADDING * 2 + TILE_GAP) / (TILE_SIZE + TILE_GAP)));
  let y = 0;
  const rows = TIERS.map((tier) => {
    const tierAlbums = albums.filter((album) => album.tier === tier);
    const lineCount = Math.max(1, Math.ceil(tierAlbums.length / maxTilesPerLine));
    const height = Math.max(MIN_ROW_HEIGHT, lineCount * TILE_SIZE + (lineCount - 1) * TILE_GAP + ROW_PADDING * 2);
    const row = { tier, albums: tierAlbums, height, y };
    y += height + 2;
    return row;
  });

  const width = LABEL_WIDTH + CONTENT_WIDTH;
  const height = Math.max(y - 2, MIN_ROW_HEIGHT * TIERS.length);
  const body = rows
    .map((row) => {
      const covers = row.albums
        .map((album, index) => {
          const col = index % maxTilesPerLine;
          const line = Math.floor(index / maxTilesPerLine);
          const x = LABEL_WIDTH + ROW_PADDING + col * (TILE_SIZE + TILE_GAP);
          const coverY = row.y + ROW_PADDING + line * (TILE_SIZE + TILE_GAP);
          return `<a href="${escapeAttr(album.spotifyUrl)}"><image href="${escapeAttr(album.coverUrl)}" x="${x}" y="${coverY}" width="${TILE_SIZE}" height="${TILE_SIZE}" preserveAspectRatio="xMidYMid slice"><title>${escapeHtml(album.name)} - ${escapeHtml(album.artists)}</title></image></a>`;
        })
        .join("");

      return `
        <rect x="0" y="${row.y}" width="${LABEL_WIDTH}" height="${row.height}" fill="${TIER_COLORS[row.tier]}"/>
        <text x="${LABEL_WIDTH / 2}" y="${row.y + row.height / 2}" dominant-baseline="middle" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="46" font-weight="700" fill="#111">${row.tier}</text>
        <rect x="${LABEL_WIDTH}" y="${row.y}" width="${CONTENT_WIDTH}" height="${row.height}" fill="#1f1f1f"/>
        ${covers}
      `;
    })
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <rect width="100%" height="100%" fill="#111"/>
    ${body}
  </svg>`;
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
    while (lines.length > 0 && `${lines.join("\n")}\n…and ${hiddenCount} more`.length > FIELD_LIMIT) {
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

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => {
    const replacements: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    };
    return replacements[char];
  });
}

function escapeAttr(value: string): string {
  return escapeHtml(value);
}
