import type { SettingsMenuItem } from "@menus/types";
import type { BrightnessPlug } from "@plugs/settings/brightness";
import { fanout } from "sia-reactor/utils";
import { isDef } from "@utils/obj";

export const getSettingsBrightnessMenu = (plug: BrightnessPlug): SettingsMenuItem => ({
  id: "advanced",
  label: "Advanced",
  icon: "settings",
  widget: "group",
  items: [{ id: "limits", label: "Limits", badge: { label: "beta" }, widget: "group", hidden: { configPaths: ["devMode"], is: () => !plug.ctlr.config.devMode }, value: "On", items: [{ id: "brightnessLimits", label: "Brightness", widget: "limits", configPaths: ["settings.brightness.min", "settings.brightness.max", "settings.brightness.skip"], value: ({ min, max, skip } = plug.config) => [isDef(min) && `≥ ${min}`, isDef(max) && `≤ ${max}`, isDef(skip) && `± ${skip}`].filter(Boolean).join(" • "), limits: () => [{ name: "brightness", label: "Clamp bounds", min: plug.config.min, max: plug.config.max, step: plug.config.skip }], resets: () => ({ brightness_min: plug.ctlr.build.settings.brightness.min, brightness_max: plug.ctlr.build.settings.brightness.max, brightness_step: plug.ctlr.build.settings.brightness.skip }), onChange: (val: Record<string, number>) => fanout(plug.config, { min: val.brightness_min, max: val.brightness_max, skip: val.brightness_step }) }] }],
});

declare module "@defs/registries" {
  interface MenuRegistryMap {
    "settings.brightness": typeof getSettingsBrightnessMenu;
  }
}

