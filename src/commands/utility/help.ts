/**
 * /help command definition module, displays all slash commands and their usage
 * @author Parth Naik
 */

import {
  ChatInputCommandInteraction,
  SlashCommandBuilder,
  EmbedBuilder,
  InteractionContextType,
  MessageFlags,
} from "discord.js";
import { commands } from "../../commands";

export const data = new SlashCommandBuilder()
  .setName("help")
  .setDescription("List commands, or show details for a single one")
  .setContexts(InteractionContextType.Guild)
  .addStringOption((opt) =>
    opt.setName("command").setDescription("Show details for a specific command")
  );


export async function execute(interaction: ChatInputCommandInteraction): Promise<void> {
  const name = interaction.options.getString("command");

  // details for one command
  if (name) {
    const cmd = commands.get(name.replace(/^\//, ""));
    if (!cmd) {
      await interaction.reply({content: `No command named \`${name}\`.`, flags: MessageFlags.Ephemeral});
      return;
    }

    const json = cmd.data.toJSON();
    const options = (json.options ?? []) as { name: string; description: string; required?: boolean }[];
    const usage = options.map((option) => (option.required ? `<${option.name}>` : `[${option.name}]`)).join(" ");

    const embed = new EmbedBuilder()
      .setTitle(`/${json.name}`)
      .setDescription(json.description)
      .addFields({ name: "Usage", value: usage ? `/${json.name} ${usage}` : `/${json.name}` });

    if (options.length) {
      embed.addFields({ name: "Options", value: options.map((option) => `\`${option.name}\` — ${option.description}${option.required ? " (required)" : ""}`).join("\n") });
    }

    await interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
    return;
  }

  // list all commands
  const embed = new EmbedBuilder()
    .setTitle("yap-police commands")
    .setDescription(
      [...commands.values()].map((c) => `**/${c.data.name}** — ${c.data.toJSON().description}`).join("\n")
    );

  await interaction.reply({embeds: [embed], flags: MessageFlags.Ephemeral});
}