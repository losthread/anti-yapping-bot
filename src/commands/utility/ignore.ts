/**
 * /ignore command: add or remove channel exclusions.
 * @author Parth Naik
 */

import {
  InteractionContextType,
  MessageFlags,
  PermissionFlagsBits,
  SlashCommandBuilder,
  type ChatInputCommandInteraction,
} from "discord.js";
import { pool } from "../../db";

export const data = new SlashCommandBuilder()
  .setName("ignore")
  .setDescription("Manage channels excluded from tracking")
  .setContexts(InteractionContextType.Guild)
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
  .addSubcommand((subcommand) =>
    subcommand
      .setName("add")
      .setDescription("Exclude a channel")
      .addChannelOption((option) =>
        option
          .setName("channel")
          .setDescription("Channel to exclude")
          .setRequired(true),
      ),
  )
  .addSubcommand((subcommand) =>
    subcommand
      .setName("remove")
      .setDescription("Stop excluding a channel")
      .addChannelOption((option) =>
        option
          .setName("channel")
          .setDescription("Channel to stop excluding")
          .setRequired(true),
      ),
  );

export async function execute(interaction: ChatInputCommandInteraction,): Promise<void> {
  const guildId = interaction.guildId;
  if (!guildId) return;

  if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild)) {
    await interaction.reply({
      content: "You need the Manage Server permission to use this command.",
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  const action = interaction.options.getSubcommand();
  const channel = interaction.options.getChannel("channel", true);

  if (action === "add") {
    const result = await pool.query(
      `
        INSERT INTO ignore (guild_id, type, target_id)
        VALUES ($1, 'channel', $2)
        ON CONFLICT DO NOTHING
        RETURNING target_id
      `,
      [guildId, channel.id],
    );

    await interaction.reply({
      content: result.rowCount ? `Added #${channel.name} to the ignore list.` : `#${channel.name} is already ignored.`,
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  const result = await pool.query(
    `
      DELETE FROM ignore
      WHERE guild_id = $1 AND type = 'channel' AND target_id = $2
      RETURNING target_id
    `,
    [guildId, channel.id],
  );

  await interaction.reply({
    content: result.rowCount ? `Removed #${channel.name} from the ignore list.` : `#${channel.name} wasn't on the ignore list.`,
    flags: MessageFlags.Ephemeral,
  });
}