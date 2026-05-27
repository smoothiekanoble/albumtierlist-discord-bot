import type { Album, Env } from "./types.js";

type SpotifyImage = {
  url: string;
  height: number | null;
  width: number | null;
};

type SpotifyArtist = {
  name: string;
};

type SpotifyAlbumResponse = {
  id: string;
  name: string;
  artists: SpotifyArtist[];
  images: SpotifyImage[];
  external_urls: {
    spotify?: string;
  };
};

type SpotifySearchResponse = {
  albums: {
    items: SpotifyAlbumResponse[];
  };
};

export async function resolveAlbum(env: Env, input: string): Promise<Album> {
  const albumId = parseSpotifyAlbumId(input);
  if (albumId) {
    return mapAlbum(await fetchSpotify<SpotifyAlbumResponse>(env, `/albums/${albumId}`));
  }

  const params = new URLSearchParams({ q: input, type: "album", limit: "1" });
  const result = await fetchSpotify<SpotifySearchResponse>(env, `/search?${params}`);
  const album = result.albums.items[0];
  if (!album) {
    throw new Error(`No Spotify album found for "${input}".`);
  }
  return mapAlbum(album);
}

export function parseSpotifyAlbumId(input: string): string | null {
  const trimmed = input.trim();
  const uriMatch = /^spotify:album:([A-Za-z0-9]+)$/.exec(trimmed);
  if (uriMatch) {
    return uriMatch[1];
  }

  try {
    const url = new URL(trimmed);
    if (!url.hostname.endsWith("spotify.com")) {
      return null;
    }
    const segments = url.pathname.split("/").filter(Boolean);
    const albumIndex = segments.indexOf("album");
    return albumIndex >= 0 ? segments[albumIndex + 1] ?? null : null;
  } catch {
    return null;
  }
}

async function fetchSpotify<T>(env: Env, path: string): Promise<T> {
  const accessToken = await getSpotifyToken(env);
  const response = await fetch(`https://api.spotify.com/v1${path}`, {
    headers: { Authorization: `Bearer ${accessToken}` }
  });

  if (!response.ok) {
    throw new Error(`Spotify request failed (${response.status}): ${await response.text()}`);
  }
  return (await response.json()) as T;
}

async function getSpotifyToken(env: Env): Promise<string> {
  const credentials = btoa(`${env.SPOTIFY_CLIENT_ID}:${env.SPOTIFY_CLIENT_SECRET}`);
  const response = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      Authorization: `Basic ${credentials}`,
      "Content-Type": "application/x-www-form-urlencoded"
    },
    body: new URLSearchParams({ grant_type: "client_credentials" })
  });

  if (!response.ok) {
    throw new Error(`Spotify auth failed (${response.status}): ${await response.text()}`);
  }
  const data = (await response.json()) as { access_token: string };
  return data.access_token;
}

function mapAlbum(album: SpotifyAlbumResponse): Album {
  const cover = [...album.images].sort((a, b) => (b.width ?? 0) - (a.width ?? 0))[0];
  if (!cover) {
    throw new Error(`Spotify album "${album.name}" has no cover image.`);
  }

  return {
    spotifyId: album.id,
    name: album.name,
    artists: album.artists.map((artist) => artist.name).join(", "),
    coverUrl: cover.url,
    spotifyUrl: album.external_urls.spotify ?? `https://open.spotify.com/album/${album.id}`
  };
}
