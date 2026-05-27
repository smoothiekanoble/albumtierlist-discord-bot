# Hosting

- Discord does not host the bot code. Discord only sends slash-command events to a bot process running somewhere else.
- Local PC hosting works for development, but the bot is online only while the PC is on and `npm run dev` or `npm run start` is running.
- Cloudflare Workers + D1 is the preferred free path now. It uses Discord's Interactions Endpoint instead of a 24/7 gateway bot. See `docs/CLOUDFLARE_DEPLOY.md`.
- Render setup is in `render.yaml` as a Background Worker with a persistent disk mounted at `/opt/render/project/src/data`.
- Render is probably not the free option for this bot: background workers and persistent disks require paid Render service types.
- Oracle Cloud Always Free is the preferred free deployment target. See `docs/ORACLE_DEPLOY.md`.
- Keep SQLite only on hosts with persistent disk storage so `data/tierlists.sqlite` or `TIERLIST_DB_PATH` does not disappear between deploys or restarts.
- If using a host without persistent disk, switch storage to a managed database before relying on it.
