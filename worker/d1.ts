import type { Album, Env, RankedAlbum } from "./types.js";
import type { Tier } from "../src/tiers.js";

export async function upsertAlbum(env: Env, guildId: string, album: Album, tier: Tier): Promise<void> {
  await env.DB.prepare(
    `
      INSERT INTO ranked_albums (
        guild_id, spotify_id, name, artists, cover_url, spotify_url, tier, created_at, updated_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
      ON CONFLICT(guild_id, spotify_id) DO UPDATE SET
        name = excluded.name,
        artists = excluded.artists,
        cover_url = excluded.cover_url,
        spotify_url = excluded.spotify_url,
        tier = excluded.tier,
        updated_at = CURRENT_TIMESTAMP
    `
  )
    .bind(guildId, album.spotifyId, album.name, album.artists, album.coverUrl, album.spotifyUrl, tier)
    .run();
}

export async function listAlbums(env: Env, guildId: string): Promise<RankedAlbum[]> {
  const result = await env.DB.prepare(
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
    .bind(guildId)
    .all<RankedAlbum>();

  return result.results ?? [];
}

export async function removeAlbum(env: Env, guildId: string, query: string): Promise<RankedAlbum | null> {
  const normalized = `%${query.trim().toLowerCase()}%`;
  const album = await env.DB.prepare(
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
    .bind(guildId, normalized, normalized, query.trim())
    .first<RankedAlbum>();

  if (!album) {
    return null;
  }

  await env.DB.prepare("DELETE FROM ranked_albums WHERE guild_id = ? AND spotify_id = ?")
    .bind(guildId, album.spotifyId)
    .run();
  return album;
}

export async function resetGuild(env: Env, guildId: string): Promise<void> {
  await env.DB.prepare("DELETE FROM ranked_albums WHERE guild_id = ?").bind(guildId).run();
}
