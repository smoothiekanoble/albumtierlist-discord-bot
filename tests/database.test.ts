import { mkdtempSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { describe, expect, it } from "vitest";
import { TierListDatabase } from "../src/database.js";
import type { Album } from "../src/types.js";

describe("TierListDatabase", () => {
  it("moves an already-ranked album instead of duplicating it", () => {
    const dir = mkdtempSync(join(tmpdir(), "tierlistdiscord-"));
    const db = new TierListDatabase(join(dir, "tierlists.sqlite"));
    const album: Album = {
      spotifyId: "album-1",
      name: "Test Album",
      artists: "Test Artist",
      coverUrl: "https://example.com/cover.png",
      spotifyUrl: "https://open.spotify.com/album/album-1"
    };

    db.upsertAlbum("guild-1", album, "S");
    db.upsertAlbum("guild-1", album, "B");

    const albums = db.listAlbums("guild-1");
    expect(albums).toHaveLength(1);
    expect(albums[0].tier).toBe("B");
    db.close();
  });
});
