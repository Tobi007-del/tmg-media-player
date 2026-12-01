import type { SettingsMenuItem } from "@menus/types";
import type { PlaybackRatePlug } from "@plugs/settings/playbackRate";
import { parseUIOpt, isDef } from "@utils/obj";
import { fanout } from "sia-reactor/utils";
export const getSettingsPlaybackRateMenu = (plug: PlaybackRatePlug): SettingsMenuItem[] => [
  {
    id: "playbackRate",
    label: "Playback speed",
    icon: "playbackRate",
    widget: "group",
    feature: "playbackRate",
    value: () => (plug.media.state.playbackRate === 1 ? "Normal" : `${plug.media.state.playbackRate}x`),
    items: [
      {
        id: "playbackRateSlider",
        label: "Custom",
        widget: "range",
        inline: true,
        range() {
          const divs = [];
          for (let i = Math.ceil(plug.config.min); i <= plug.config.max; i++) divs.push(i);
          return { min: plug.config.min, max: plug.config.max, step: 0.05, formatTooltip: (v: number) => `${v.toFixed(2)}x`, divs };
        },
        value: () => `${plug.media.state.playbackRate}x`,
        onChange: (val: number) => (plug.media.intent.playbackRate = val),
        configPaths: ["settings.playbackRate.min", "settings.playbackRate.max"],
        mediaPaths: ["state.playbackRate"],
      },
      {
        id: "playbackRateSelect",
        label: "Presets",
        widget: "select",
        inline: true,
        options: () => plug.config.options.map((o, _, __, p = parseUIOpt(o)) => ({ value: p.value, display: p.display == "1" ? "Normal" : p.display })),
        value: () => String(plug.media.state.playbackRate),
        onChange: (val: number) => (plug.media.intent.playbackRate = val),
        mediaPaths: ["state.playbackRate"],
      },
    ],
    mediaPaths: ["state.playbackRate"],
  },
  {
    id: "advanced",
    label: "Advanced",
    icon: "settings",
    widget: "group",
    items: [
      {
        id: "limits",
        label: "Limits",
        widget: "group",
        value: "On",
        items: [{ id: "playbackRateLimits", label: "Playback speed", widget: "limits", configPaths: ["settings.playbackRate.min", "settings.playbackRate.max", "settings.playbackRate.skip"], value: ({ min, max, skip } = plug.config) => [isDef(min) && `≥ ${min}`, isDef(max) && `≤ ${max}`, isDef(skip) && `± ${skip}`].filter(Boolean).join(" • "), limits: () => [{ name: "playbackRate", label: "Clamp bounds", min: plug.config.min, max: plug.config.max, step: plug.config.skip }], resets: () => ({ playbackRate_min: plug.ctlr.build.settings.playbackRate.min, playbackRate_max: plug.ctlr.build.settings.playbackRate.max, playbackRate_step: plug.ctlr.build.settings.playbackRate.skip }), onChange: (val: Record<string, number>) => fanout(plug.config, { min: val.playbackRate_min, max: val.playbackRate_max, skip: val.playbackRate_step }) }],
      },
    ],
  },
];

declare module "@defs/registries" {
  interface MenuRegistryMap {
    "settings.playbackRate": typeof getSettingsPlaybackRateMenu;
  }
}
