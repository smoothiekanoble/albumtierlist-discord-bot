import Database from "better-sqlite3";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import type { Tier } from "./tiers.js";
import type { Album, RankedAlbum } from "./types.js";

const DEFAULT_DB_PATH = process.env.TIERLIST_DB_PATH ?? join(process.cwd(), "data", "tierlists.sqlite");

export class TierListDatabase {
  private readonly db: Database.Database;

  constructor(dbPath = DEFAULT_DB_PATH) {
    mkdirSync(dirname(dbPath), { recursive: true });
    this.db = new Database(dbPath);
    this.db.pragma("journal_mode = WAL");
    this.migrate();
  }

  close(): void {
    this.db.close();
  }

  upsertAlbum(guildId: string, album: Album, tier: Tier): void {
    this.db
      .prepare(
        `
        INSERT INTO ranked_albums (
          guild_id, spotify_id, name, artists, cover_url, spotify_url, tier, created_at, updated_at
        )
        VALUES (@guildId, @spotifyId, @name, @artists, @coverUrl, @spotifyUrl, @tier, datetime('now'), datetime('now'))
        ON CONFLICT(guild_id, spotify_id) DO UPDATE SET
          name = excluded.name,
          artists = excluded.artists,
          cover_url = excluded.cover_url,
          spotify_url = excluded.spotify_url,
          tier = excluded.tier,
          updated_at = datetime('now')
      `
      )
      .run({ guildId, ...album, tier });
  }

  listAlbums(guildId: string): RankedAlbum[] {
    const rows = this.db
      .prepare(
        `
        SELECT
          guild_id AS guildId,
          spotify_id AS spotifyId,
          name,
          artists,
          cover_url AS coverUrl,
          spotify_url AS spotifyUrl,
          tier,
          created_at AS createdAt,
          updated_at AS updatedAt
        FROM ranked_albums
        WHERE guild_id = ?
        ORDER BY created_at ASC
      `
      )
      .all(guildId) as RankedAlbum[];
    return rows;
  }

  removeAlbum(guildId: string, query: string): RankedAlbum | null {
    const normalized = `%${query.trim().toLowerCase()}%`;
    const album = this.db
      .prepare(
        `
        SELECT
          guild_id AS guildId,
          spotify_id AS spotifyId,
          name,
          artists,
          cover_url AS coverUrl,
          spotify_url AS spotifyUrl,
          tier,
          created_at AS createdAt,
          updated_at AS updatedAt
        FROM ranked_albums
        WHERE guild_id = ?
          AND (lower(name) LIKE ? OR lower(artists) LIKE ? OR spotify_id = ?)
        ORDER BY updated_at DESC
        LIMIT 1
      `
      )
      .get(guildId, normalized, normalized, query.trim()) as RankedAlbum | undefined;

    if (!album) {
      return null;
    }

    this.db
      .prepare("DELETE FROM ranked_albums WHERE guild_id = ? AND spotify_id = ?")
      .run(guildId, album.spotifyId);
    return album;
  }

  resetGuild(guildId: string): void {
    this.db.prepare("DELETE FROM ranked_albums WHERE guild_id = ?").run(guildId);
  }

  private migrate(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS ranked_albums (
        guild_id TEXT NOT NULL,
        spotify_id TEXT NOT NULL,
        name TEXT NOT NULL,
        artists TEXT NOT NULL,
        cover_url TEXT NOT NULL,
        spotify_url TEXT NOT NULL,
        tier TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        PRIMARY KEY (guild_id, spotify_id)
      );
    `);
  }
}
