/**
 * Deploys registered slash command to discord via REST APIs
 * @author Parth Naik
 */

import "dotenv/config"
import { REST, Routes } from "discord.js";
import { commands, loadCommands } from "./commands";

const { APP_ID, DISCORD_TOKEN } = process.env;
if (!APP_ID || !DISCORD_TOKEN) {
  throw new Error("Missing APP_ID or DISCORD_TOKEN in env variables");
}

const rest = new REST().setToken(DISCORD_TOKEN);

async function deployCommands(): Promise<void> {
  try {
    await loadCommands();
    const body = [...commands.values()].map((cmd) => cmd.data.toJSON());
    await rest.put(Routes.applicationCommands(APP_ID!), {body});
    console.log(`Deployed ${body.length} commands.`);
  }
  catch (err) {
    console.error("Failed to deploy commands: ", err);
    process.exit(1);
  }
}

deployCommands()