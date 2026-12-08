/**
 * Callouts: event driven message triggers and hourly VC triggers
 * @author Parth Naik
 */

import type { Client } from "discord.js";
import { pickCallout } from "./callouts";
import { pool } from "./db";

const INTERVAL_MS = 60 * 60 * 1000; // every 1 hr

type Offender = {
  user_id: string;
  value: string; 
  limit: string; 
  count: number;
};


// format seconds into 'Yh Xm'
function format(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}


// local date (YYYY-MM-DD) in a timezone
function localDay(tz: string, d: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(d);
}


// check if time rn (in guild timezone) is within the DND window
function inDnd(config: { timezone: string; dnd_start: string | null; dnd_end: string | null }, now: Date): boolean {
  if (!config.dnd_start || !config.dnd_end)
    return false;

  const current = new Intl.DateTimeFormat("en-GB", {
    timeZone: config.timezone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(now);
  const start = config.dnd_start.slice(0, 5);
  const end = config.dnd_end.slice(0, 5);

  return start <= end ? current >= start && current < end : current >= start || current < end;
}


// retriggers at every multiple of limit like 5,10,15 etc
function crossedThreshold(value: number, limit: number, lastCount: number | null, lastAt: Date | null, tz: string, now: Date): boolean {
  const firedToday = lastAt != null && localDay(tz, lastAt) === localDay(tz, now);
  const prev = firedToday ? lastCount ?? 0 : 0;
  return Math.floor(value / limit) > Math.floor(prev / limit);
}


// sends one callout via DM or configured channel
async function fire_callout(client: Client, guildId: string, config: any, offender: Offender, reason: "messages_over_limit" | "vc_over_limit"): Promise<void> {
  const member = await client.users.fetch(offender.user_id).catch(() => null);
  if (!member)
    return;

  const text = pickCallout(reason, {mention: `<@${offender.user_id}>`, value: offender.value, limit: offender.limit});

  try {
    if (config.mode === "public" && config.channel_id) {
      const channel = await client.channels.fetch(config.channel_id).catch(() => null);
      if (channel?.isSendable())
        await channel.send(text);
      else
        await member.send(text);
    }
    else
      await member.send(text);
  }
  catch (err) {
    console.error(`Callout failed for ${offender.user_id}: `, err);
    return;
  }

  // message and VC callouts track their own thresholds independently
  const atCol = reason === "messages_over_limit" ? "last_callout_at" : "last_vc_at";
  const countCol = reason === "messages_over_limit" ? "last_callout_count" : "last_vc_count";
  await pool.query(
    `
      INSERT INTO member_config (guild_id, user_id, ${atCol}, ${countCol})
      VALUES ($1, $2, now(), $3)
      ON CONFLICT (guild_id, user_id)
      DO UPDATE SET ${atCol} = now(), ${countCol} = $3
    `,
    [guildId, offender.user_id, offender.count]
  );
  await pool.query(
    `INSERT INTO callout (guild_id, user_id, reason) VALUES ($1, $2, $3)`,
    [guildId, offender.user_id, reason]
  );
}


// check one user's message count now and call out if a new threshold is crossed
export async function tryMessageCallout(client: Client, guildId: string, userId: string): Promise<void> {
  const { rows } = await pool.query(
    `
      SELECT msg.msg_count AS value,
        COALESCE(mc.message_limit, g.default_message_limit) AS lim,
        COALESCE(mc.mute, FALSE) AS mute,
          mc.snooze_until, mc.last_callout_at, mc.last_callout_count,
          g.mode, g.channel_id, g.enabled, g.timezone, g.dnd_start, g.dnd_end
      FROM messages msg
      JOIN guild_config g ON g.guild_id = msg.guild_id
      LEFT JOIN member_config mc ON mc.guild_id = msg.guild_id AND mc.user_id = msg.user_id
      WHERE msg.guild_id = $1 AND msg.user_id = $2
        AND msg.day = (now() AT TIME ZONE g.timezone)::date
    `,
    [guildId, userId]
  );
  const r = rows[0];
  if (!r || !r.enabled || r.lim == null || r.mute)
    return;
  if (r.snooze_until && new Date(r.snooze_until) > new Date())
    return;
  if (inDnd(r, new Date()))
    return;
  if (!crossedThreshold(r.value, r.lim, r.last_callout_count, r.last_callout_at ? new Date(r.last_callout_at) : null, r.timezone ?? "UTC", new Date()))
    return;

  await fire_callout(client, guildId, r, {user_id: userId, value: `${r.value}`, limit: `${r.lim}`, count: r.value}, "messages_over_limit");
}


// one nagger pass over every guild only for VC messages are triggered by event only
async function runNagger(client: Client): Promise<void> {
  const now = new Date();

  for (const [, guild] of client.guilds.cache) {
    const {rows: configRows} = await pool.query(
      `
        SELECT guild_id, channel_id, mode, enabled, timezone, dnd_start, dnd_end, default_limit_sec
        FROM guild_config WHERE guild_id = $1
      `,
      [guild.id]
    );
    const config = configRows[0];
    if (!config?.enabled || inDnd(config, now))
      continue;

    // vc limit hit
    const { rows: vcRows } = await pool.query(
      `
        SELECT t.user_id, t.secs AS value,
          COALESCE(mc.limit_sec, $2) AS lim,
          COALESCE(mc.mute, FALSE) AS mute,
          mc.snooze_until, mc.last_vc_at AS last_callout_at, mc.last_vc_count AS last_callout_count
        FROM (
          SELECT vs.user_id,
            COALESCE(SUM(EXTRACT(EPOCH FROM (COALESCE(vs.left_at, now()) - vs.joined_at))), 0)::int AS secs
          FROM voice_session vs
          WHERE vs.guild_id = $1
            AND vs.joined_at >= (((now() AT TIME ZONE $3)::date)::timestamp AT TIME ZONE $3)
            AND NOT EXISTS (
              SELECT 1
              FROM ignore i
              WHERE i.guild_id = vs.guild_id
                AND i.type = 'channel'
                AND i.target_id = vs.channel_id
            )
          GROUP BY vs.user_id
        ) t
        LEFT JOIN member_config mc ON mc.guild_id = $1 AND mc.user_id = t.user_id
        WHERE COALESCE(mc.mute, FALSE) = FALSE
          AND (mc.snooze_until IS NULL OR mc.snooze_until < now())
      `,
      [guild.id, config.default_limit_sec, config.timezone]
    );
    for (const r of vcRows) {
      if (r.lim == null || r.value <= r.lim)
        continue;
      if (!crossedThreshold(r.value, r.lim, r.last_callout_count, r.last_callout_at ? new Date(r.last_callout_at) : null, config.timezone, now))
        continue;
      await fire_callout(client, guild.id, config, {user_id: r.user_id, value: format(r.value), limit: format(r.lim), count: r.value}, "vc_over_limit");
    }
  }
}


// runs one nagger pass now, then every hour
export function startNagger(client: Client): void {
  runNagger(client).catch((err) => console.error("nagger boot pass: ", err));
  setInterval(() => {
    runNagger(client).catch((err) => console.error("nagger: ", err));
  }, INTERVAL_MS);
}
