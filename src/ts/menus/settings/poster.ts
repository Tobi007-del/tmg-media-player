import type { SettingsMenuItem } from "@menus/types";
import type { PosterPlug } from "@plugs/settings/poster";

export const getSettingsPosterMenu = (plug: PosterPlug): SettingsMenuItem => ({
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
          id: "poster",
          label: "Media poster",
          widget: "group",
          value: () => (plug.state.visible && plug.media.state.poster ? "On" : "Off"),
          onWire: (syncUI, signal) => plug.state.on("visible", syncUI, { signal }),
          mediaPaths: ["state.poster"],
          items: [
            { id: "posterEager", label: "Eager visibility", widget: "toggle", value: () => plug.settings.poster.eager, onChange: (val: boolean) => (plug.settings.poster.eager = val), configPaths: ["settings.poster.eager"], title: "If not eager, the poster hides when playback starts or time changes, and doesn't come back at the end." },
            { id: "posterAutoCaptureFrame", label: "Auto-capture frame", widget: "toggle", value: () => plug.settings.poster.autoCapture, onChange: (val: boolean) => (plug.settings.poster.autoCapture = val), configPaths: ["settings.poster.autoCapture"], title: "Automatically capture a poster frame from the video if none is provided" },
          ],
        },
      ],
    },
  ],
});

declare module "@defs/registries" {
  interface MenuRegistryMap {
    "settings.poster": typeof getSettingsPosterMenu;
  }
}
