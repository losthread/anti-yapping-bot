-- server settings
CREATE TABLE IF NOT EXISTS guild_config (
  guild_id TEXT PRIMARY KEY,
  channel_id TEXT,
  mode TEXT NOT NULL DEFAULT 'public' CHECK (mode IN ('public', 'dm')),
  default_limit_sec INT DEFAULT 7200,
  default_message_limit INT DEFAULT 10,
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  timezone TEXT NOT NULL DEFAULT 'UTC',
  dnd_start TIME DEFAULT '23:00',
  dnd_end TIME DEFAULT '08:00'
);

-- per-user settings in a server (override the guild config settings)
CREATE TABLE IF NOT EXISTS member_config (
  guild_id TEXT NOT NULL REFERENCES guild_config(guild_id) ON DELETE CASCADE,
  user_id TEXT NOT NULL,
  limit_sec INT,
  message_limit INT,
  mute BOOLEAN NOT NULL DEFAULT FALSE, -- lets users block DMs or not
  snooze_until TIMESTAMPTZ,
  timezone TEXT,
  last_callout_at TIMESTAMPTZ,      -- last message callout time
  last_callout_count INT DEFAULT 0, -- message count at last message callout
  last_vc_at TIMESTAMPTZ,           -- last VC callout time
  last_vc_count INT DEFAULT 0,      -- VC seconds at last VC callout
  PRIMARY KEY (guild_id, user_id)
);

-- VC sessions
CREATE TABLE IF NOT EXISTS voice_session (
  voice_session_id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  guild_id TEXT NOT NULL REFERENCES guild_config(guild_id) ON DELETE CASCADE,
  user_id TEXT NOT NULL,
  channel_id TEXT, -- tells which vc the user joined
  joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  left_at TIMESTAMPTZ,
  duration_sec INT GENERATED ALWAYS AS (EXTRACT(EPOCH FROM (left_at - joined_at))::INT) STORED
);

-- daily messages counter
CREATE TABLE IF NOT EXISTS messages (
  guild_id TEXT NOT NULL REFERENCES guild_config(guild_id) ON DELETE CASCADE,
  user_id TEXT NOT NULL,
  day DATE NOT NULL,
  msg_count INT NOT NULL DEFAULT 0,
  PRIMARY KEY (guild_id, user_id, day)
);

-- exclusions for /ignore
CREATE TABLE IF NOT EXISTS ignore (
  guild_id TEXT NOT NULL REFERENCES guild_config(guild_id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('channel', 'role', 'member')),
  target_id TEXT NOT NULL,
  PRIMARY KEY (guild_id, type, target_id)
);

-- callout history
CREATE TABLE IF NOT EXISTS callout (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  guild_id TEXT NOT NULL REFERENCES guild_config(guild_id) ON DELETE CASCADE,
  user_id TEXT NOT NULL,
  callout_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  reason TEXT NOT NULL CHECK (reason IN ('messages_over_limit', 'vc_over_limit', 'custom_reason'))
);

-- indexes
CREATE INDEX IF NOT EXISTS idx_voice_session_user ON voice_session (guild_id, user_id, joined_at);
CREATE INDEX IF NOT EXISTS idx_messages_day ON messages (guild_id, day);
CREATE INDEX IF NOT EXISTS idx_callout_user ON callout (guild_id, user_id, callout_at);