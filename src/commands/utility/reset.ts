/**
 * /reset command definition module, resets the yapping stats
 * @author Parth Naik
 */

import {  
  ChatInputCommandInteraction,
  SlashCommandBuilder,
  EmbedBuilder,
  InteractionContextType,
  PermissionFlagsBits,
  MessageFlags
} from "discord.js";
import { pool } from "../../db";

export const data = new SlashCommandBuilder()
  .setName("reset")
  .setDescription("Reset a user's message and voice stats in this server")
  .setContexts(InteractionContextType.Guild)
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
  .addUserOption((option) =>
    option
      .setName("user")
      .setDescription("Whose stats to reset (default: everyone)")
      .setRequired(false),
  );


export async function execute(interaction: ChatInputCommandInteraction): Promise<void> {
  const guildId = interaction.guildId;
  if (!guildId)
    return;

  if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild)) {
    await interaction.reply({
      content: "You need the Manage Server permission to use this command.",
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  const target = interaction.options.getUser("user");

  await pool.query(
    `
      WITH deleted_messages AS (
        DELETE FROM messages
        WHERE guild_id = $1 AND ($2::text IS NULL OR user_id = $2)
      ),
      deleted_voice_sessions AS (
        DELETE FROM voice_session
        WHERE guild_id = $1 AND ($2::text IS NULL OR user_id = $2) AND left_at IS NOT NULL
      ),
      reset_active_sessions AS (
        UPDATE voice_session
        SET joined_at = now()
        WHERE guild_id = $1 AND ($2::text IS NULL OR user_id = $2) AND left_at IS NULL
      )
      SELECT 1
    `,
    [guildId, target?.id ?? null],
  );

  await interaction.reply({
    content: target ? `Reset message and voice stats for <@${target.id}>.` : "Reset message and voice stats for everyone in this server.",
    flags: MessageFlags.Ephemeral,
    allowedMentions: {users: []},
  });
};