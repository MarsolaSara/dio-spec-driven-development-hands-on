import { readFileSync } from "node:fs";
import { parseFita } from "./playthrough-runner.js";

export const GAME = Symbol("game");
export type GameSlug = "super-mario-world" | "sonic-the-hedgehog";

function option(args: string[], key: string): string | undefined {
  return args.find(a => a.startsWith(key + "=") || a.startsWith("--" + key + "="))
    ?.split("=").slice(1).join("=");
}

export function selectedGame(args = process.argv.slice(2)): GameSlug {
  const slug = option(args, "game") ?? "super-mario-world";
  if (slug === "super-mario-world" || slug === "sonic-the-hedgehog") return slug;
  throw new Error("game inválido. Use super-mario-world ou sonic-the-hedgehog.");
}

export function demoOptions(args: string[]) {
  const game = selectedGame(args);
  const name = option(args, "fita") ?? "casual";
  if (!["casual", "speedrunner", "completionist"].includes(name)) {
    throw new Error("fita inválida. Use casual, completionist ou speedrunner.");
  }
  const speed = Number(option(args, "speed") ?? "1");
  if (!Number.isFinite(speed) || speed < 0) throw new Error("speed inválido");
  const folder = game === "super-mario-world" ? "" : game + "/";
  const url = new URL(`./fitas/${folder}${name}.json`, import.meta.url);
  const fita = parseFita(readFileSync(url, "utf8"));
  return { game, name, speed, fita };
}
