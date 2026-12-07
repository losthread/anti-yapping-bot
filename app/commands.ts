/**
 * Command loader module: reads 'data' + 'execute' exports from 'app/commands/<category>/*.ts'.
 */

import fs from "node:fs";
import path from "node:path";
import type { ChatInputCommandInteraction, SlashCommandBuilder } from "discord.js";


export type Command = {
  data: Pick<SlashCommandBuilder, "name" | "toJSON">;
  execute: (interaction: ChatInputCommandInteraction) => Promise<void>;
};


// get all command folders from app/commands
export const commands = new Map<string, Command>();
const foldersPath = path.join(__dirname, "commands");
for (const entry of fs.readdirSync(foldersPath, { withFileTypes: true })) {
  if (!entry.isDirectory()) continue;

  // get all command files from those folders
  const commandsPath = path.join(foldersPath, entry.name);
  const files = fs
    .readdirSync(commandsPath)
    .filter((file) => file.endsWith(".ts") && !file.endsWith(".d.ts")); // welp, avoid importing macOS .DS_Store

  for (const file of files) {
    const filePath = path.join(commandsPath, file);
    const command = require(filePath) as Partial<Command>;
    if (command.data && command.execute) {
      commands.set(command.data.name, command as Command);
    } 
    else {
      console.warn(`[WARNING] ${filePath} is missing "data" or "execute".`);
    }
  }
}