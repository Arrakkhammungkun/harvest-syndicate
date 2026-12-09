import type { GameModule, JobDef, MessageDef } from "./module.js";

const modules: GameModule[] = [];

export function registerModule(m: GameModule) {
  if (modules.some((x) => x.id === m.id)) throw new Error(`duplicate module id: ${m.id}`);
  for (const msg of m.messages ?? []) {
    if (!msg.name.startsWith(`${m.id}.`)) throw new Error(`message "${msg.name}" must start with "${m.id}."`);
  }
  modules.push(m);
}

export const allModules = (): readonly GameModule[] => modules;
export const allMessages = (): MessageDef[] => modules.flatMap((m) => m.messages ?? []);
export const allJobs = (): JobDef[] => modules.flatMap((m) => m.jobs ?? []);
