# Spotify Album Tier List Discord Bot

A personal Discord bot for building a server-wide Spotify album tier list. It accepts Spotify album links or album search text, assigns albums to `S/A/B/C/D/F`, stores the list in SQLite, and renders a TierMaker-style PNG.

## Setup

1. Copy `.env.example` to `.env`.
2. Fill in Discord and Spotify credentials:
   - `DISCORD_TOKEN`
   - `DISCORD_CLIENT_ID`
   - `DISCORD_GUILD_ID` for faster slash-command updates while testing
   - `SPOTIFY_CLIENT_ID`
   - `SPOTIFY_CLIENT_SECRET`
   - `TIERLIST_DB_PATH` if deploying with a custom persistent disk path
3. Install dependencies:

```bash
npm install
```

4. Register slash commands:

```bash
npm run register-commands
```

5. Run locally:

```bash
npm run dev
```

## Commands

- `/rank album:<spotify-link-or-search> tier:<S|A|B|C|D|F>` ranks an album and posts a fresh updated tier-list image.
- `/tierlist show` posts a fresh image of the current tier list.
- `/tierlist text` posts a formatted text view with Spotify album title links.
- `/tierlist remove album:<search text>` removes the best matching saved album.
- `/tierlist reset` clears the server's tier list.

Tier letters are case-insensitive, so `s`, `S`, `a`, and `A` work.

`/tierlist text` is a subcommand. In Discord, type `/tierlist`, then choose `text` from the subcommand choices.

## Storage

SQLite is stored at `data/tierlists.sqlite` on the machine running the bot. If you use `/rank` from your phone, Discord sends the command to the running bot, and that bot updates its local SQLite file.

Set `TIERLIST_DB_PATH` to override the database path on a host with persistent storage.

## Deploying Free With Cloudflare

The recommended free deployment target is Cloudflare Workers + D1. Discord sends slash command interactions to a Worker endpoint, and D1 stores the tier list. See [docs/CLOUDFLARE_DEPLOY.md](docs/CLOUDFLARE_DEPLOY.md).

## Deploying The Original Server Bot

This repo includes `render.yaml` for Render as a Background Worker. It builds with `npm ci && npm run build`, registers slash commands from compiled code, and starts the bot with `npm run start:deploy`.

Render notes:

- Add the secrets from `.env.example` in the Render dashboard.
- The included disk mounts at `/opt/render/project/src/data`, so SQLite persists at `/opt/render/project/src/data/tierlists.sqlite`.
- Render Background Workers and persistent disks are not on the free plan. For a no-cost trial path, Railway is more likely to work short-term, but make sure any host has persistent storage before trusting SQLite.

Oracle Cloud Always Free can also work if you can get capacity. See [docs/ORACLE_DEPLOY.md](docs/ORACLE_DEPLOY.md).

See [TODO.md](TODO.md) for more hosting notes.
