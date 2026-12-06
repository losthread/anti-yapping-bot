/**
 * The bot entrypoint: inits the db and dispatches slash cmds
 */

import "dotenv/config";
import { Client, Events, GatewayIntentBits, MessageFlags } from "discord.js";
import { initDB } from "./db";
import { commands } from "./commands";

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildVoiceStates,
    GatewayIntentBits.GuildMessages,
  ],
});

client.once(Events.ClientReady, (readyClient) => {
  console.log(`Bot is online as ${readyClient.user.tag}`);
});

client.on(Events.InteractionCreate, async (interaction) => {
  if (!interaction.isChatInputCommand()) 
    return;

  const command = commands.get(interaction.commandName);
  if (!command) 
    return;

  try {
    await command.execute(interaction);
  }
  catch (err) {
    console.error(`Error executing /${interaction.commandName}: `, err);

    const reply = {
      content: "There was an error while executing this command!",
      flags: MessageFlags.Ephemeral,
    } as const;

    if (interaction.replied || interaction.deferred) {
      await interaction.followUp(reply);
    }
    else {
      await interaction.reply(reply);
    }
  }
})

// connect to postgres server and log discord client in
async function startBot(): Promise<void> {
  try {
    await initDB();
    await client.login(process.env.DISCORD_TOKEN);
  }
  catch (err) {
    console.error("Failed to start bot: ", err);
    process.exit(1);
  }
}

startBot();