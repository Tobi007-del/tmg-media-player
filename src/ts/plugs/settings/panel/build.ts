import { DeepPartial } from "sia-reactor";
import type { PanelConfig, PanelMenuConfig } from "./types";
import { ZENLIST } from "@consts/config";
import { OVERLAY_WHITELIST } from "@plugs/settings/overlay/build";

export const PANEL_MENU_BUILD: DeepPartial<PanelMenuConfig> = {
  showMore: true,
  actionable: true,
  blacklist: [],
};

export const PANEL_BUILD: DeepPartial<PanelConfig> = {
  menu: PANEL_MENU_BUILD,
  autoPause: true,
};

export * from "./html";

ZENLIST.push("moreSettings");
OVERLAY_WHITELIST.push("moreSettings", "menuSettings");
