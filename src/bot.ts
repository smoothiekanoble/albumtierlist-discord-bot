import {
  AttachmentBuilder,
  ChannelType,
  ChatInputCommandInteraction,
  Client,
  Events,
  GatewayIntentBits,
  MessageFlags,
  type MessageCreateOptions
} from "discord.js";
import { loadConfig } from "./config.js";
import { TierListDatabase } from "./database.js";
import { buildTierListEmbed } from "./messageFormat.js";
import { renderTierList } from "./renderer.js";
import { SpotifyClient } from "./spotify.js";
import { normalizeTier } from "./tiers.js";
import type { RankedAlbum } from "./types.js";

const config = loadConfig();
const db = new TierListDatabase();
const spotify = new SpotifyClient(config.spotifyClientId, config.spotifyClientSecret);

const client = new Client({
  intents: [GatewayIntentBits.Guilds]
});

client.once(Events.ClientReady, (readyClient) => {
  console.log(`Logged in as ${readyClient.user.tag}.`);
});

client.on(Events.InteractionCreate, async (interaction) => {
  if (!interaction.isChatInputCommand()) {
    return;
  }

  try {
    if (!interaction.guildId) {
      await interaction.reply({
        content: "Tier lists only work inside a Discord server.",
        flags: MessageFlags.Ephemeral
      });
      return;
    }

    if (interaction.commandName === "rank") {
      await handleRank(interaction);
      return;
    }

    if (interaction.commandName === "tierlist") {
      await handleTierList(interaction);
    }
  } catch (error) {
    console.error(error);
    const message = error instanceof Error ? error.message : "Something went wrong.";
    const responseContent = `Sorry, I couldn't do that: ${message}`;

    if (interaction.deferred || interaction.replied) {
      await interaction.editReply({ content: responseContent });
    } else {
      await interaction.reply({ content: responseContent, flags: MessageFlags.Ephemeral });
    }
  }
});

await client.login(config.discordToken);

async function handleRank(interaction: ChatInputCommandInteraction): Promise<void> {
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });

  const guildId = requireGuildId(interaction);
  const albumInput = interaction.options.getString("album", true);
  const tierInput = interaction.options.getString("tier", true);
  const tier = normalizeTier(tierInput);

  if (!tier) {
    await interaction.editReply("Invalid tier. Use one of: S, A, B, C, D, F.");
    return;
  }

  const album = await spotify.resolveAlbum(albumInput);
  db.upsertAlbum(guildId, album, tier);

  await renderAndPublish(interaction, db.listAlbums(guildId));
  await interaction.editReply(
    `Ranked **${album.name}** by **${album.artists}** in **${tier}** and posted the updated tier list.`
  );
}

async function handleTierList(interaction: ChatInputCommandInteraction): Promise<void> {
  const subcommand = interaction.options.getSubcommand();

  if (subcommand === "show") {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const guildId = requireGuildId(interaction);
    await renderAndPublish(interaction, db.listAlbums(guildId));
    await interaction.editReply("Posted the current tier list.");
    return;
  }

  if (subcommand === "text") {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const guildId = requireGuildId(interaction);
    await publishTextTierList(interaction, db.listAlbums(guildId));
    await interaction.editReply("Posted the text tier list.");
    return;
  }

  if (subcommand === "remove") {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const guildId = requireGuildId(interaction);
    const query = interaction.options.getString("album", true);
    const removed = db.removeAlbum(guildId, query);

    if (!removed) {
      await interaction.editReply(`I couldn't find a ranked album matching "${query}".`);
      return;
    }

    await renderAndPublish(interaction, db.listAlbums(guildId));
    await interaction.editReply(`Removed **${removed.name}** and posted the updated tier list.`);
    return;
  }

  if (subcommand === "reset") {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const guildId = requireGuildId(interaction);
    db.resetGuild(guildId);
    await renderAndPublish(interaction, []);
    await interaction.editReply("Reset the tier list and posted the updated image.");
  }
}

async function renderAndPublish(
  interaction: ChatInputCommandInteraction,
  albums: RankedAlbum[]
): Promise<void> {
  const image = await renderTierList(albums);
  const attachment = new AttachmentBuilder(image, { name: "tierlist.png" });

  if (!isSendableTextChannel(interaction.channel)) {
    throw new Error("I need to be used in a text channel where I can post the tier list image.");
  }

  await interaction.channel.send({
    content: "Spotify Album Tier List",
    files: [attachment]
  });
}

async function publishTextTierList(
  interaction: ChatInputCommandInteraction,
  albums: RankedAlbum[]
): Promise<void> {
  if (!isSendableTextChannel(interaction.channel)) {
    throw new Error("I need to be used in a text channel where I can post the tier list.");
  }

  await interaction.channel.send({
    embeds: [buildTierListEmbed(albums)]
  });
}

function requireGuildId(interaction: ChatInputCommandInteraction): string {
  if (!interaction.guildId) {
    throw new Error("This command only works inside a server.");
  }
  return interaction.guildId;
}

type SendableTextChannel = {
  send(options: MessageCreateOptions): Promise<{ id: string; channelId: string }>;
};

function isSendableTextChannel(channel: unknown): channel is SendableTextChannel {
  if (!channel || typeof channel !== "object") {
    return false;
  }

  const maybeChannel = channel as {
    type?: ChannelType;
    send?: unknown;
  };
  return typeof maybeChannel.send === "function";
}
