import { describe, expect, it } from "vitest";
import { parseSpotifyAlbumId } from "../src/spotify.js";

describe("parseSpotifyAlbumId", () => {
  it("parses Spotify album URLs", () => {
    expect(parseSpotifyAlbumId("https://open.spotify.com/album/123abcDEF?si=test")).toBe("123abcDEF");
  });

  it("parses Spotify album URIs", () => {
    expect(parseSpotifyAlbumId("spotify:album:123abcDEF")).toBe("123abcDEF");
  });

  it("ignores non-album input", () => {
    expect(parseSpotifyAlbumId("https://open.spotify.com/track/123abcDEF")).toBeNull();
    expect(parseSpotifyAlbumId("Kind of Blue")).toBeNull();
  });
});
