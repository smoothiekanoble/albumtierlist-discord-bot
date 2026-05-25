import { REST, Routes } from "discord.js";
import { commands } from "./commands.js";
import { loadConfig } from "./config.js";

const config = loadConfig();
const rest = new REST({ version: "10" }).setToken(config.discordToken);

const route = config.discordGuildId
  ? Routes.applicationGuildCommands(config.discordClientId, config.discordGuildId)
  : Routes.applicationCommands(config.discordClientId);

await rest.put(route, {
  body: commands
});

const location = config.discordGuildId ? `guild ${config.discordGuildId}` : "globally";
console.log(`Registered ${commands.length} slash commands ${location}.`);
