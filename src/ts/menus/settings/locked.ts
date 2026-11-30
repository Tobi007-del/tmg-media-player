import type { SettingsMenuItem } from "@menus/types";
import type { LockedPlug } from "@plugs/settings/locked";

export const getSettingsLockedMenu = (plug: LockedPlug): SettingsMenuItem => ({
  id: "advanced",
  label: "Advanced",
  icon: "settings",
  widget: "group",
  items: [{ id: "interaction", label: "Interaction", widget: "group", value: "On", items: [{ id: "locked", label: "Screen lock", widget: "group", value: () => (plug.config.disabled ? "Off" : "On"), configPaths: ["settings.locked.disabled"], tipHTML: "Locking the screen prevents accidental touches from pausing or seeking", items: [{ id: "lockedDisabled", label: "Disable", widget: "toggle", value: () => plug.config.disabled, onChange: (val: boolean) => (plug.config.disabled = val), configPaths: ["settings.locked.disabled"] }] }] }],
});

declare module "@defs/registries" {
  interface MenuRegistryMap {
    "settings.locked": typeof getSettingsLockedMenu;
  }
}

