import {
  SlashCommandBuilder,
  type APIApplicationCommandSubcommandOption,
  type RESTPostAPIChatInputApplicationCommandsJSONBody
} from "discord.js";
import { TIERS } from "./tiers.js";

export const commands: RESTPostAPIChatInputApplicationCommandsJSONBody[] = [
  new SlashCommandBuilder()
    .setName("rank")
    .setDescription("Rank a Spotify album on the server tier list.")
    .addStringOption((option) =>
      option
        .setName("album")
        .setDescription("Spotify album link/URI or album search text.")
        .setRequired(true)
    )
    .addStringOption((option) =>
      option
        .setName("tier")
        .setDescription(`Tier letter: ${TIERS.join(", ")}. Case-insensitive.`)
        .setRequired(true)
    )
    .toJSON(),
  new SlashCommandBuilder()
    .setName("tierlist")
    .setDescription("Show or manage the server Spotify album tier list.")
    .addSubcommand((subcommand) =>
      subcommand.setName("show").setDescription("Show the current tier list.")
    )
    .addSubcommand((subcommand) =>
      subcommand.setName("text").setDescription("Show the current tier list as formatted text.")
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName("remove")
        .setDescription("Remove a ranked album by name, artist, or Spotify id.")
        .addStringOption((option) =>
          option
            .setName("album")
            .setDescription("Album name, artist, or Spotify id to remove.")
            .setRequired(true)
        )
    )
    .addSubcommand((subcommand) =>
      subcommand.setName("reset").setDescription("Clear this server's tier list.")
    )
    .toJSON() as RESTPostAPIChatInputApplicationCommandsJSONBody & {
    options: APIApplicationCommandSubcommandOption[];
  }
];
