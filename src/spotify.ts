import type { Album } from "./types.js";

type SpotifyToken = {
  accessToken: string;
  expiresAt: number;
};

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

export class SpotifyClient {
  private token: SpotifyToken | null = null;

  constructor(
    private readonly clientId: string,
    private readonly clientSecret: string
  ) {}

  async resolveAlbum(input: string): Promise<Album> {
    const albumId = parseSpotifyAlbumId(input);
    if (albumId) {
      return this.getAlbum(albumId);
    }

    const params = new URLSearchParams({
      q: input,
      type: "album",
      limit: "1"
    });
    const result = await this.fetchSpotify<SpotifySearchResponse>(`/search?${params}`);
    const album = result.albums.items[0];
    if (!album) {
      throw new Error(`No Spotify album found for "${input}".`);
    }
    return mapAlbum(album);
  }

  private async getAlbum(albumId: string): Promise<Album> {
    const album = await this.fetchSpotify<SpotifyAlbumResponse>(`/albums/${albumId}`);
    return mapAlbum(album);
  }

  private async fetchSpotify<T>(path: string): Promise<T> {
    const accessToken = await this.getAccessToken();
    const response = await fetch(`https://api.spotify.com/v1${path}`, {
      headers: {
        Authorization: `Bearer ${accessToken}`
      }
    });

    if (!response.ok) {
      const body = await response.text();
      throw new Error(`Spotify request failed (${response.status}): ${body}`);
    }

    return (await response.json()) as T;
  }

  private async getAccessToken(): Promise<string> {
    const now = Date.now();
    if (this.token && this.token.expiresAt > now + 30_000) {
      return this.token.accessToken;
    }

    const credentials = Buffer.from(`${this.clientId}:${this.clientSecret}`).toString("base64");
    const response = await fetch("https://accounts.spotify.com/api/token", {
      method: "POST",
      headers: {
        Authorization: `Basic ${credentials}`,
        "Content-Type": "application/x-www-form-urlencoded"
      },
      body: new URLSearchParams({ grant_type: "client_credentials" })
    });

    if (!response.ok) {
      const body = await response.text();
      throw new Error(`Spotify auth failed (${response.status}): ${body}`);
    }

    const data = (await response.json()) as { access_token: string; expires_in: number };
    this.token = {
      accessToken: data.access_token,
      expiresAt: now + data.expires_in * 1000
    };
    return this.token.accessToken;
  }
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
    if (albumIndex === -1 || !segments[albumIndex + 1]) {
      return null;
    }
    return segments[albumIndex + 1];
  } catch {
    return null;
  }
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
