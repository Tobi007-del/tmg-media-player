import type { SettingsMenuItem } from "@menus/types";
import type { PanelPlug } from "@plugs/settings/panel";

export const getSettingsPanelMenu = (plug: PanelPlug): SettingsMenuItem => ({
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
          id: "panel",
          label: "Settings panel",
          widget: "group",
          value: "On",
          items: [
            {
              id: "panelMenu",
              label: "Settings menu",
              widget: "group",
              value: () => (plug.config.menu.actionable ? "On" : "Off"),
              configPaths: ["settings.panel.menu.actionable"],
              items: [
                { id: "panelMenuShowMore", label: "Show more", widget: "toggle", value: () => plug.config.menu.showMore, onChange: (val: boolean) => (plug.config.menu.showMore = val), configPaths: ["settings.panel.menu.showMore"], title: "Show the Show more button in the settings menu" },
                { id: "panelMenuActionable", label: "Action toggle", widget: "toggle", value: () => plug.config.menu.actionable, onChange: (val: boolean) => (plug.config.menu.actionable = val), configPaths: ["settings.panel.menu.actionable"], title: "Allow the settings action to toggle the settings menu" },
              ],
            },
            { id: "panelAutoPause", label: "Auto-pause on open", widget: "toggle", value: () => plug.config.autoPause, onChange: (val: boolean) => (plug.config.autoPause = val), configPaths: ["settings.panel.autoPause"], title: "Automatically pause the media when the settings view is opened" },
          ],
          hidden: { configPaths: ["devMode"], is: () => !plug.ctlr.config.devMode },
        },
      ],
    },
  ],
});

declare module "@defs/registries" {
  interface MenuRegistryMap {
    "settings.panel": typeof getSettingsPanelMenu;
  }
}
