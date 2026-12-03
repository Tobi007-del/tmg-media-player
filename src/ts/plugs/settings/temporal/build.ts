import { DeepPartial } from "sia-reactor";
import { TemporalConfig } from "./types";
import { TemporalConsoleConfig } from "sia-reactor/adapters/vanilla";

export const TEMPORAL_CONSOLE_BUILD: Partial<TemporalConsoleConfig> = {
  devOnly: false,
  startOpen: true,
};

export const TEMPORAL_BUILD: DeepPartial<TemporalConfig> = {
  module: {
    whitelist: {
      media: ["intent"], // for undoing actions while "state" for reliving time itself
      config: [],
    },
    blacklist: {
      media: ["intent.paused"],
    },
    mirrorReads: true,
    mirrorWrites: true,
  },
  consoles: {
    disabled: true,
    main: TEMPORAL_CONSOLE_BUILD,
    ai: TEMPORAL_CONSOLE_BUILD,
  },
  persist: false,
};

export const TEMPORAL_DOCKLIST: string[] = [];
