import { DeepPartial } from "sia-reactor";
import { PlaylistConfig, PlayItemConfig } from "./types";
import { MEDIA_ITEM_BUILD } from "@consts/media";
import { TEMPORAL_BUILD } from "@plugs/settings/temporal/build";
import { isObj } from "@utils/obj";

export const PLAYLIST_ITEM_FORMATTED: unique symbol = Symbol.for("TMG_MEDIA_PLAYLIST_ITEM_FORMATTED");

export const PLAYLIST_BUILD: DeepPartial<PlaylistConfig> = {
  allowOverride: {
    add: false,
    edit: false,
    move: true,
    remove: false,
  },
  content: null,
};

export const PLAYLIST_ITEM_BUILD: DeepPartial<PlayItemConfig> = {
  media: MEDIA_ITEM_BUILD as any,
  settings: {
    time: {
      min: 0,
      max: undefined,
      start: 0,
      end: undefined,
    },
    controlPanel: {
      timeline: {
        previews: false,
        marks: [],
      },
    },
  },
  ads: {
    rolls: [],
  },
}; // for a playlist

isObj<Record<string, string[]>>(TEMPORAL_BUILD.module!.whitelist) && TEMPORAL_BUILD.module!.whitelist.config.push("playlist.content");
