/**
 * /leaderboard command definition module, shows the top 5 yappers in the server
 * @author Parth Naik
 */

import {
  ChatInputCommandInteraction,
  SlashCommandBuilder,
  InteractionContextType,
  MessageFlags,
} from "discord.js";
import { pool } from "../../db";

export const data = new SlashCommandBuilder()
  .setName("snooze")
  .setDescription("Snooze your callouts for 1-24 hours")
  .setContexts(InteractionContextType.Guild)
  .addIntegerOption((option) => 
    option
      .setName("hours")
      .setDescription("How many hours to snooze for")
      .setMinValue(1)
      .setMaxValue(24)
      .setRequired(true)
  );


export async function execute(interaction: ChatInputCommandInteraction): Promise <void> {
  const guildId = interaction.guildId;
  if (!guildId)
    return;

  const hours = interaction.options.getInteger("hours", true);
  const {rows} = await pool.query<{snooze_until: Date}>(
    `
      INSERT INTO member_config (guild_id, user_id, snooze_until)
      VALUES ($1, $2, now() + ($3 * interval '1 hour'))
      ON CONFLICT (guild_id, user_id)
      DO UPDATE SET snooze_until = EXCLUDED.snooze_until
      RETURNING snooze_until
    `,
    [guildId, interaction.user.id, hours],
  );

  const until = Math.floor(rows[0]!.snooze_until.getTime() / 1000);

  await interaction.reply({
    content: `Callouts snoozed for ${hours} hour${hours === 1 ? "" : "s"}, until <t:${until}:t>.`,
    flags: MessageFlags.Ephemeral
  });
};