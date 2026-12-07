/**
 * /notify command definition module, toggles between DM and server channels for callouts
 * @author Parth Naik
 */

import { ChatInputCommandInteraction, InteractionContextType, MessageFlags, SlashCommandBuilder } from "discord.js";
import { pool } from "../../db";

// user can toggle notfiy on or off, it will allow/block DM callouts
export const data = new SlashCommandBuilder()
  .setName("notify")
  .setDescription("Turn your DM callout reminders on or off (omit to toggle)")
  .setContexts(InteractionContextType.Guild)
  .addStringOption((opt) => 
    opt
      .setName("state")
      .setDescription("Explicitly set on or off")
      .addChoices({name: "on", value: "on"}, {name: "off", value: "off"})
  );

// toggle value and update database
export async function execute(interaction: ChatInputCommandInteraction): Promise<void> {
  if (!interaction.guildId) return;

  const choice = interaction.options.getString("state");
  const explicitMute = choice === null ? null : choice === "off";

  // Ensure guild row exists for FK; switch to shared ensureGuild() in db.ts once more commands use it
  await pool.query(
    `INSERT INTO guild_config (guild_id) VALUES ($1) ON CONFLICT DO NOTHING`,
    [interaction.guildId]
  );

  // If no option passed: insert with mute = TRUE (flips default FALSE), or negate existing mute
  const { rows } = await pool.query<{ mute: boolean }>(
    `INSERT INTO member_config (guild_id, user_id, mute)
     VALUES ($1, $2, COALESCE($3, TRUE))
     ON CONFLICT (guild_id, user_id)
     DO UPDATE SET mute = COALESCE($3, NOT member_config.mute)
     RETURNING mute`,
    [interaction.guildId, interaction.user.id, explicitMute]
  );

  const muted = rows[0]!.mute;
  await interaction.reply({
    content: muted ? "DM callouts turned **OFF**." : "DM reminders turned **ON**",
    flags: MessageFlags.Ephemeral,
  });
}