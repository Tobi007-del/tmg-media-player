import type { SettingsMenuItem } from "@menus/types";
import type { PersistPlug } from "@plugs/settings/persist";
import { formatUITime } from "@utils/time";
import { PERSIST_MODULE_BUILD } from "sia-reactor/modules";

export const getSettingsPersistMenu = (plug: PersistPlug): SettingsMenuItem => ({
  id: "advanced",
  label: "Advanced",
  icon: "settings",
  widget: "group",
  items: [
    {
      id: "persist",
      label: "Persistence",
      widget: "group",
      value: "On",
      hidden: { configPaths: ["devMode"], is: () => !plug.ctlr.config.devMode },
      items: [
        { id: "persistThrottle", label: "Save throttle", widget: "input", inputs: [{ name: "secs", label: "secs", placeholder: "2.5", helperText: { info: "How often the player saves state changes. Higher numbers = fewer saves but less accurate resumption." }, type: "number", min: "0", step: "any", required: true, value: () => plug.module.config.throttle / 1000 }], resets: () => ({ secs: (plug.ctlr.build.settings.persist.throttle ?? PERSIST_MODULE_BUILD.throttle!) / 1000 }), value: () => formatUITime(plug.module.config.throttle), onChange: (val: Record<string, any>) => (plug.config.throttle = val.secs * 1000), configPaths: ["settings.persist.throttle"] },
        { id: "persistStrict", label: "Save on page hide", widget: "toggle", value: () => plug.module.config.strict, onChange: (val: boolean) => (plug.config.strict = val), configPaths: ["settings.persist.strict"], title: "Save immediately before page hides for accurate resumption, may restore cleared data." },
        {
          id: "persistClearStorage",
          label: "Clear storage",
          widget: "button",
          title: "Permanently wipe all saved player settings and state from your storage",
          onClick: async () => {
            if (!(await t007.confirm?.("Are you sure you want to clear all saved data? This cannot be undone.", { id: `${plug.ctlr.config.id}-clear-dialog`, rootElement: plug.media.container, confirmText: "Proceed" }))) return;
            const typed = await t007.prompt("This permanently deletes all saved settings, preferences and state from your storage. It cannot be undone.", "", { id: `${plug.ctlr.config.id}-clear-prompt`, rootElement: plug.media.container, confirmText: "Clear", placeholder: plug.config.clearConfirm, label: "Confirmation", required: true, pattern: plug.config.clearConfirm });
            if (typed?.trim() === plug.config.clearConfirm) await plug.ctlr.toast?.promise(Promise.resolve(plug.module.clear()), { pending: "Clearing storage...", success: { render: "Storage cleared successfully!", autoClose: 10000, actions: { "Restart now": () => (plug.module.clear(), window.location.reload()) } }, error: "Failed to clear storage.", tag: "tmg-prst", signal: plug.signal } as any);
          },
        },
      ],
    },
  ],
});

declare module "@defs/registries" {
  interface MenuRegistryMap {
    "settings.persist": typeof getSettingsPersistMenu;
  }
}
