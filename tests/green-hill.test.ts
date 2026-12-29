import "reflect-metadata";
import { Test } from "@nestjs/testing";
import { expect, it } from "vitest";
import { AppModule } from "../src/app.module.js";
import { EventBusService } from "../src/application/event-bus/event-bus.service.js";
import { GAME_TOPIC } from "../src/domain/events/game-events.js";
import { EventBusDouble } from "./helpers/event-bus-double.js";

it("infere só no quinto evento mesmo após o init do Nest", async () => {
  const bus = new EventBusDouble();
  const app = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(EventBusService).useValue(bus).compile();
  await app.init();
  const times: number[] = [];
  bus.subscribe(GAME_TOPIC.profileChanged, e => times.push(e.ts));
  for (let ts = 1; ts <= 5; ts++) {
    bus.publish({ type: GAME_TOPIC.inventoryOpened, sessionId: "test", ts, data: { reason: "check" } });
  }
  await app.close();
  expect(times).toEqual([5]);
});

import { loadKnowledge } from "../src/infrastructure/knowledge/knowledge-loader.js";
import { emptyWorldState, observeWorld, progressionRecommendation } from "../src/domain/progression/progression-rules.js";

it("distingue o saldo atual, o fim da janela e o ato do chefe", () => {
  const index = loadKnowledge("sonic-the-hedgehog");
  let state = emptyWorldState("demo", "completionist");
  function send(type: string, data: { level?: string; rings?: number; reason?: string }) {
    state = observeWorld(state, { type, data, ts: 0 });
    return progressionRecommendation(index, state)?.message;
  }
  const check = (rings: number) => send(GAME_TOPIC.inventoryOpened, { reason: "check", rings });
  expect(send(GAME_TOPIC.levelStarted, {level: "green-hill-2"})).toContain("50");
  expect(check(49)).toContain("Falta 1 anel");
  expect(check(50)).toContain("salte");
  expect(check(51)).toContain("salte");
  expect(check(0)).toContain("Faltam 50");
  expect(check(-1)).not.toContain("Faltam");
  expect(send(GAME_TOPIC.levelCompleted, {level: "green-hill-2"})).toBeUndefined();
  expect(send(GAME_TOPIC.levelStarted, {level: "green-hill-3"})).toContain("Robotnik");
  expect(check(50)).not.toContain("gigante");
  expect(send(GAME_TOPIC.levelStarted, {level: "unknown"})).toBeUndefined();
});

import { statSync } from "node:fs";
import { demoOptions } from "../src/game/selection.js";
import { runPlaythrough } from "../src/game/playthrough-runner.js";
import { PlayerProfilerService } from "../src/application/profiler/player-profiler.service.js";
import { ProgressionAdvisorService } from "../src/application/advisor/progression-advisor.service.js";

it("preserva o padrão e rejeita parâmetros fora da lista antes do broker", () => {
  expect(demoOptions([]).game).toBe("super-mario-world");
  for (const bad of ["game=../", "--fita=../casual", "speed=-1", "speed=NaN"]) {
    expect(() => demoOptions([bad])).toThrow();
  }
});

it.each([
  ["casual", "Robotnik"],
  ["completionist", "salte no anel gigante"],
  ["speedrunner", "sem saltar"],
] as const)("executa a fita %s com a wiki do Sonic", async (name, expected) => {
  const { game, fita } = demoOptions(["game=sonic-the-hedgehog", "fita=" + name]);
  const bus = new EventBusDouble();
  new PlayerProfilerService(bus, game);
  new ProgressionAdvisorService(bus, loadKnowledge(game));
  const tips: string[] = [];
  const paths: string[] = [];
  const profiles: string[] = [];
  bus.subscribe(GAME_TOPIC.profileChanged, e => profiles.push(e.data.game + "/" + e.data.profile));
  bus.subscribe(GAME_TOPIC.recommendations, e => {
    paths.push(e.data.evidence.wikiPage);
    if (e.data.profile === name) tips.push(e.data.message);
  });
  await runPlaythrough(fita, bus, { speed: 0 });
  expect(profiles.at(-1)).toBe(game + "/" + name);
  expect(tips.at(-1)).toContain(expected);
  for (const path of paths) {
    expect(path.startsWith("openwiki/" + game + "/")).toBe(true);
    expect(statSync(path).size).toBeGreaterThan(0);
  }
});

it("não carrega o saldo para o próximo ato elegível", () => {
  const index = loadKnowledge("sonic-the-hedgehog");
  const state = emptyWorldState("troca", "completionist");
  const first = observeWorld(state, {
    type: GAME_TOPIC.levelStarted, ts: 1, data: { level: "green-hill-1" },
  });
  const full = observeWorld(first, {
    type: GAME_TOPIC.inventoryOpened, ts: 2, data: { reason: "check", rings: 50 },
  });
  expect(progressionRecommendation(index, full)?.message).toContain("salte");
  const second = observeWorld(full, {
    type: GAME_TOPIC.levelStarted, ts: 3, data: { level: "green-hill-2" },
  });
  const tip = progressionRecommendation(index, second)?.message;
  expect(tip).toContain("50");
  expect(tip).not.toMatch(/salte|Falta/);
});
