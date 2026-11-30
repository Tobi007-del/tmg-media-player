import { DeepPartial } from "sia-reactor";
import type { AdRoll, AdsConfig } from "./types";
import { MEDIA_SETTINGS_BUILD, MEDIA_STATE_BUILD } from "@consts/media";
import { deepClone } from "sia-reactor/utils";

export const AD_ROLL_FORMATTED: unique symbol = Symbol.for("TMG_MEDIA_AD_ROLL_FORMATTED");

export const ADS_BUILD: AdsConfig = {
  rolls: [],
  settings: {
    locale: "en",
    vpaidMode: 2, // INSECURE by default for maximum compatibility
    maxRedirects: 4,
  },
};

export const AD_ROLL_BUILD: DeepPartial<AdRoll> = {
  url: "",
  time: 0,
  badge: "Sponsored",
  played: false,
  media: {
    intent: {
      poster: MEDIA_STATE_BUILD.poster,
      tracks: MEDIA_STATE_BUILD.tracks,
    },
    status: {
      adPoints: [],
    },
    settings: {
      metadata: deepClone(MEDIA_SETTINGS_BUILD.metadata as any),
    },
  },
  toasts: {
    prep: {
      render: "Advertisement break",
      compact: true,
      position: "top-left",
      autoClose: 5000,
      tag: "tmg-adpr",
    },
    meta: {
      position: "bottom-left",
      autoClose: false,
    },
    skip: {
      compact: true,
      position: "bottom-right",
      autoClose: false,
    },
  },
};
