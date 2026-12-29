import { GAME, selectedGame } from "../../game/selection.js";
import { Module } from "@nestjs/common";
import { EventBusModule } from "../event-bus/event-bus.module.js";
import { PlayerProfilerService } from "./player-profiler.service.js";

@Module({
  imports: [EventBusModule],
  providers: [PlayerProfilerService, { provide: GAME, useFactory: () => selectedGame() }],
  exports: [PlayerProfilerService],
})
export class ProfilerModule {}
