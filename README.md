# yap-police

A discord bot to call you out for yapping too much, and remind you that you actually have a life outside Discord. Touch grass or get back to work.

## Privacy

Yap Police tracks activity to calculate server stats and trigger callouts. It stores

- Discord server and user IDs
- Daily message counts, not message text
- Voice channel session start and end times, used to calculate time in voice
- Server and member settings, such as limits, callout preferences, and snooze times
- Callout history, including the target, time, and reason category

It DOES NOT READ message text, message attachments, or online status to count messages and voice time.
Callouts posted in a server channel are visible to people who can view that channel. /reset clears message and voice stats for a selected user or everyone in the server. It does not clear settings or callout history.

## Installation

1. [Add Yap Police to your server](https://discord.com/oauth2/authorize?client_id=1578398109548023898).
2. Choose the server where you want to add it
3. Review the requested access, then select **Authorize**.
4. Run `/config` to set the bot settings for the server.

## Usage

| Command | Args | Does |
| --- | --- | --- |
| /hi | | Introduce itself |
| /privacy | - | Explain all metrics the bot tracks |
| /help | [command] (optional) | List commands, or detail one |
| /config | [channel] [mode] [voice_limit] [message_limit] [enabled] | Admin sets callout channel, public/DM, default limits, on/off |
| /stats | [user] | Stats for you or target |
| /leaderboard | - | Top 5 yappers per day |
| /reset | [user] | Wipe stats for one or all users (for mods) |
| /touchgrass | [user] | Callout ping to you or target |
| /snooze | <1-23h/today> | Pause your nags for 1h or rest of day |
| /ignore | <channel/role/member> | Exclude it from counting/callouts |

## Contributions

Contributions are welcome, feel free open an issue or make a PR

### License

MIT
