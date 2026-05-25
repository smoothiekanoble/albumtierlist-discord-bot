# Oracle Cloud Always Free Deploy

This bot is a good fit for an Oracle Cloud Always Free VM because it needs a long-running Node process and a persistent SQLite file.

Use GitHub for deployment. Pushing to a repo and cloning on the VM is easier and safer than manually copying files over SSH.

## 1. Push This Project To GitHub

From your local machine:

```bash
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git
git push -u origin main
```

## 2. Create The Oracle VM

In Oracle Cloud:

- Create an Always Free compute instance.
- Prefer Ubuntu 22.04 or 24.04.
- Pick an Always Free-eligible shape. Ampere A1 is stronger if available; the small AMD micro shape can also work for this bot.
- Keep the default boot volume unless you know you need more.
- Save the SSH private key when Oracle gives it to you.

Oracle's Always Free resources include compute VM options and persistent block volume storage. Keep resources inside the Always Free limits shown in the Oracle console.

## 3. SSH Into The VM

Use the public IP from Oracle:

```bash
ssh -i /path/to/private-key ubuntu@YOUR_VM_PUBLIC_IP
```

If you chose a different image, the username may differ.

## 4. Install Runtime Dependencies

On the VM:

```bash
sudo apt update
sudo apt install -y git curl build-essential
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs
node --version
npm --version
```

## 5. Create A Bot User And Clone The Repo

```bash
sudo useradd --system --create-home --shell /usr/sbin/nologin tierbot
sudo git clone https://github.com/YOUR_USERNAME/YOUR_REPO.git /opt/tierlistdiscord
sudo chown -R tierbot:tierbot /opt/tierlistdiscord
```

## 6. Create Production Environment File

Create `/etc/tierlistdiscord.env`:

```bash
sudo nano /etc/tierlistdiscord.env
```

Paste:

```env
DISCORD_TOKEN=your_discord_bot_token
DISCORD_CLIENT_ID=your_discord_client_id
DISCORD_GUILD_ID=your_test_server_id_optional
SPOTIFY_CLIENT_ID=your_spotify_client_id
SPOTIFY_CLIENT_SECRET=your_spotify_client_secret
TIERLIST_DB_PATH=/opt/tierlistdiscord/data/tierlists.sqlite
```

Lock it down:

```bash
sudo chown root:tierbot /etc/tierlistdiscord.env
sudo chmod 640 /etc/tierlistdiscord.env
```

## 7. Install, Build, And Register Commands

```bash
cd /opt/tierlistdiscord
sudo -u tierbot npm ci
sudo -u tierbot npm run build
sudo -u tierbot npm run register-commands:built
```

For development, keeping `DISCORD_GUILD_ID` set makes command updates appear quickly in one server. For a final global bot, remove `DISCORD_GUILD_ID`, rerun registration, and wait for Discord's global command cache.

## 8. Install The systemd Service

From the repo on the VM:

```bash
sudo cp /opt/tierlistdiscord/deploy/oracle/tierlistdiscord.service /etc/systemd/system/tierlistdiscord.service
sudo systemctl daemon-reload
sudo systemctl enable tierlistdiscord
sudo systemctl start tierlistdiscord
```

Check logs:

```bash
sudo systemctl status tierlistdiscord
sudo journalctl -u tierlistdiscord -f
```

You want to see the bot log in successfully.

## Updating Later

After pushing local changes to GitHub:

```bash
cd /opt/tierlistdiscord
sudo git pull
sudo chown -R tierbot:tierbot /opt/tierlistdiscord
sudo -u tierbot npm ci
sudo -u tierbot npm run build
sudo -u tierbot npm run register-commands:built
sudo systemctl restart tierlistdiscord
```

## SQLite Backup

The live database is:

```text
/opt/tierlistdiscord/data/tierlists.sqlite
```

Occasionally back up the `data` folder or the whole VM boot volume from Oracle Cloud.
