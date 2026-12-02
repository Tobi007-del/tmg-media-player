import type { SettingsMenuItem } from "@menus/types";
import type { ModesPlug } from "@plugs/settings/modes";
import { getUIOpt, parseUIOpt, resolveVal } from "@utils/obj";
import { globalState } from "@tools/runtime";
import { formatMenuPx } from "@utils/str";
import { safeNum } from "@utils/num";
import { getClientWH } from "@utils/dom";
import { UITuple } from "@defs/UIOptions";
import { transaction } from "sia-reactor/modules";

export const getSettingsModesMenu = (plug: ModesPlug): SettingsMenuItem => ({
  id: "advanced",
  label: "Advanced",
  icon: "settings",
  widget: "group",
  items: [
    {
      id: "modes",
      label: "Modes",
      widget: "group",
      value: () => (plug.config.fullscreen.disabled && plug.config.pictureInPicture.disabled && plug.config.theater.disabled && plug.config.miniplayer.disabled ? "Off" : "On"),
      configPaths: ["settings.modes.fullscreen.disabled", "settings.modes.pictureInPicture.disabled", "settings.modes.theater.disabled", "settings.modes.miniplayer.disabled"],
      items: [
        {
          id: "modesFullscreen",
          label: "Fullscreen",
          widget: "group",
          value: () => (plug.config.fullscreen.disabled ? "Off" : "On"),
          configPaths: ["settings.modes.fullscreen.disabled"],
          items: [
            { id: "modesFullscreenDisabled", label: "Disable", widget: "toggle", value: () => plug.config.fullscreen.disabled, onChange: (val: boolean) => (plug.config.fullscreen.disabled = val), configPaths: ["settings.modes.fullscreen.disabled"] },
            { id: "modesFullscreenViewport", label: "Viewport (Full window)", widget: "toggle", value: () => plug.config.fullscreen.viewport, disabled: () => plug.config.fullscreen.disabled, onChange: (val: boolean) => (plug.config.fullscreen.viewport = val), configPaths: ["settings.modes.fullscreen.viewport", "settings.modes.fullscreen.disabled"], title: "Fill the browser window instead, useful when the real deal is unavailable or restricted" },
            {
              id: "modesFullscreenOrientation",
              label: "Orientation",
              widget: "group",
              disabled: () => plug.config.fullscreen.disabled,
              value() {
                const sel = this.items![0],
                  opts = sel.widget === "select" ? (resolveVal(sel.options, sel) as UITuple<string>[]) : [];
                return opts.find((o) => o.value === resolveVal(sel.value, sel))?.display || "";
              },
              onWire: (syncUI, signal) => globalState.on("screenOrientation.type", syncUI, { signal }),
              configPaths: ["settings.modes.fullscreen.disabled"],
              mediaPaths: ["state.fullscreenOrientation", "intent.fullscreenOrientation", "state.autoFullscreenOrientation"],
              items: [
                {
                  id: "modesFullscreenOrientationSelect",
                  label: "Options",
                  widget: "select",
                  feature: "fullscreenOrientation",
                  inline: true,
                  value: ({ intent: { fullscreenOrientation: ior }, state: { fullscreenOrientation: or, autoFullscreenOrientation: aor } } = plug.media) => (aor ? "auto" : or && (ior === "landscape" || ior === "portrait") && or.startsWith(ior) ? ior : or),
                  options: (opts = plug.config.fullscreen.orientation.options!) =>
                    opts.map((o, _, __, opt = parseUIOpt(o), d = "", { intent: { fullscreenOrientation: ior }, state: { fullscreenOrientation: or, autoFullscreenOrientation: aor } } = plug.media) => {
                      if (opt.value === "auto" && aor) return opts.find((o, _, __, parsed = parseUIOpt(o)) => parsed.value === or && ((d = parsed.display), true)), { ...opt, display: `${opt.display}${d ? ` (${d})` : ""}` };
                      if (opt.value === false && !or) return opts.find((o, _, __, parsed = parseUIOpt(o)) => parsed.value === globalState.screenOrientation.type && ((d = parsed.display), true)), { ...opt, display: `${opt.display}${d ? ` (${d})` : ""}` };
                      if (or && !aor && ior === opt.value && (opt.value === "landscape" || opt.value === "portrait") && or.startsWith(opt.value)) return opts.find((o, _, __, parsed = parseUIOpt(o)) => parsed.value === or && ((d = parsed.display), true)), { ...opt, display: `${opt.display}${d ? ` (${d})` : ""}` };
                      return opt;
                    }),
                  onChange: (val: string) => (val === "auto" ? (plug.media.intent.autoFullscreenOrientation = true) : (plug.media.intent.fullscreenOrientation = val as typeof plug.media.intent.fullscreenOrientation)),
                  onWire: (syncUI, signal) => globalState.on("screenOrientation.type", syncUI, { signal }),
                  mediaPaths: ["state.fullscreenOrientation", "intent.fullscreenOrientation", "state.autoFullscreenOrientation"],
                },
                { id: "modesFullscreenAllowMediaOverride", label: "Allow media override", widget: "toggle", value: () => plug.config.fullscreen.orientation.allowMediaOverride, onChange: (val: boolean) => (plug.config.fullscreen.orientation.allowMediaOverride = val), configPaths: ["settings.modes.fullscreen.orientation.allowMediaOverride"] },
                {
                  id: "modesFullscreenRotation",
                  label: "Rotation toggle",
                  widget: "group",
                  value: () => (plug.config.fullscreen.orientation.rotationToggle.on.value !== false || plug.config.fullscreen.orientation.rotationToggle.off.value !== false ? "On" : "Off"),
                  tipHTML: "Automatically toggle fullscreen when the device is rotated to a specific orientation",
                  configPaths: ["settings.modes.fullscreen.orientation.rotationToggle.on.value", "settings.modes.fullscreen.orientation.rotationToggle.off.value"],
                  items: [
                    { id: "modesFullscreenOnRotate", label: "Auto-enter", widget: "select", value: () => getUIOpt(plug.config.fullscreen.orientation.rotationToggle.on.options, plug.config.fullscreen.orientation.rotationToggle.on.value), options: () => plug.config.fullscreen.orientation.rotationToggle.on.options!, onChange: (val: any) => (plug.config.fullscreen.orientation.rotationToggle.on.value = val), configPaths: ["settings.modes.fullscreen.orientation.rotationToggle.on.value"] },
                    { id: "modesFullscreenOffRotate", label: "Auto-exit", widget: "select", value: () => getUIOpt(plug.config.fullscreen.orientation.rotationToggle.off.options, plug.config.fullscreen.orientation.rotationToggle.off.value), options: () => plug.config.fullscreen.orientation.rotationToggle.off.options!, onChange: (val: any) => (plug.config.fullscreen.orientation.rotationToggle.off.value = val), configPaths: ["settings.modes.fullscreen.orientation.rotationToggle.off.value"] },
                  ],
                },
              ],
            },
          ],
        },
        {
          id: "modesPip",
          label: "Picture in picture",
          widget: "group",
          value: () => (plug.config.pictureInPicture.disabled ? "Off" : "On"),
          configPaths: ["settings.modes.pictureInPicture.disabled"],
          items: [
            { id: "modesPipDisabled", label: "Disable", widget: "toggle", value: () => plug.config.pictureInPicture.disabled, onChange: (val: boolean) => (plug.config.pictureInPicture.disabled = val), configPaths: ["settings.modes.pictureInPicture.disabled"] },
            {
              id: "modesPipFloating",
              label: "Floating player",
              widget: "group",
              disabled: () => plug.config.pictureInPicture.disabled,
              configPaths: ["settings.modes.pictureInPicture.disabled"],
              badge: { label: "new" },
              items: [
                { id: "modesPipFloatingDisabled", label: "Disable", widget: "toggle", value: () => plug.config.pictureInPicture.floating.disabled, onChange: (val: boolean) => (plug.config.pictureInPicture.floating.disabled = val), configPaths: ["settings.modes.pictureInPicture.floating.disabled"], title: "The floating player allows keeping the custom player UI in the Picture-in-Picture window" },
                { id: "modesPipFloatingDisallowReturn", label: "Disallow return to opener", widget: "toggle", value: () => plug.config.pictureInPicture.floating.disallowReturnToOpener, disabled: () => plug.config.pictureInPicture.floating.disabled, onChange: (val: boolean) => (plug.config.pictureInPicture.floating.disallowReturnToOpener = val), configPaths: ["settings.modes.pictureInPicture.floating.disallowReturnToOpener", "settings.modes.pictureInPicture.floating.disabled"], title: "Hide the 'Back to tab' button in the floating window on next open" },
                { id: "modesPipFloatingPreferInitial", label: "Prefer initial placement", widget: "toggle", value: () => plug.config.pictureInPicture.floating.preferInitialWindowPlacement, disabled: () => plug.config.pictureInPicture.floating.disabled, onChange: (val: boolean) => (plug.config.pictureInPicture.floating.preferInitialWindowPlacement = val), configPaths: ["settings.modes.pictureInPicture.floating.preferInitialWindowPlacement", "settings.modes.pictureInPicture.floating.disabled"], title: "Don't open the floating window in the same screen position & size it was previously closed" },
                {
                  id: "modesPipFloatingSize",
                  label: "Initial size (W x H)",
                  widget: "input",
                  disabled: () => plug.config.pictureInPicture.floating.disabled,
                  inputs: [
                    { name: "w", label: "Width (px)", type: "number", required: true, inline: true, min: "160", max: () => String(globalState.dimensions.window.width), value: () => plug.config.pictureInPicture.floating.width },
                    { name: "h", label: "Height (px)", type: "number", required: true, inline: true, min: "90", max: () => String(globalState.dimensions.window.height), value: () => plug.config.pictureInPicture.floating.height },
                  ],
                  resets: () => ({ w: plug.ctlr.build.settings.modes.pictureInPicture.floating.width, h: plug.ctlr.build.settings.modes.pictureInPicture.floating.height }),
                  value: () => `${formatMenuPx(plug.config.pictureInPicture.floating.width, true)} × ${formatMenuPx(plug.config.pictureInPicture.floating.height, true)}`,
                  onChange: (val: any) => ((plug.config.pictureInPicture.floating.width = val.w), (plug.config.pictureInPicture.floating.height = val.h)),
                  configPaths: ["settings.modes.pictureInPicture.floating.width", "settings.modes.pictureInPicture.floating.height", "settings.modes.pictureInPicture.floating.disabled"],
                },
              ],
            },
          ],
        },
        { id: "modesTheater", label: "Theater", widget: "group", value: () => (plug.config.theater.disabled ? "Off" : "On"), configPaths: ["settings.modes.theater.disabled"], items: [{ id: "modesTheaterDisabled", label: "Disable", widget: "toggle", value: () => plug.config.theater.disabled, onChange: (val: boolean) => (plug.config.theater.disabled = val), configPaths: ["settings.modes.theater.disabled"] }] },
        {
          id: "modesMiniplayer",
          label: "Miniplayer",
          widget: "group",
          value: () => (plug.config.miniplayer.disabled ? "Off" : "On"),
          configPaths: ["settings.modes.miniplayer.disabled"],
          items: [
            { id: "modesMiniplayerDisabled", label: "Disable", widget: "toggle", value: () => plug.config.miniplayer.disabled, onChange: (val: boolean) => (plug.config.miniplayer.disabled = val), configPaths: ["settings.modes.miniplayer.disabled"] },
            { id: "modesMiniplayerLock", label: "Lock to window", widget: "toggle", badge: { label: "new" }, value: () => plug.config.miniplayer.lockToWindow, disabled: () => plug.config.miniplayer.disabled, onChange: (val: boolean) => (plug.config.miniplayer.lockToWindow = val), configPaths: ["settings.modes.miniplayer.lockToWindow", "settings.modes.miniplayer.disabled"], title: "Prevent dragging the miniplayer outside the browser boundaries" },
            {
              id: "modesMiniplayerPos",
              label: "Position (X, Y)",
              widget: "input",
              disabled: () => plug.config.miniplayer.disabled,
              inputs: [
                { name: "x", label: "X (%)", type: "number", required: true, inline: true, min: "0", max: "100", value: () => safeNum(Math.round(parseFloat(plug.settings.css.currentMiniplayerX as string)), 100) },
                { name: "y", label: "Y (%)", type: "number", required: true, inline: true, min: "0", max: "100", value: () => safeNum(Math.round(parseFloat(plug.settings.css.currentMiniplayerY as string)), 100) },
              ],
              resets: (build = plug.ctlr.plug("settings.css")?.build) => ({ x: safeNum(Math.round(parseFloat(String(build?.currentMiniplayerX ?? ""))), 100), y: safeNum(Math.round(parseFloat(String(build?.currentMiniplayerY ?? ""))), 100) }),
              value: () => `${safeNum(Math.round(parseFloat(plug.settings.css.currentMiniplayerX as string)), 100)}%, ${safeNum(Math.round(parseFloat(plug.settings.css.currentMiniplayerY as string)), 100)}%`,
              onChange: (val: any) => transaction(() => ((plug.settings.css.currentMiniplayerX = `${val.x}%`), (plug.settings.css.currentMiniplayerY = `${val.y}%`)), "Miniplayer position update"),
              configPaths: ["settings.css.currentMiniplayerX", "settings.css.currentMiniplayerY", "settings.modes.miniplayer.disabled"],
            },
            {
              id: "modesMiniplayerSize",
              label: "Size (W x H)",
              widget: "input",
              disabled: () => plug.config.miniplayer.disabled,
              inputs: [
                { name: "w", label: "Width (px)", type: "number", inline: true, min: "160", max: () => String(getClientWH(plug.media.container.parentElement).clientWidth), value: (px = parseFloat(plug.settings.css.currentMiniplayerWidth as string)) => (Number.isFinite(px) ? Math.round(px) : "") },
                { name: "h", label: "Height (px)", type: "number", inline: true, min: "90", max: () => String(getClientWH(plug.media.container.parentElement).clientHeight), value: (px = parseFloat(plug.settings.css.currentMiniplayerHeight as string)) => (Number.isFinite(px) ? Math.round(px) : "") },
              ],
              resets: (build = plug.ctlr.plug("settings.css")?.build, w = parseFloat(String(build?.currentMiniplayerWidth ?? "")), h = parseFloat(String(build?.currentMiniplayerHeight ?? ""))) => ({ w: Number.isFinite(w) ? Math.round(w) : "", h: Number.isFinite(h) ? Math.round(h) : "" }),
              value: () => `${formatMenuPx(Math.round(parseFloat(plug.settings.css.currentMiniplayerWidth as string) || plug.media.container.clientWidth), true)} × ${formatMenuPx(Math.round(parseFloat(plug.settings.css.currentMiniplayerHeight as string) || plug.media.container.clientHeight), true)}`,
              onChange: (val: any) => transaction(() => ((plug.settings.css.currentMiniplayerWidth = val.w == null || val.w === "" ? "" : `${val.w}px`), (plug.settings.css.currentMiniplayerHeight = val.h == null || val.h === "" ? "" : `${val.h}px`)), "Miniplayer size update"),
              configPaths: ["settings.css.currentMiniplayerWidth", "settings.css.currentMiniplayerHeight", "settings.modes.miniplayer.disabled"],
            },
            { id: "modesMiniplayerMinWidth", label: "Min window width", widget: "range", value: () => formatMenuPx(plug.config.miniplayer.minWindowWidth, true), disabled: () => plug.config.miniplayer.disabled, range: () => ({ min: 160, max: globalState.dimensions.window.width, step: 10, formatTooltip: formatMenuPx }), onChange: (val: number) => (plug.config.miniplayer.minWindowWidth = val), configPaths: ["settings.modes.miniplayer.minWindowWidth", "settings.modes.miniplayer.disabled"], tipHTML: "The minimum width the browser must be to allow the miniplayer to appear" },
          ],
        },
        {
          id: "modesCast",
          label: "Chromecast",
          widget: "group",
          value: () => (plug.config.cast?.disabled ? "Off" : "On"),
          tipHTML: "Stream media to compatible TVs and devices on your network. Requires a supported browser.",
          configPaths: ["settings.modes.cast.disabled"],
          items: [
            {
              id: "modesCastDisabled",
              label: "Disable",
              widget: "toggle",
              value: () => !!plug.config.cast?.disabled,
              onChange: (val: boolean) => {
                if (plug.config.cast) plug.config.cast.disabled = val;
              },
              configPaths: ["settings.modes.cast.disabled"],
            },
          ],
        },
        {
          id: "modesAirPlay",
          label: "AirPlay",
          widget: "group",
          value: () => (plug.config.airplay?.disabled ? "Off" : "On"),
          tipHTML: "Stream media to an Apple TV, HomePod, or AirPlay-enabled device on your network.",
          configPaths: ["settings.modes.airplay.disabled"],
          items: [
            {
              id: "modesAirPlayDisabled",
              label: "Disable",
              widget: "toggle",
              value: () => !!plug.config.airplay?.disabled,
              onChange: (val: boolean) => {
                if (plug.config.airplay) plug.config.airplay.disabled = val;
              },
              configPaths: ["settings.modes.airplay.disabled"],
            },
          ],
        },
      ],
    },
  ],
});

declare module "@defs/registries" {
  interface MenuRegistryMap {
    "settings.modes": typeof getSettingsModesMenu;
  }
}
