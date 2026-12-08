/**
 * /config command definition module, configures the bot settings for a server
 * @author Parth Naik
 */

import {
  ChatInputCommandInteraction,
  SlashCommandBuilder,
  EmbedBuilder,
  InteractionContextType,
  MessageFlags,
  PermissionFlagsBits,
  ChannelType,
} from "discord.js";
import { pool } from "../../db";

export const data = new SlashCommandBuilder()
  .setName("config")
  .setDescription("Configure the bot for this server")
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
  .setContexts(InteractionContextType.Guild)
  .addChannelOption((opt) =>
    opt
      .setName("channel")
      .setDescription("Channel for public callouts")
      .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)
  )
  .addStringOption((opt) =>
    opt
      .setName("mode")
      .setDescription("Where callouts go")
      .addChoices({ name: "dm", value: "dm" }, { name: "public", value: "public" })
  )
  .addIntegerOption((opt) =>
    opt.setName("voice_limit").setDescription("Daily VC limit in minutes").setMinValue(60)
  )
  .addIntegerOption((opt) =>
    opt.setName("message_limit").setDescription("Daily message limit").setMinValue(20)
  )
  .addStringOption((opt) =>
    opt
      .setName("enabled")
      .setDescription("Turn callouts on or off")
      .setChoices({ name: "on", value: "on" }, { name: "off", value: "off" })
  )
  .addStringOption((opt) =>
    opt
      .setName("timezone")
      .setDescription("IANA timezone for day/DND, e.g. Asia/Kolkata (default UTC)")
  );

// IANA tz validity check via Intl
function isValidTimeZone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  }
  catch {
    return false;
  }
}

export async function execute(interaction: ChatInputCommandInteraction): Promise<void> {
  const guildId = interaction.guildId;
  if (!guildId)
    return;

  const channel = interaction.options.getChannel("channel");
  const mode = interaction.options.getString("mode");
  const voiceLimitMin = interaction.options.getInteger("voice_limit");
  const msgLimit = interaction.options.getInteger("message_limit");
  const enabledChoice = interaction.options.getString("enabled");
  const timezone = interaction.options.getString("timezone");

  if (timezone !== null && !isValidTimeZone(timezone)) {
    await interaction.reply({
      content: `\`${timezone}\` is not a valid IANA timezone. Try e.g. \`Asia/Kolkata\`, \`America/New_York\`, \`Europe/London\`. Full list: <https://en.wikipedia.org/wiki/List_of_tz_database_time_zones>`,
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  const enabled = enabledChoice === null ? null : enabledChoice === "on";
  const voiceLimitSec = voiceLimitMin === null ? null : voiceLimitMin * 60;

  await pool.query(
    `INSERT INTO guild_config (guild_id) VALUES ($1) ON CONFLICT DO NOTHING`,
    [guildId]
  );

  const { rows } = await pool.query<{
    channel_id: string | null;
    mode: string;
    default_limit_sec: number | null;
    default_message_limit: number | null;
    enabled: boolean;
    timezone: string;
  }>(
    `
      UPDATE guild_config SET
        channel_id = COALESCE($2, channel_id),
        mode = COALESCE($3, mode),
        default_limit_sec = COALESCE($4, default_limit_sec),
        default_message_limit = COALESCE($5, default_message_limit),
        enabled = COALESCE($6, enabled),
        timezone = COALESCE($7, timezone)
      WHERE guild_id = $1
      RETURNING channel_id, mode, default_limit_sec, default_message_limit, enabled, timezone
    `,
    [guildId, channel?.id ?? null, mode, voiceLimitSec, msgLimit, enabled, timezone]
  );

  const config = rows[0]!;
  const formatMinutes = (sec: number | null) => (sec == null ? "none" : `${Math.round(sec / 60)}m`);
  const formatCount = (n: number | null) => (n == null ? "none" : `${n}`);

  const embed = new EmbedBuilder()
    .setTitle("Server yap-police config updated")
    .addFields(
      { name: "Channel", value: config.channel_id ? `<#${config.channel_id}>` : "not set", inline: true },
      { name: "Mode", value: config.mode, inline: true },
      { name: "Callouts", value: config.enabled ? "on" : "off", inline: true },
      { name: "VC limit", value: formatMinutes(config.default_limit_sec), inline: true },
      { name: "Message limit", value: formatCount(config.default_message_limit), inline: true },
      { name: "Timezone", value: config.timezone, inline: true }
    );

  await interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
};