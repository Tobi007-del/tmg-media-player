import { TimeConfig } from "./types";
import { KEYS_WHITELIST } from "@plugs/settings/keys/build";

export const TIME_BUILD: Partial<TimeConfig> & { whitelist: string[] } = {
  min: 0,
  skip: 10,
  mode: "elapsed",
  format: "digital",
  autoCap: 0.25,
  whitelist: ["settings.time.min", "settings.time.max", "media.settings.minTimePlayed"],
};

export const TIME_KEYS_WHITELIST = "123456789".split("");

KEYS_WHITELIST.push(...TIME_KEYS_WHITELIST);
