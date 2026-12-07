/**
 * Command definition module, has the business logic for each /hi command
 * @author Parth Naik
 */

import { ChatInputCommandInteraction, SlashCommandBuilder } from "discord.js";

export const data = new SlashCommandBuilder().setName('hi').setDescription('Says hi and introduces itself');

export async function execute(interaction: ChatInputCommandInteraction): Promise<void> {
  await interaction.reply("Hello gng! I am yap-police, a clanker who will punish you for yapping too much on discord.")
}