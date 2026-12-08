/**
 * /callout command definition module, calls a user out on demand
 * @author Parth Naik
 */

import {
  ChatInputCommandInteraction,
  SlashCommandBuilder,
  EmbedBuilder,
  InteractionContextType,
} from "discord.js";

export const data = new SlashCommandBuilder()
  .setName(("touch_grass"))
  .setDescription("Call out a user for a custom reason")
  .setContexts(InteractionContextType.Guild)
  .addUserOption((option) => 
    option
      .setName("user")
      .setDescription("Who to call out")
      .setRequired(true)
  )
  .addStringOption((option) => 
    option
      .setName("reason")
      .setDescription("Why they are being called out")
      .setMaxLength(300)
      .setRequired(true),  
  );


export async function execute(interaction: ChatInputCommandInteraction): Promise<void> {
  const guild = interaction.guild;
  const channel = interaction.channel;

  if (!guild || !channel?.isSendable()) 
    return;

  const target = interaction.options.getUser("user", true);
  const reason = interaction.options.getString("reason", true);

  const embed = new EmbedBuilder()
    .setTitle("Callout")
    .setDescription(
      `
        <@${interaction.user.id}> called <@${target.id}> out\n
      `
    )
    .setColor(0xe74c3c)
    .setTimestamp();
  
    await interaction.reply({
      content: `Called out <@${target.id}> in this channel.\n**Reason:** ${reason}`,
      allowedMentions: {users: [target.id]},
    });
};