/**
 * /stats command definition module, displays any user's stats
 * @author Parth Naik
 */

import {  
  ChatInputCommandInteraction,
  SlashCommandBuilder,
  EmbedBuilder,
  InteractionContextType,
  MessageFlags
} from "discord.js";
import { pool } from "../../db";

export const data = new SlashCommandBuilder()
  .setName("stats")
  .setDescription("See a user's daily message and voice session stats")
  .setContexts(InteractionContextType.Guild)
  .addUserOption((opt) =>
    opt.setName("user").setDescription("Whose stats to show (default: you)")
  )


// formats seconds into 'X hours Y min'
function format(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
};


export async function execute(interaction: ChatInputCommandInteraction): Promise<void> {
  const guildId = interaction.guildId;
  if (!guildId)
    return;

  // if no args then the target is the user themselves
  const other = interaction.options.getUser("user");
  const target = other ?? interaction.user;
  
  const { rows } = await pool.query<{
    msg_count: string;
    voice_sec: number;
    vc_limit: number | null;
    msg_limit: number | null;
  }>(
    `
      SELECT
        (SELECT COALESCE(SUM(msg_count), 0)
        FROM messages
        WHERE guild_id = $1 AND user_id = $2 AND day = (now() AT TIME ZONE g.timezone)::date) AS msg_count,
          (SELECT COALESCE(SUM(EXTRACT(EPOCH FROM (COALESCE(left_at, now()) - joined_at))), 0)::int
          FROM voice_session
          WHERE guild_id = $1 AND user_id = $2
            AND joined_at >= (((now() AT TIME ZONE g.timezone)::date)::timestamp AT TIME ZONE g.timezone)) AS voice_sec,
            COALESCE(m.limit_sec, g.default_limit_sec) AS vc_limit,
            COALESCE(m.message_limit, g.default_message_limit) AS msg_limit
      FROM guild_config g
      LEFT JOIN member_config m ON m.guild_id = g.guild_id AND m.user_id = $2
      WHERE g.guild_id = $1
    `,
    [guildId, target.id]
  );

  const row = rows[0];
  const n = Number(row?.msg_count ?? 0);
  const secs = row?.voice_sec ?? 0;
  const msgLimit = row?.msg_limit ?? null;
  const vcLimit = row?.vc_limit ?? null;

  const embed = new EmbedBuilder()
    .setTitle(`${target.username}'s yap stats today`)
    .setThumbnail(target.displayAvatarURL())
    .addFields(
      {name: "Messages", value: msgLimit ? `${n} / ${msgLimit}` : `${n}`, inline: true},
      {name: "Voice time", value: vcLimit ? `${format(secs)} / ${format(vcLimit)}` : format(secs), inline: true}
    )
    .setTimestamp();

  await interaction.reply({
    embeds: [embed],
    flags: other ? undefined : MessageFlags.Ephemeral,
  });
};