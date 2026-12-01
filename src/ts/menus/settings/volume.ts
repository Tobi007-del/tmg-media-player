import type { SettingsMenuItem } from "@menus/types";
import type { VolumePlug } from "@plugs/settings/volume";
import { fanout } from "sia-reactor/utils";
import { isDef } from "@utils/obj";

export const getSettingsVolumeMenu = (plug: VolumePlug): SettingsMenuItem => ({
  id: "advanced",
  label: "Advanced",
  icon: "settings",
  widget: "group",
  items: [{ id: "limits", label: "Limits", badge: { label: "beta" }, widget: "group", hidden: { configPaths: ["devMode"], is: () => !plug.ctlr.config.devMode }, value: "On", items: [{ id: "volumeLimits", label: "Volume", widget: "limits", configPaths: ["settings.volume.skip", "settings.volume.min", "settings.volume.max"], value: ({ min, max, skip } = plug.config) => [isDef(min) && `≥ ${min}`, isDef(max) && `≤ ${max}`, isDef(skip) && `± ${skip}`].filter(Boolean).join(" • "), limits: () => [{ name: "volume", label: "Clamp bounds", min: plug.config.min, max: plug.config.max, step: plug.config.skip }], resets: () => ({ volume_min: plug.ctlr.build.settings.volume.min, volume_max: plug.ctlr.build.settings.volume.max, volume_step: plug.ctlr.build.settings.volume.skip }), onChange: (val: Record<string, number>) => fanout(plug.config, { min: val.volume_min, max: val.volume_max, skip: val.volume_step }) }] }],
});

declare module "@defs/registries" {
  interface MenuRegistryMap {
    "settings.volume": typeof getSettingsVolumeMenu;
  }
}

