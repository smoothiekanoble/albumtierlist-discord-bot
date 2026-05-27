# Cloudflare Workers + D1 Deploy

This is the realistic free deployment path for this project. It does not run a 24/7 Discord gateway bot. Instead, Discord sends slash command interactions to a Cloudflare Worker HTTPS endpoint, and the Worker stores rankings in Cloudflare D1.

Important tradeoff: Cloudflare Workers cannot run the existing `discord.js` + `sharp` server bot. The Worker version uses D1 and serves a tier-list SVG/web page. `/tierlist text` is a normal Discord embed. `/rank` and `/tierlist show` return an embed with a tier-list image URL and a link to the full hosted tier list.

## 1. Push To GitHub

Create an empty GitHub repo, then push:

```bash
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git
git push -u origin main
```

## 2. Log In To Cloudflare

```bash
npx wrangler login
```

## 3. Create The D1 Database

```bash
npx wrangler d1 create spotify-tier-list-bot
```

Cloudflare prints a `database_id`. Put it into `wrangler.toml`:

```toml
database_id = "YOUR_DATABASE_ID"
```

Then apply the schema:

```bash
npm run cf:d1:migrate
```

## 4. Set Secrets

In the Discord Developer Portal, copy:

- Bot token: `DISCORD_TOKEN`
- Application ID: `DISCORD_CLIENT_ID`
- Public key: `DISCORD_PUBLIC_KEY`

In the Spotify dashboard, copy:

- `SPOTIFY_CLIENT_ID`
- `SPOTIFY_CLIENT_SECRET`

Set them in Cloudflare:

```bash
npx wrangler secret put DISCORD_TOKEN
npx wrangler secret put DISCORD_CLIENT_ID
npx wrangler secret put DISCORD_PUBLIC_KEY
npx wrangler secret put SPOTIFY_CLIENT_ID
npx wrangler secret put SPOTIFY_CLIENT_SECRET
```

Optional while testing: set `DISCORD_GUILD_ID` in `wrangler.toml` so command registration targets one server quickly.

## 5. Deploy The Worker

```bash
npm run cf:deploy
```

Cloudflare prints a URL like:

```text
https://spotify-tier-list-bot.YOUR_SUBDOMAIN.workers.dev
```

Your Discord Interactions Endpoint URL will be:

```text
https://spotify-tier-list-bot.YOUR_SUBDOMAIN.workers.dev/interactions
```

## 6. Register Slash Commands

Visit this URL in your browser after deploy:

```text
https://spotify-tier-list-bot.YOUR_SUBDOMAIN.workers.dev/admin/register
```

It will register `/rank` and `/tierlist`.

## 7. Set Discord Interactions Endpoint

In Discord Developer Portal:

1. Open your application.
2. Go to **General Information**.
3. Paste the endpoint URL into **Interactions Endpoint URL**:

```text
https://spotify-tier-list-bot.YOUR_SUBDOMAIN.workers.dev/interactions
```

4. Save changes.

Discord will send a verification request. If the public key secret is correct, it should save.

## 8. Test In Discord

Try:

```text
/rank album:ego death at a bachelorette party tier:a
/tierlist show
/tierlist text
```

## Updating Later

After code changes:

```bash
git push
npm run cf:deploy
```

If command definitions changed, visit `/admin/register` again.
