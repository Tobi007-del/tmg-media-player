import type { SettingsMenuItem } from "@menus/types";
import type { OverlayPlug } from "@plugs/settings/overlay";
import { formatUITime } from "@utils/time";
import { getUIOpt } from "@utils/obj";

export const getSettingsOverlayMenu = (plug: OverlayPlug): SettingsMenuItem => ({
  id: "advanced",
  label: "Advanced",
  icon: "settings",
  widget: "group",
  items: [
    {
      id: "interface",
      label: "Interface",
      widget: "group",
      value: "On",
      items: [
        {
          id: "overlayConfig",
          label: "Media overlay",
          widget: "group",
          value: () => (plug.config.autoHide && plug.config.behavior.value !== "hidden" && plug.config.curtain.value !== "none" ? "On" : "Off"),
          configPaths: ["settings.overlay.behavior.value", "settings.overlay.autoHide", "settings.overlay.curtain.value"],
          items: [
            { id: "overlayBehavior", label: "Behavior", widget: "select", value: () => getUIOpt(plug.config.behavior.options, plug.config.behavior.value), options: () => plug.config.behavior.options!, onChange: (val: string) => (plug.config.behavior.value = val as any), configPaths: ["settings.overlay.behavior.value"] },
            { id: "overlayAutoHide", label: "Auto-hide", widget: "input", inputs: [{ name: "secs", label: "secs", placeholder: "2.5", type: "number", min: "0", step: "any", required: true, value: () => plug.config.autoHide / 1000 }], resets: () => ({ secs: plug.ctlr.build.settings.overlay.autoHide / 1000 }), value: () => formatUITime(plug.config.autoHide), onChange: (val: Record<string, any>) => (plug.config.autoHide = val.secs * 1000), configPaths: ["settings.overlay.autoHide"] },
            { id: "overlayCurtain", label: "Curtain type", widget: "select", value: () => getUIOpt(plug.config.curtain.options, plug.config.curtain.value), options: () => plug.config.curtain.options!, onChange: (val: string) => (plug.config.curtain.value = val as any), configPaths: ["settings.overlay.curtain.value"] },
          ],
        },
      ],
    },
  ],
});

declare module "@defs/registries" {
  interface MenuRegistryMap {
    "settings.overlay": typeof getSettingsOverlayMenu;
  }
}
