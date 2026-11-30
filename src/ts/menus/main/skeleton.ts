import type { SettingsMenuItem } from "@menus/types";
import type { SkeletonPlug } from "@plugs/main/skeleton";
import { getUIOpt } from "@utils/obj";

export const getSkeletonMenu = (plug: SkeletonPlug): SettingsMenuItem => ({
  id: "advanced",
  label: "Advanced",
  icon: "settings",
  widget: "group",
  configPaths: ["devMode"],
  items: [
    { id: "interaction", label: "Interaction", widget: "group", value: "On", items: [{ id: "exclusivePlay", label: "Exclusive play", widget: "select", hidden: { configPaths: ["devMode"], is: () => !plug.ctlr.config.devMode }, value: () => getUIOpt(plug.config.exclusivePlay.options, plug.config.exclusivePlay.value), options: () => plug.config.exclusivePlay.options, onChange: (val: any) => (plug.config.exclusivePlay.value = val as typeof plug.config.exclusivePlay.value), tipHTML: "Pause other media players on this page when this starts playing", configPaths: ["skeleton.exclusivePlay.value"] }] },
    { id: "generalDevMode", label: "Developer mode", title: "Enables developer tools, verbose logging, and debug overlays.", widget: "toggle", badge: () => ({ value: !plug.ctlr.config.devMode ? "</>" : "<>" }), value: () => plug.ctlr.config.devMode, onChange: (val: boolean) => (plug.ctlr.config.devMode = val), configPaths: ["devMode"] },
  ],
});

declare module "@defs/registries" {
  interface MenuRegistryMap {
    skeleton: typeof getSkeletonMenu;
  }
}
