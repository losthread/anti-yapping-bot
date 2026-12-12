# Yap-Police

A discord bot to call you out for yapping too much, and remind you that you actually have a life outside Discord. Touch grass or get back to work.

![Demo Image](./assets/yap-police.png)

## Privacy

Yap Police tracks activity to calculate server stats and trigger callouts. It stores

- Discord server and user IDs
- Daily message counts, not message text
- Voice channel session start and end times, used to calculate time in voice
- Server and member settings, such as limits, callout preferences, and snooze times
- Callout history, including the target, time, and reason category

It DOES NOT READ message text, message attachments, or online status to count messages and voice time.
Callouts posted in a server channel are visible to people who can view that channel.

## Installation

1. [Add Yap Police to your server](https://discord.com/oauth2/authorize?client_id=1578398109548023898).
2. Choose the server where you want to add it
3. Review the requested access, then select **Authorize**.
4. Run `/config` to set the bot settings for the server.

## Usage

| Command | Args | Does |
| --- | --- | --- |
| `/hi` | — | Introduces the bot |
| `/privacy` | — | Explains what the bot tracks |
| `/help` | `[command]` (optional) | Explains all commands by default or explains one |
| `/config` | `[channel] [mode] [voice_limit] [message_limit] [enabled]` | Admin sets the callout channel, mode, limits, and whether callouts are enabled |
| `/stats` | `[user]` (optional) | Shows your stats default or another user’s |
| `/leaderboard` | — | Shows the top 5 yappers for the day |
| `/reset` | `[user]` (optional) | Admin resets one user’s stats or everyone’s by default |
| `/touch_grass` | `[user] [reason]` | Calls out a user with a custom reason |
| `/snooze` | `hours` (1–24) | Admin snoozes their callouts for the selected number of hours |
| `/ignore add` | `channel` | Admin excludes a channel from tracking |
| `/ignore remove` | `channel` | Admin re-includes an excluded channel |

## Contributions

Contributions are welcome, feel free open an issue or make a PR

### License

MIT
