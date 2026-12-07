/**
 * Command loader: discovers command modules and maps them by name.
 * @author Parth Naik
 */

import { readdirSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import type { ChatInputCommandInteraction, SlashCommandBuilder } from "discord.js";

export type Command = {
  data: Pick<SlashCommandBuilder, "name" | "toJSON">;
  execute: (interaction: ChatInputCommandInteraction) => Promise<void>;
};

export const commands = new Map<string, Command>();

/** Loads every command module under src/commands/<category>/*. */
export async function loadCommands(): Promise<void> {
  const foldersPath = join(import.meta.dirname, "commands");
  for (const entry of readdirSync(foldersPath, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;

    // .ts under tsx, .js when compiled
    const commandsPath = join(foldersPath, entry.name);
    const files = readdirSync(commandsPath).filter(
      (file) => (file.endsWith(".ts") || file.endsWith(".js")) && !file.endsWith(".d.ts")
    );

    for (const file of files) {
      const filePath = join(commandsPath, file);
      const command = (await import(pathToFileURL(filePath).href)) as Partial<Command>;
      if (command.data && command.execute)
        commands.set(command.data.name, command as Command);
      else
        console.warn(`[WARNING] ${filePath} is missing "data" or "execute".`);
    }
  }
}