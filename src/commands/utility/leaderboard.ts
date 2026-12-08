/**
 * /leaderboard command definition module, shows the top 5 yappers in the server
 * @author Parth Naik
 */

import {  
  ChatInputCommandInteraction,
  SlashCommandBuilder,
  EmbedBuilder,
  InteractionContextType,
} from "discord.js";
import { pool } from "../../db";

export const data = new SlashCommandBuilder()
  .setName("leaderboard")
  .setDescription("See the top 5 yappers in this server")
  .setContexts(InteractionContextType.Guild)


export async function execute(interaction: ChatInputCommandInteraction): Promise<void> {
  const guildId = interaction.guildId;
  if (!guildId)
    return;

  const result = await pool.query<{
    user_id: string;
    msg_count: number;
  }>(
    `
      SELECT m.user_id, SUM(m.msg_count)::int AS msg_count
      FROM messages AS m
      JOIN guild_config AS g ON g.guild_id = m.guild_id
      WHERE m.guild_id = $1
        AND m.day = (now() AT TIME ZONE g.timezone)::date
      GROUP BY m.user_id
      ORDER BY SUM(m.msg_count) DESC, m.user_id
      LIMIT 5
    `,
    [guildId],
  );

  const description =
  result.rows.length === 0
    ? "No messages have been counted today yet."
    : result.rows
        .map(
          (row, index) =>
            `${index + 1}. <@${row.user_id}> — **${row.msg_count.toLocaleString()}** messages`,
        )
        .join("\n");

  const embed = new EmbedBuilder()
    .setTitle("Server Yapper Leaderboard")
    .setDescription(description)
    .setFooter({text: "Today's message count"})
    .setColor(0xf1c40f);

  await interaction.reply({embeds: [embed]});
}