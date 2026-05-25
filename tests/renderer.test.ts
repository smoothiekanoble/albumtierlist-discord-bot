import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { renderTierList } from "../src/renderer.js";
import type { RankedAlbum } from "../src/types.js";

describe("renderTierList", () => {
  it("renders an empty tier list PNG", async () => {
    const output = await renderTierList([]);
    const metadata = await sharp(output).metadata();

    expect(metadata.format).toBe("png");
    expect(metadata.width).toBeGreaterThan(0);
    expect(metadata.height).toBeGreaterThan(0);
  });

  it("renders a tier list with album covers", async () => {
    const cover = await sharp({
      create: {
        width: 64,
        height: 64,
        channels: 4,
        background: "#ff0000"
      }
    })
      .png()
      .toBuffer();
    const dataUrl = `data:image/png;base64,${cover.toString("base64")}`;
    const albums: RankedAlbum[] = Array.from({ length: 18 }, (_, index) => ({
      guildId: "guild-1",
      spotifyId: `album-${index}`,
      name: `Album ${index}`,
      artists: "Artist",
      coverUrl: dataUrl,
      spotifyUrl: `https://open.spotify.com/album/album-${index}`,
      tier: "S",
      createdAt: new Date(index).toISOString(),
      updatedAt: new Date(index).toISOString()
    }));

    const output = await renderTierList(albums);
    const metadata = await sharp(output).metadata();

    expect(metadata.format).toBe("png");
    expect(metadata.height).toBeGreaterThan(600);
  });
});
