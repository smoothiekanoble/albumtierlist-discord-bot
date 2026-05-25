import { describe, expect, it } from "vitest";
import { buildTierListEmbed } from "../src/messageFormat.js";
import type { RankedAlbum } from "../src/types.js";

describe("buildTierListEmbed", () => {
  it("formats album titles as Spotify hyperlinks grouped by tier", () => {
    const albums: RankedAlbum[] = [
      {
        guildId: "guild-1",
        spotifyId: "album-1",
        name: "Album One",
        artists: "Artist One",
        coverUrl: "https://example.com/cover.png",
        spotifyUrl: "https://open.spotify.com/album/album-1",
        tier: "S",
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z"
      }
    ];

    const embed = buildTierListEmbed(albums).toJSON();

    expect(embed.fields?.[0]).toEqual({
      name: "S",
      value: "• [Album One](https://open.spotify.com/album/album-1) - Artist One",
      inline: false
    });
    expect(embed.fields?.[1].value).toBe("_Empty_");
  });

  it("truncates crowded tiers to fit Discord field limits", () => {
    const albums: RankedAlbum[] = Array.from({ length: 80 }, (_, index) => ({
      guildId: "guild-1",
      spotifyId: `album-${index}`,
      name: `A Very Long Album Name ${index}`,
      artists: `A Very Long Artist Name ${index}`,
      coverUrl: "https://example.com/cover.png",
      spotifyUrl: `https://open.spotify.com/album/album-${index}`,
      tier: "S",
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z"
    }));

    const embed = buildTierListEmbed(albums).toJSON();

    expect(embed.fields?.[0].value?.length).toBeLessThanOrEqual(1024);
    expect(embed.fields?.[0].value).toContain("more");
  });
});
