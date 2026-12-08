/**
 * counts messages and vc sessions' time in postgres
 * @author Parth Naik
 */

import { Events, type Client } from "discord.js";
import { pool } from "./db";
import { tryMessageCallout } from "./nagger";

async function isChannelIgnored(guildId: string, channelId: string): Promise<boolean> {
  const {rows} = await pool.query<{ignored: boolean}>(
    `
      SELECT EXISTS (
        SELECT 1
        FROM ignore
        WHERE guild_id = $1 AND type = 'channel' AND target_id = $2
      ) AS ignored
    `,
    [guildId, channelId]
  );

  return rows[0]?.ignored ?? false;
};


// register both trackers in client
export function registerTracker(client: Client): void {
  client.on(Events.MessageCreate, async (msg) => {
    if (!msg.guild || msg.author.bot)
      return;

    await pool.query(
      `
        INSERT INTO guild_config (guild_id)
        VALUES ($1)
        ON CONFLICT DO NOTHING
      `,
      [msg.guildId]
    )

    if (await isChannelIgnored(msg.guild.id, msg.channelId))
      return;
    
    await pool.query(
      `INSERT INTO messages (guild_id, user_id, day, msg_count)
       VALUES ($1, $2, (now() AT TIME ZONE COALESCE(
         (SELECT timezone FROM guild_config WHERE guild_id = $1), 'UTC'))::date, 1)
       ON CONFLICT (guild_id, user_id, day)
       DO UPDATE SET msg_count = messages.msg_count + 1`,
      [msg.guild.id, msg.author.id]
    );

    await tryMessageCallout(client, msg.guild.id, msg.author.id);
  });

  client.on(Events.VoiceStateUpdate, async (oldState, newState) => {
    const member = newState.member ?? oldState.member;
    if (!member || member.user.bot)
      return;

    if (oldState.channelId === newState.channelId)
      return; // tracks mute and unmute etc

    const guildId = member.guild.id;
    const userId = member.id;

    await pool.query(
      `INSERT INTO guild_config (guild_id) VALUES ($1) ON CONFLICT DO NOTHING`,
      [guildId]
    );

    if (oldState.channelId) {
      await pool.query(
        `
          UPDATE voice_session
          SET left_at = now()
          WHERE guild_id = $1 AND user_id = $2 AND left_at IS NULL
        `,
        [guildId, userId]
      );
    }

    if (newState.channelId && !(await isChannelIgnored(guildId, newState.channelId))) {
      await pool.query(
        `
          INSERT INTO voice_session (guild_id, user_id, channel_id)
          VALUES ($1, $2, $3)
        `,
        [guildId, userId, newState.channelId]
      );
    }
  });
};