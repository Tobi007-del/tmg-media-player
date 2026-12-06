import { CTX } from "sia-reactor";
import { PersistConfig } from "./types";

export const PERSIST_BUILD: Partial<PersistConfig> = {
  strict: !CTX.isDevEnv,
  whitelist: {
    config: ["light", "playlist", "settings", "actions", "devMode"],
    media: ["state", "settings"],
  },
  blacklist: {
    config: ["actions.blacklist", "actions.devlist", "settings.persist.adapter"],
    media: ["state.sources", "settings.srcObject", "state.tracks", "state.poster"], // "state.src", "state.paused" (gesture?), "state.fullscreen" (gesture), "state.pictureInPicture" (gesture)
  },
  mirrorReads: true,
  mirrorWrites: true,
  cachePayload: true,
  clearConfirm: "CLEAR DATA",
};
