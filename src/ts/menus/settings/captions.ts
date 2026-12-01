import type { SettingsMenuItem } from "@menus/types";
import type { CaptionsPlug } from "@plugs/settings/captions";
import { getTrackLabel } from "@utils/media";
import { STYLE_PATHS } from "@plugs/settings/captions/build";
import { setPath, getPath, fanout } from "sia-reactor/utils";
import { getUIOpt, isStr, isBool, parseUIOpt, getUniqueOpts, isDef, resolveVal } from "@utils/obj";
import type { UIOption, UITuple } from "@defs/UIOptions";
import { camelize, capitalize, uncamelize } from "@utils/str";
import { safeNum } from "@utils/num";
import { formatUITime } from "@utils/time";
import { transaction } from "sia-reactor/modules";

const getPreviewStyle = (plug: CaptionsPlug, id: string, u: any): { className?: string; style?: string } => {
  const { isClass, id: cssId } = plug.ctlr.plug("settings.css")?.getCSSKey(id) ?? { isClass: false, id: "" };
  return isClass ? { className: `${cssId}-${u.value}` } : cssId ? { style: `--${cssId}: ${id.toLowerCase().includes("opacity") ? Number(u.value) / 100 : u.value};` } : {};
};

export const getSettingsCaptionsMenu = (plug: CaptionsPlug): SettingsMenuItem[] => {
  const mapStyle = (p: string): SettingsMenuItem => {
    const id = camelize(`captions.${p}`, /\./),
      getCurr = () => getPath(plug.config as any, p),
      isBoolean = isBool(getCurr()),
      options = isBoolean ? undefined : getCurr().options.map(parseUIOpt),
      hasNum = !!options?.length && options.every((opt: any) => !isBool(opt.value) && !isNaN(Number(opt.value))),
      isColor = !hasNum && options?.some((opt: any) => String(opt.value).startsWith("#")),
      actMin = hasNum ? Math.min(...options!.map((opt: any) => Number(opt.value))) : 0,
      actMax = hasNum ? Math.max(...options!.map((opt: any) => Number(opt.value))) : 100,
      configPaths = [`settings.captions.${isBoolean ? p : `${p}.value`}` as any],
      common = { id, label: capitalize(uncamelize(p.split(".").pop()!)), badge: p === "window.position.lockToVideo" ? { label: "new" } : undefined, tipHTML: p.includes("font.variant") ? "Apply variants like small capitals to the text" : p.includes("window.color") ? "Change the background color of the entire caption bounding box (differs from text background)" : p.includes("window.opacity") ? "Adjust how transparent the entire caption bounding box is" : p.includes("characterEdgeStyle") ? "Add borders or shadows to the text to make it more readable" : p.includes("lockToVideo") ? "Constrain captions to the actual letterboxed video boundaries rather than the player container boundaries" : p.includes("lockToPanel") ? "Push captions up when the bottom control panel is active so they don't overlap" : "", configPaths },
      value = (curr = getCurr()) => capitalize(getUIOpt(curr.options.map(parseUIOpt), hasNum ? Number(curr.value) : isStr(curr.value) ? curr.value.trim() : curr.value)),
      optsFn = () => getCurr().options.map((opt: any, _: any, __: any, u = parseUIOpt(opt), preview = getPreviewStyle(plug, id, u)) => ({ ...u, className: p.includes("window") ? undefined : `tmg-media-captions-text ${u.className || ""} ${preview.className || ""}`.trim(), style: preview.style }));
    if (isBoolean) return { ...common, widget: "toggle", value: () => !!getCurr(), onChange: (val: boolean) => setPath(plug.config as any, p, val) };
    if (hasNum || (isColor && !p.includes("window")) || p === "characterEdgeStyle")
      return {
        ...common,
        widget: "group",
        value,
        items: [
          ...(hasNum ? [{ id: `${id}Slider`, label: "Custom", widget: "range" as const, inline: true, value: () => `${Number(getCurr().value)}%`, onChange: (val: number | string, curr = getCurr()) => (curr.value = isStr(curr.value) ? String(val) : Number(val)), range: (curr = getCurr()) => ({ min: Math.min((curr.min as number) ?? actMin, actMin), max: Math.max((curr.max as number) ?? actMax, actMax), formatTooltip: (v: number) => `${Math.round(v)}%`, options: curr.options as UIOption<number>[] }), configPaths }] : []),
          { id: `${id}Select`, label: "Presets", widget: "select" as const, inline: true, options: optsFn, value: () => String(getCurr().value), onChange: (val: number | string, curr = getCurr()) => (curr.value = isStr(curr.value) ? String(val) : Number(val)), configPaths },
          ...(!hasNum && p !== "characterEdgeStyle" ? [{ id: `${id}Picker`, label: "Custom", widget: "color" as const, inline: true, value: () => getCurr().value, onChange: (val: string) => (getCurr().value = val), configPaths }] : []),
          ...(p === "characterEdgeStyle" ? [{ id: "captionsCharacterEdgeStyleShadowColor", label: "Shadow color", widget: "color" as const, inline: true, value: () => plug.settings.css.captionsBaseShadow as string, onChange: (val: string) => (plug.settings.css.captionsBaseShadow = val), configPaths: ["settings.css.captionsBaseShadow" as const] }] : []),
        ],
      };
    if (isColor && p.includes("window")) return { ...common, widget: "color", value, options: optsFn, onChange: (val: any) => (getCurr().value = val) };
    return { ...common, widget: "select", value, options: optsFn, onChange: (val: any) => (getCurr().value = val) };
  };
  return [
    {
      id: "captions",
      label: "Captions",
      icon: "captions",
      widget: "group",
      feature: "textTracks",
      mediaPaths: ["state.currentTextTrack", "status.textTracks", "state.textVisible", "state.secondaryTextTracks"],
      configPaths: ["settings.captions.multiple"],
      badge: () => (plug.config.multiple && plug.media.state.secondaryTextTracks.length && plug.media.state.textVisible ? { value: `+${plug.media.state.secondaryTextTracks.length}` } : undefined),
      value() {
        if (plug.media.state.currentTextTrack === -1 || !plug.media.status.textTracks.length || !plug.media.state.textVisible) return "Off";
        const list = this.items![0];
        return (list.widget === "select" ? (resolveVal(list.options, list) as UITuple<number>[]) : [])?.find((o) => o.value === plug.media.state.currentTextTrack)?.display || "Off";
      }, // this = !()=>{}
      actions: [{ id: "captionsGoToStyles", label: "Styles", onClick: () => plug.ctlr.plug("settings.panel")?.menu?.goTo("captionsSubtitleStyle") }],
      items: [
        {
          id: "captionsList",
          label: "Tracks",
          widget: "select",
          inline: true,
          multiple: () => plug.config.multiple,
          value: (curr = plug.media.state.currentTextTrack) => (plug.config.multiple ? (curr === -1 || !plug.media.state.textVisible ? [-1] : [String(curr), ...plug.media.state.secondaryTextTracks.map(String)]) : !plug.media.state.textVisible ? -1 : String(curr)),
          options: () => (plug.media.status.textTracks.length ? [{ value: -1, display: "Off" }, ...getUniqueOpts(Array.from(plug.media.status.textTracks, (t, i) => ({ value: i, display: getTrackLabel(t, i), badge: plug.media.state.secondaryTextTracks.length && i === plug.media.state.currentTextTrack ? "Main" : "" })))] : []),
          onChange: (val: number, wasOff = !plug.media.state.textVisible) => {
            if (val === -1) plug.media.intent.textVisible = false;
            else if (!plug.config.multiple || wasOff) transaction(() => ((plug.media.intent.textVisible = true), (plug.media.intent.currentTextTrack = val), (plug.media.intent.secondaryTextTracks = [])), "Text track selection");
            else if (plug.media.state.currentTextTrack === -1) plug.media.intent.currentTextTrack = val;
            else if (val !== plug.media.state.currentTextTrack) {
              const list = plug.media.state.secondaryTextTracks;
              plug.media.intent.secondaryTextTracks = list.includes(val) ? list.filter((i) => i !== val) : [...list, val];
            }
          },
          mediaPaths: ["status.textTracks", "state.currentTextTrack", "state.textVisible", "state.secondaryTextTracks"],
          configPaths: ["settings.captions.multiple"],
        },
        { id: "captionsMulti", label: "Multiple captions", widget: "toggle", inline: true, feature: "textsVisible", hidden: { mediaPaths: ["status.textTracks"], is: () => plug.media.status.textTracks.length < 2 }, badge: { label: "new" }, value: () => plug.config.multiple, onChange: (val: boolean) => !(plug.config.multiple = val) && (plug.media.intent.secondaryTextTracks = []), configPaths: ["settings.captions.multiple"] },
        {
          id: "captionsSubtitleStyle",
          label: "Styles",
          widget: "group",
          hidden: true, // Hide from rows list but still accessible via actions
          items: [
            { id: "captionsFontGroup", label: "Font", widget: "group", items: STYLE_PATHS.filter((p) => p.includes("font.")).map(mapStyle) },
            { id: "captionsBackgroundGroup", label: "Background", widget: "group", tipHTML: "Customize the background highlight that wraps immediately around each line of text", items: STYLE_PATHS.filter((p) => p.includes("background.")).map(mapStyle) },
            {
              id: "captionsWindowGroup",
              label: "Window",
              widget: "group",
              tipHTML: "Customize the entire bounding box that holds all the caption lines (differs from text background)",
              items: [
                ...STYLE_PATHS.filter((p) => p.includes("window.") && !p.includes("position.")).map(mapStyle),
                {
                  id: "captionsPos",
                  label: "Position (X, Y)",
                  widget: "input",
                  inputs: [
                    { name: "x", label: "X (%)", type: "number", required: true, inline: true, min: "0", max: "100", value: () => safeNum(Math.round(parseFloat(plug.settings.css.currentCaptionsX as string)), 50) },
                    { name: "y", label: "Y (%)", type: "number", required: true, inline: true, min: "0", max: "100", value: () => safeNum(Math.round(parseFloat(plug.settings.css.currentCaptionsY as string)), 100) },
                  ],
                  resets: (build = plug.ctlr.plug("settings.css")?.build) => ({ x: safeNum(Math.round(parseFloat(String(build?.currentCaptionsX ?? ""))), 50), y: safeNum(Math.round(parseFloat(String(build?.currentCaptionsY ?? ""))), 100) }),
                  value: () => `${safeNum(Math.round(parseFloat(plug.settings.css.currentCaptionsX as string)), 50)}%, ${safeNum(Math.round(parseFloat(plug.settings.css.currentCaptionsY as string)), 100)}%`,
                  onChange: (val: any) => transaction(() => ((plug.settings.css.currentCaptionsX = `${val.x}%`), (plug.settings.css.currentCaptionsY = `${val.y}%`)), "Captions position update"),
                  configPaths: ["settings.css.currentCaptionsX", "settings.css.currentCaptionsY"],
                },
                ...["window.position.lockToPanel", "window.position.lockToVideo"].map(mapStyle),
              ],
            },
            {
              id: "captionsTextGroup",
              label: "Text",
              widget: "group",
              items: [
                ...STYLE_PATHS.filter((p) => !p.includes("font.") && !p.includes("background.") && !p.includes("window.")).map(mapStyle),
                {
                  id: "captionsPreviewTimeout",
                  label: "Preview timeout",
                  widget: "input",
                  inputs: [{ name: "secs", label: "secs", placeholder: "1.5", helperText: { info: "How long the caption stays on screen when previewing: during style changes" }, type: "number", min: "0.5", step: "any", required: true, value: () => plug.config.previewTimeout / 1000 }],
                  resets: () => ({ secs: plug.ctlr.build.settings.captions.previewTimeout / 1000 }),
                  hidden: { configPaths: ["devMode"], is: () => !plug.ctlr.config.devMode },
                  tipHTML: "How long captions preview on screen after toggling or during keyboard triggered style changes",
                  value: () => formatUITime(plug.config.previewTimeout),
                  onChange: (val: Record<string, any>) => (plug.config.previewTimeout = val.secs * 1000),
                  configPaths: ["settings.captions.previewTimeout"],
                },
              ],
            },
            { id: "captionsAllowMediaOverride", label: "Allow media override", widget: "toggle", value: () => plug.config.allowMediaOverride, onChange: (val: boolean) => (plug.config.allowMediaOverride = val), configPaths: ["settings.captions.allowMediaOverride"], title: "Allow for a different caption style if specified by the media" },
            {
              id: "captionsReset",
              label: "Reset",
              widget: "button",
              onClick: () =>
                transaction((build = plug.ctlr.build.settings.captions) => {
                  plug.settings.css.captionsBaseShadow = plug.ctlr.plug("settings.css")?.build.captionsBaseShadow ?? plug.settings.css.captionsBaseShadow;
                  plug.resetCuesPos(), (plug.config.allowMediaOverride = build.allowMediaOverride!), (plug.config.previewTimeout = build.previewTimeout!);
                  STYLE_PATHS.forEach((p) => setPath(plug.config, `${p}.value`, getPath(build, `${p}.value`)));
                }, "Captions styles reset"),
            },
          ],
        },
      ],
    },
    { id: "advanced", label: "Advanced", icon: "settings", widget: "group", items: [{ id: "limits", label: "Limits", widget: "group", value: "On", items: [{ id: "captionsSizeLimits", label: "Caption size", widget: "limits", configPaths: ["settings.captions.font.size.min", "settings.captions.font.size.max", "settings.captions.font.size.skip"], value: ({ min, max, skip } = plug.config.font.size) => [isDef(min) && `≥ ${min}`, isDef(max) && `≤ ${max}`, isDef(skip) && `± ${skip}`].filter(Boolean).join(" • "), limits: () => [{ name: "captionSize", label: "Clamp bounds", min: plug.config.font.size.min, max: plug.config.font.size.max, step: plug.config.font.size.skip }], resets: () => ({ captionSize_min: plug.ctlr.build.settings.captions.font.size.min, captionSize_max: plug.ctlr.build.settings.captions.font.size.max, captionSize_step: plug.ctlr.build.settings.captions.font.size.skip }), onChange: (val: Record<string, number>) => fanout(plug.config.font.size, { min: val.captionSize_min, max: val.captionSize_max, skip: val.captionSize_step }) }] }] },
  ];
};

declare module "@defs/registries" {
  interface MenuRegistryMap {
    "settings.captions": typeof getSettingsCaptionsMenu;
  }
}
