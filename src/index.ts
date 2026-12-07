/**
 * The bot entrypoint: inits the db and dispatches slash cmds
 * @author Parth Naik
 */

import "dotenv/config";
import {
  Client, Events, GatewayIntentBits, MessageFlags, PermissionFlagsBits,
  type GuildBasedChannel,
  type GuildMember
} from "discord.js";
import { initDB, pool } from "./db";
import { commands, loadCommands } from "./commands";
import { startNagger } from "./nagger";
import { registerTracker } from "./tracker";

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildVoiceStates,
    GatewayIntentBits.GuildMessages,
  ],
});


client.once(Events.ClientReady, (readyClient) => {
  console.log(`Bot is online as ${readyClient.user.tag}`);
  startNagger(client);
});


const preferred_channels = ["bots", "bot-commands", "off-topic", "general"];
// check if bot has permissions to send text messages on some channel
function isPostable(c: GuildBasedChannel, me: GuildMember): boolean {
  return (
    c.isTextBased() &&
    c.permissionsFor(me).has([
      PermissionFlagsBits.ViewChannel,
      PermissionFlagsBits.SendMessages,
    ])
  );
}


// set defaults so the user doesnt have to worry about config
client.on(Events.GuildCreate, async (guild) => {
  try {
    const me = guild.members.me ?? (await guild.members.fetchMe());

    const textChannels = [...guild.channels.cache.values()].filter((c) =>
      isPostable(c, me)
    );
    // first check if server has preferre d channel, else use its systemChannel else use first text channel
    const channel =
      preferred_channels
        .map((name) => textChannels.find((c) => c.name.toLowerCase() === name))
        .find((c) => c !== undefined) ??
      guild.systemChannel ??
      textChannels[0];

    await pool.query(
      `
        INSERT INTO guild_config (guild_id, channel_id) VALUES ($1, $2)
        ON CONFLICT (guild_id) DO NOTHING
      `,
      [guild.id, channel?.id ?? null]
    );
  } 

  catch (err) {
    console.error(`Failed GuildCreate for ${guild.id}: `, err);
  }
});


// execute slash comands when invoked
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
    await loadCommands();
    registerTracker(client);
    await client.login(process.env.DISCORD_TOKEN);
  }
  catch (err) {
    console.error("Failed to start bot: ", err);
    process.exit(1);
  }
}

startBot();