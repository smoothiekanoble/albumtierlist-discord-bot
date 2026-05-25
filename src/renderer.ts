import sharp from "sharp";
import { TIERS, type Tier } from "./tiers.js";
import type { RankedAlbum } from "./types.js";

const LABEL_WIDTH = 100;
const TILE_SIZE = 92;
const TILE_GAP = 6;
const ROW_PADDING = 8;
const CONTENT_WIDTH = 920;
const MIN_ROW_HEIGHT = TILE_SIZE + ROW_PADDING * 2;
const BACKGROUND = "#111111";
const ROW_BACKGROUND = "#1f1f1f";

const TIER_COLORS: Record<Tier, string> = {
  S: "#ff7f7f",
  A: "#ffbf7f",
  B: "#ffdf7f",
  C: "#ffff7f",
  D: "#bfff7f",
  F: "#7fffff"
};

type TierLayout = {
  tier: Tier;
  albums: RankedAlbum[];
  rows: number;
  height: number;
  y: number;
};

export async function renderTierList(albums: RankedAlbum[]): Promise<Buffer> {
  const maxTilesPerLine = Math.max(1, Math.floor((CONTENT_WIDTH - ROW_PADDING * 2 + TILE_GAP) / (TILE_SIZE + TILE_GAP)));
  let y = 0;
  const layouts: TierLayout[] = TIERS.map((tier) => {
    const tierAlbums = albums.filter((album) => album.tier === tier);
    const rows = Math.max(1, Math.ceil(tierAlbums.length / maxTilesPerLine));
    const height = Math.max(MIN_ROW_HEIGHT, rows * TILE_SIZE + (rows - 1) * TILE_GAP + ROW_PADDING * 2);
    const layout = { tier, albums: tierAlbums, rows, height, y };
    y += height + 2;
    return layout;
  });

  const width = LABEL_WIDTH + CONTENT_WIDTH;
  const height = Math.max(y - 2, MIN_ROW_HEIGHT * TIERS.length);
  const composites: sharp.OverlayOptions[] = [];

  for (const layout of layouts) {
    composites.push({
      input: Buffer.from(rowLabelSvg(layout.tier, layout.height)),
      left: 0,
      top: layout.y
    });
    composites.push({
      input: Buffer.from(rowBackgroundSvg(CONTENT_WIDTH, layout.height)),
      left: LABEL_WIDTH,
      top: layout.y
    });

    const coverBuffers = await Promise.all(layout.albums.map((album) => fetchCover(album.coverUrl)));
    for (const [index, cover] of coverBuffers.entries()) {
      const col = index % maxTilesPerLine;
      const row = Math.floor(index / maxTilesPerLine);
      composites.push({
        input: cover,
        left: LABEL_WIDTH + ROW_PADDING + col * (TILE_SIZE + TILE_GAP),
        top: layout.y + ROW_PADDING + row * (TILE_SIZE + TILE_GAP)
      });
    }
  }

  return sharp({
    create: {
      width,
      height,
      channels: 4,
      background: BACKGROUND
    }
  })
    .composite(composites)
    .png()
    .toBuffer();
}

async function fetchCover(url: string): Promise<Buffer> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch cover image (${response.status})`);
  }
  const input = Buffer.from(await response.arrayBuffer());
  return sharp(input)
    .resize(TILE_SIZE, TILE_SIZE, { fit: "cover" })
    .png()
    .toBuffer();
}

function rowLabelSvg(tier: Tier, height: number): string {
  return `
    <svg width="${LABEL_WIDTH}" height="${height}" xmlns="http://www.w3.org/2000/svg">
      <rect width="100%" height="100%" fill="${TIER_COLORS[tier]}"/>
      <text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle"
        font-family="Arial, Helvetica, sans-serif" font-size="46" font-weight="700" fill="#111">${tier}</text>
    </svg>
  `;
}

function rowBackgroundSvg(width: number, height: number): string {
  return `
    <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
      <rect width="100%" height="100%" fill="${ROW_BACKGROUND}"/>
    </svg>
  `;
}
