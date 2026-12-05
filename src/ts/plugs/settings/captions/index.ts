import { BasePlug } from "../../base";
import type { Controller } from "@core/controller";
import type { CueLike, CaptionsConfig, CaptionsState } from "./types";
import { CAPTIONS_BUILD } from "./build";
import { ROTATE_PATHS, STYLE_PATHS } from "./build";
import type { CaptionsView } from "@components/captionsView";
import { ComponentRegistry, MenuRegistry } from "@core/registries";
import { type REvent, type PathValue, TERMINATOR, NOOP, getRaw } from "sia-reactor";
import { getPath, setPath } from "sia-reactor/utils";
import type { CtlrConfig } from "@defs/config";
import type { CtlrMedia } from "@defs/contract";
import { rotateAny } from "@utils/num";
import { getTrackIdx, getTrackKind, getTrackLabel, getTrackLang } from "@utils/media";
import { camelize, uncamelize } from "@utils/str";
import { silence } from "sia-reactor/modules";
import { isArr, parseUIOpt } from "@utils/obj";
import { HTML5Tech } from "@techs/html5";
import { KeyMod } from "../keys";

export class CaptionsPlug extends BasePlug<CaptionsConfig, CaptionsState> {
  public static readonly plugName = "captions";
  public static readonly BUILD = CAPTIONS_BUILD;
  protected views = new Map<string, CaptionsView>();
  protected iView: CaptionsView | null = null; // info view
  protected sViewsMaps = new Map<number, Map<string, CaptionsView>>();
  protected shadowCurrentIndex?: number;

  constructor(ctlr: Controller, config = ctlr.settings.captions) {
    super(ctlr, config, { snubbingCurrentTextTrack: false });
  }

  public override wire(): void {
    this.settings.css.currentCaptionsX, this.settings.css.currentCaptionsY; // Read once so CSSPlug can cache computed values.
    // Ctlr Media Setters
    this.media.set("state.currentTextTrack", (v) => (this.ctlr.isNativeTech && v !== this.shadowCurrentIndex ? TERMINATOR : v), { signal: this.signal }); // #DICTATOR: reliable authority
    // ----------- Watchers
    this.media.watch("tech", this.syncFeatures, { init: true, signal: this.signal });
    // ---- Config --------
    for (const p of STYLE_PATHS) this.ctlr.config.watch(`settings.captions.${p}.value`, (v) => setPath(this.settings.css, camelize(`captions.${p}`, /\./), p.includes("opacity") ? +v / 100 : (v as string)), { init: true, signal: this.signal });
    // ---- Media Listeners
    this.media.on("intent.currentTextTrack", this.handleCurrentTextTrackIntent, { capture: true, init: this.ctlr.flags.wired, initType: "set", signal: this.signal }); // #HIGHER-POWER: power arbitration
    this.media.on("intent.secondaryTextTracks", this.handleSecondaryTextTracksIntent, { capture: true, init: this.ctlr.flags.wired, initType: "set", signal: this.signal });
    this.media.on("intent.textVisible", this.handleTextVisibleIntent, { capture: true, init: this.ctlr.flags.wired, initType: "set", signal: this.signal }); // #HIGHER-POWER: power arbitration
    this.media.on("state.currentTextTrack", this.syncUI, { init: this.ctlr.flags.wired, dedupe: true, signal: this.signal });
    this.media.on("state.textVisible", this.handleTextVisibleState, { init: this.ctlr.flags.wired, signal: this.signal });
    this.media.on("state.currentTime", () => (this.views.forEach((v) => v.syncKaraoke()), this.sViewsMaps.forEach((map) => map.forEach((v) => v.syncKaraoke()))), { init: this.ctlr.flags.wired, signal: this.signal });
    this.media.on("status.textTracks", this.syncUI, { dedupe: true, signal: this.signal });
    this.media.on("status.activeCues", this.handleActiveCuesStatus, { init: this.ctlr.flags.wired, signal: this.signal });
    // ---- Config --------
    this.ctlr.config.on("settings.captions.multiple", this.syncTracks, { signal: this.signal });
    this.ctlr.config.on("settings.captions.font.size.min", ({ value }) => this.settings.captions.font.size.value < value && (this.settings.captions.font.size.value = value), { init: true, signal: this.signal });
    this.ctlr.config.on("settings.captions.font.size.max", ({ value }) => this.settings.captions.font.size.value > value && (this.settings.captions.font.size.value = value), { init: true, signal: this.signal });
    for (const k of ["lockToPanel", "lockToVideo"] as const) this.ctlr.config.on(`settings.captions.window.position.${k}`, ({ value }) => this.media.container.classList.toggle(`tmg-media-captions-${uncamelize(k, "-")}`, value), { init: true, signal: this.signal });
    // Post Wiring
    this.ctlr.learn("captions", { fn: this.toggleVisible }, this.signal);
    this.ctlr.learn("captionsResetPos", { fn: this.resetCuesPos }, this.signal);
    for (const k of ["Up", "Down"] as const) this.ctlr.learn(`captionsFontSize${k}`, { fn: (_: KeyboardEvent, mod: KeyMod) => this.changeFontSize((this.ctlr.plug("settings.keys")?.getModded("captionsFontSize", mod, this.config.font.size.skip) ?? this.config.font.size.skip) * (k === "Up" ? 1 : -1)), keyboard: { phase: "keydown" } }, this.signal);
    // prettier-ignore
    for (const p of ROTATE_PATHS) this.ctlr.learn(camelize(`captions.${p}`, /\./), { fn: () => this.rotateProp(getPath(this.config, p as any).options.map((opt: any) => parseUIOpt(opt).value), p), keyboard: { phase: "keydown" } }, this.signal);
    super.wire();
  }

  protected handleCurrentTextTrackIntent(e: REvent<CtlrMedia, "intent.currentTextTrack">): void {
    if ((this.state.snubbingCurrentTextTrack = !!e.resolved || !this.ctlr.isNativeTech)) return void (!e.resolved && e.reject(this.name));
    const handle = () => {
      if ((e.value as number) >= this.media.status.textTracks.length) return this.syncTracks(); // re-trigger forwarding for secondaries
      this.media.state.currentTextTrack = this.shadowCurrentIndex = e.value as number; // #VALIDATED: mediated for cast conformity; no-opy
      this.media.state.textVisible = e.value === -1 ? false : this.media.intent.textVisible; // #UX boost: not a drifter
      this.syncTracks();
    };
    this.ctlr.when("loadedMetadata", e, handle, this.signal);
    e.resolve(this.name);
  }
  protected handleSecondaryTextTracksIntent(e: REvent<CtlrMedia, "intent.secondaryTextTracks">): void {
    if (e.resolved || !this.ctlr.isNativeTech) return void (!e.resolved && e.reject(this.name));
    this.ctlr.when("loadedMetadata", e, this.syncTracks, this.signal);
    e.resolve(this.name);
  }

  protected handleTextVisibleIntent(e: REvent<CtlrMedia, "intent.textVisible">, idx = this.media[this.ctlr.gospel].currentTextTrack): void {
    if (e.resolved || !this.media.features.activeCues) return void (!e.resolved && e.reject(this.name)); // this ain't no mega cue lib
    const handle = (iidx = this.media.intent.currentTextTrack) => {
      // prettier-ignore
      if (e.value && this.media.status.textTracks.length && idx === -1) silence(() => (this.media.intent.currentTextTrack = this.shadowCurrentIndex = iidx !== -1 ? iidx : this.ctlr.isNativeTech ? Math.max(0, getTrackIdx(this.media.element, "Text", this.media.state.tracks.find((t) => t.default), this.media.status.textTracks)) : 0)); // #BULLET-PROOF: should come clutch
      this.media.state.textVisible = e.value;
    };
    this.ctlr.when("loadedMetadata", e, handle, this.signal);
    e.resolve(this.name); // hid everytin already but need minors to shutup
  }
  protected handleTextVisibleState({ value }: REvent<CtlrMedia, "state.textVisible">): void {
    this.media.container.classList.toggle("tmg-media-captions", this.canVisible && value);
    const track = value && this.media.status.textTracks[this.media.state.currentTextTrack];
    track && (this.iView ??= ComponentRegistry.init("captionsView", this.ctlr, { initialX: "12.5%", initialY: "20%" }))?.preview(this.getInfoTip(track));
    if (!this.media.features.activeCues) return;
    if (value) this.handleActiveCuesStatus(undefined, this.media.status.activeCues), this.sViewsMaps.forEach((map, i) => this.handleCueChange(undefined, this.media.status.textTracks[i]));
    else !this.mainView?.previewing && this.syncCues(null, this.views, this.initView), this.iView?.render(null), this.sViewsMaps.forEach((map) => this.syncCues(null, map));
  }

  protected handleActiveCuesStatus(e?: REvent<CtlrMedia, "status.activeCues">, value = e?.value): void {
    const language = getTrackLang(this.media.status.textTracks[this.media.state.currentTextTrack]);
    this.media.state.textVisible && (this.views.forEach((v) => (v.config.language = language)), this.syncCues(value as CueLike[] | null, this.views, (key) => this.initView(key, language)));
  }
  protected handleCueChange(e?: globalThis.Event, track = e?.target as TextTrack | null): void {
    const idx = this.media.state.textVisible ? Array.prototype.indexOf.call(this.media.status.textTracks, track) : -1;
    if (!track || idx === -1 || idx === this.media.state.currentTextTrack) return;
    const map = this.sViewsMaps.get(idx),
      opts = { secOrder: this.sViewsMaps.size, ofMedia: true, language: getTrackLang(track), trackIdx: idx };
    map?.forEach((v) => ((v.config.language = opts.language), (v.config.trackIdx = idx))), this.syncCues(track.activeCues ? [...track.activeCues] : null, map, (key, v = ComponentRegistry.init("captionsView", this.ctlr, opts)) => v && (map.set(key, v), v));
  }

  public toggleVisible(): void {
    if (!this.canVisible) return this.mainView?.preview(this.media.features.textTracks ? `No captions available for this ${this.media.type}` : `Captions not supported for this ${this.media.type}`);
    this.media.intent.textVisible = !this.media.state.textVisible;
  }
  protected rotateProp(steps: PathValue<CtlrConfig["settings"]["captions"], `${(typeof ROTATE_PATHS)[number]}.value`>[], prop: (typeof ROTATE_PATHS)[number], numeric = prop.includes("opacity")): void {
    if (!steps.length) return;
    const cssVal = this.settings.css[camelize(`captions.${prop}`, /\./)];
    setPath(this.config, `${prop}.value`, rotateAny((numeric ? Number : String)(prop.includes("opacity") ? +cssVal * 100 : cssVal), steps));
    this.media.features.activeCues && this.ctlr.config.stall(() => (this.views.size ? this.views.forEach((v) => v.preview()) : this.mainView?.preview())); // rerender && }
  }
  public changeFontSize(value: number, sign = value >= 0 ? "+" : "-"): void {
    value = Math.abs(value);
    const size = Number(this.settings.css.captionsFontSize);
    switch (sign) {
      case "-":
        if (size > this.config.font.size.min) this.config.font.size.value = size - (size % value || value);
        break;
      default:
        if (size < this.config.font.size.max) this.config.font.size.value = size + (size % value ? size % value : value);
    }
    this.media.features.activeCues && this.ctlr.config.stall(() => (this.views.size ? this.views.forEach((v) => v.preview()) : this.mainView?.preview()));
  }

  public syncUI(): void {
    this.media.container.classList.toggle("tmg-media-captions", this.canVisible && this.media.state.textVisible);
    this.media.container.dataset.textKind = this.media.status.textKind = getTrackKind(this.media.status.textTracks[this.media.state.currentTextTrack]);
  }
  protected syncTracks(): void {
    // prettier-ignore
    const { intent: int, state: s, status: { textTracks: list } } = this.media, idx = s.currentTextTrack;
    if (!list || this.state.snubbingCurrentTextTrack) return;
    s.secondaryTextTracks = this.config.multiple ? int.secondaryTextTracks.filter((i) => i !== idx && list[i]) : [];
    for (const [i, map] of this.sViewsMaps) {
      if (this.config.multiple && s.secondaryTextTracks.includes(i)) continue;
      map.forEach((v) => v.destroy()), this.sViewsMaps.delete(i);
      if (this.ctlr.isNativeTech && i !== idx && list[i]) (list[i].mode = "disabled"), list[i].removeEventListener("cuechange", this.handleCueChange);
    }
    if (!this.ctlr.isNativeTech) return;
    for (let i = 0, len = list.length; i < len; i++) {
      const sec = this.config.multiple && s.secondaryTextTracks.includes(i);
      list[i].mode = i === idx || sec ? "hidden" : "disabled";
      if (sec) list[i].addEventListener("cuechange", this.handleCueChange, { signal: this.signal }), !this.sViewsMaps.has(i) && (this.sViewsMaps.set(i, new Map()), this.handleCueChange(undefined, list[i]));
    }
  }
  protected syncCues(value: CueLike[] | null, map: Map<string, CaptionsView>, spawn: (key: string) => CaptionsView | undefined | null = NOOP): void {
    const groups = new Map<string, CueLike[]>();
    for (const cue of value ?? []) {
      const key = cue.region ? `region-${cue.region.id || `${cue.region.viewportAnchorX}-${cue.region.viewportAnchorY}`}` : "main";
      (groups.get(key) ?? (groups.set(key, []), groups.get(key)!)).push(cue);
    }
    !groups.has("main") && groups.set("main", []);
    for (const [key, cues] of groups) (map.get(key) ?? spawn(key))?.render(cues);
    for (const [key, view] of map) groups.has(key) || (view.destroy(), map.delete(key));
  }
  public rerenderCues(): void {
    this.views.forEach((v) => v.rerender(true)), this.iView?.rerender(true), this.sViewsMaps.forEach((map) => map.forEach((v) => v.rerender(true)));
  }
  public resetCuesPos(): void {
    this.views.forEach((v) => v.resetPos()), this.iView?.resetPos(), this.sViewsMaps.forEach((map) => map.forEach((v) => v.resetPos())), this.ctlr.plug("settings.voice")?.ai?.texter?.resetPos();
  }

  protected initView(key: string, language = ""): CaptionsView | undefined {
    const view = ComponentRegistry.init("captionsView", this.ctlr, { isMain: key === "main", ofMedia: true, language }) || undefined;
    return view && this.views.set(key, view), view;
  }
  public get mainView(): CaptionsView | undefined {
    return this.views.get("main") || this.initView("main", getTrackLang(this.media.status.textTracks[this.media.state.currentTextTrack]));
  }
  public get canVisible(): boolean {
    return (this.media.features.textTracks ? !!this.media.status.textTracks.length : !this.media.features.activeCues) && !!this.media.features.textVisible;
  }
  public getInfoTip(track = this.media.status.textTracks[this.media.state.currentTextTrack], idx = this.media.state.currentTextTrack): CueLike {
    return { text: `${getTrackLabel(track, idx)} ${getTrackKind(track)}`.trim() + "\n Click ⚙ for settings" };
  }

  public syncFeatures(): void {
    this.media.tech.polyfill("textTracks", this.ctlr.isNativeTech), this.media.tech.polyfill(["currentTextTrack", "secondaryTextTracks"], this.ctlr.isNativeTech && this.media.features.textTracks);
    this.media.tech.polyfill("textVisible", this.media.features.activeCues), this.media.tech.polyfill("textsVisible", this.ctlr.isNativeTech && this.media.features.currentTextTrack); // this.media.features.activeCues → true
  }
  protected override registerMenu(items = MenuRegistry.get("settings.captions")?.(this), menu = this.ctlr.plug("settings.panel")?.menu): void {
    if (items && menu) menu.unregister("captions"), isArr(items) ? items.forEach((item) => menu.registerBefore(item, "chapters")) : menu.registerBefore(items, "chapters");
  }
  protected override onDestroy(): void {
    this.iView?.destroy(), this.views.forEach((v) => v.destroy()), this.sViewsMaps.forEach((map) => map.forEach((v) => v.destroy()));
    super.onDestroy();
  }
}

export type * from "./types";
export * from "./build";
declare module "@defs/registries" {
  interface PlugRegistryMap {
    "settings.captions": typeof CaptionsPlug;
  }
  interface ControllerDOMMap {
    captionsContainer?: HTMLDivElement | null;
  }
}

declare module "@defs/config" {
  interface Settings {
    captions: CaptionsConfig;
  }
}

declare module "@defs/contract" {
  interface MediaStatus {
    textKind: "captions" | "subtitles" | "";
  }
  interface MediaFeaturesExt {
    textsVisible: boolean;
  }
}

declare module "@plugs/settings/css/types" {
  interface CSSMap {
    captionsCharacterEdgeStyle: "none" | "raised" | "depressed" | "outline" | "drop-shadow";
  }
}
