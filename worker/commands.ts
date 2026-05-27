import { TIERS } from "../src/tiers.js";

export const workerCommands = [
  {
    name: "rank",
    description: "Rank a Spotify album on the server tier list.",
    type: 1,
    options: [
      {
        name: "album",
        description: "Spotify album link/URI or album search text.",
        type: 3,
        required: true
      },
      {
        name: "tier",
        description: `Tier letter: ${TIERS.join(", ")}. Case-insensitive.`,
        type: 3,
        required: true
      }
    ]
  },
  {
    name: "tierlist",
    description: "Show or manage the server Spotify album tier list.",
    type: 1,
    options: [
      {
        name: "show",
        description: "Show the current tier list image/link.",
        type: 1
      },
      {
        name: "text",
        description: "Show the current tier list as formatted text.",
        type: 1
      },
      {
        name: "remove",
        description: "Remove a ranked album by name, artist, or Spotify id.",
        type: 1,
        options: [
          {
            name: "album",
            description: "Album name, artist, or Spotify id to remove.",
            type: 3,
            required: true
          }
        ]
      },
      {
        name: "reset",
        description: "Clear this server's tier list.",
        type: 1
      }
    ]
  }
];
