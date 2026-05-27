CREATE TABLE IF NOT EXISTS ranked_albums (
  guild_id TEXT NOT NULL,
  spotify_id TEXT NOT NULL,
  name TEXT NOT NULL,
  artists TEXT NOT NULL,
  cover_url TEXT NOT NULL,
  spotify_url TEXT NOT NULL,
  tier TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (guild_id, spotify_id)
);
