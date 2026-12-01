import type { SettingsMenuItem } from "@menus/types";
import type { FramePlug } from "@plugs/settings/frame";
import { getToastMenuInputs, getToastMenuResets, syncToastConfig } from "./toasts";

export const getSettingsFrameMenu = (plug: FramePlug): SettingsMenuItem => ({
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
          id: "frameCapture",
          label: "Frame capture",
          widget: "group",
          value: () => (plug.config.disabled ? "Off" : "On"),
          configPaths: ["settings.frame.disabled"],
          items: [
            { id: "frameDisabled", label: "Disable", widget: "toggle", value: () => plug.config.disabled, onChange: (val: boolean) => (plug.config.disabled = val), configPaths: ["settings.frame.disabled"] },
            { id: "frameCaptureToast", label: "Notification", widget: "input", value: "On", inputs: getToastMenuInputs(plug.config.toast, ["type", "compact"]), resets: () => getToastMenuResets(plug.ctlr.build.settings.frame.toast, ["type", "compact"]), onChange: (val: any) => syncToastConfig(val, plug.config.toast), configPaths: ["settings.frame.toast"] },
          ],
        },
      ],
    },
  ],
});

declare module "@defs/registries" {
  interface MenuRegistryMap {
    "settings.frame": typeof getSettingsFrameMenu;
  }
}
