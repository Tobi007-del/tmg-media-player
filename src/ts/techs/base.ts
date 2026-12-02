import { Controllable } from "@core/controllable";
import type { Controller } from "@core/controller";
import type { CtlrMedia, MediaFeatures } from "@defs/contract";
import { type REvent, type Reactive, ListenerOptionsTuple } from "sia-reactor";
import { deepClone, fanout, force } from "sia-reactor/utils";
import { silence } from "sia-reactor/modules";
import { isFeatured } from "@utils/media";
import { capitalize } from "@utils/str";
import { isArr, isBool, isNum } from "@utils/obj";
import { setTimeout } from "@utils/fn";
import { MEDIA_STATE_BUILD, MEDIA_STATUS_BUILD } from "@consts/media";
import { getMediaChapter } from "@utils/time";

export interface TechConstructor<T extends BaseTech = BaseTech> {
  new (ctlr: Controller, features?: MediaFeatures): T;
  techName: string;
  canPlaySource(src: string): boolean;
}

export abstract class BaseTech<El extends HTMLElement = HTMLElement> extends Controllable<Reactive<CtlrMedia>> {
  public static readonly techName: string;
  public static canPlaySource(_src: string): boolean {
    return false;
  }
  public get name() {
    return (this.constructor as TechConstructor).techName;
  }
  public element!: El;
  public get el() {
    return this.element;
  }
  public wired = false; // for light checks where needed
  public cache?: Pick<CtlrMedia, CacheKey> | null; // for pseudo media, e.g. ads
  public hostSrc: string | null = null;
  public readonly caching: boolean = false; // turn on for caching logic
  public readonly evtOpts: { EL: AddEventListenerOptions; CONFIG: ListenerOptionsTuple } = { EL: { capture: true, signal: this.signal }, CONFIG: { capture: true, signal: this.signal } };
  public readonly features!: MediaFeatures;
  public readonly wiredSet: Set<keyof MediaFeatures> = new Set(); // Tracking to avoid rewiring

  constructor(ctlr: Controller, features: MediaFeatures = {}) {
    ctlr.media.tech.wired && ctlr.media.tech.destroy?.(), ctlr.log(`Using ${new.target.techName} media technology.`); // kill if listening
    super(ctlr, ctlr.media); // Odekunle Olasubomi Abimbola Cornelius Adisun was here; Aug 14th 2026
    ctlr.config.courtesy = "TMG"; // tell them! tell them!! tell them!!! ~ Kendrick Lamar
    this.element = ctlr.media.element as any; // must reassign if not using original
    if (this.caching) (this.cache = {} as any).features = ctlr.media.snapshot(false, ctlr.media.features);
    for (const key of Object.keys(ctlr.media.features)) ctlr.media.features[key as keyof MediaFeatures] = false;
    // prettier-ignore
    fanout(ctlr.media.features, (this.features = {
      // Currents
      currentChapter: true,
      // Settings
      srcObject: true, metadata: true, minTimePlayed: true, flushKeys: true, ...features
    })); // dynamics baby!
  }
  // --- Lifecycle ---
  protected override onSetup(): void {
    this.mount(), this.onAwaken();
  }
  protected override onDestroy(): void {
    this.unmount(), this.onHibernate();
    this.config.status.hostReady = false;
  }
  protected onAwaken(): void {
    if (this.caching) for (const key of cacheKeys) (this.cache ??= {} as any)[key] ??= this.config.snapshot(false, this.config[key]); // all that once was
    this.evtOpts.CONFIG.signal = this.evtOpts.EL.signal = this.signal;
    this.ctlr.state.readyState ? this.wire() : this.ctlr.state.wonce("readyState", this.wire, { signal: this.signal }); // wire after all plugs setup
  }
  protected onHibernate(): void {
    this.wiredSet.clear(), (this.wired = false);
    if (this.cache) silence(() => fanout(this.config, this.cache!)), (this.cache = null); // all that will be
  }

  public mount(): void {
    if ((this.el as any) !== this.config.element) (this.ctlr.mutating = true), this.config.element.replaceWith(this.el), setTimeout(() => (this.ctlr.mutating = false), 0, this.signal);
  }
  public unmount(): void {
    if ((this.el as any) !== this.config.element) (this.ctlr.mutating = true), this.el.replaceWith(this.config.element), setTimeout(() => (this.ctlr.mutating = false), 0, this.signal);
  }

  // === WIRING ===
  public wire(): void {
    // Variables Assignments
    const wired = this.ctlr.flags.wired;
    (this.el as any).tmgPlayer = this.config.element.tmgPlayer; // ref is maintained if element was replaced in mount
    // Config Listeners
    for (const k of ["intent", "settings"] as const) this.config.on(k, this.handleWrite, this.evtOpts.CONFIG); // protecting everybody
    this.wireSrc(), this.wireCurrentTime(), this.wireDuration(), this.wirePaused(), this.wireEnded(), this.wireFeatures();
    // Post Wiring
    wired && this.config.tick(srcPaths); // run trigger now to prevent batch payload pollution after
    force(() => silence(() => (!wired && fanout(this.config.status), fanout(this.config.intent, this.config[this.ctlr.gospel]), fanout(this.config.settings), this.config.tick([...srcPaths, "*"]))), !wired);
    this.wired = true; // state isn't volatile but it must touch
  }
  // --- THE CORE 5 (Media "Must Haves") ---
  protected abstract wireSrc(): void;
  protected abstract wireCurrentTime(): void;
  protected abstract wireDuration(): void;
  protected abstract wirePaused(): void;
  protected abstract wireEnded(): void;
  // --- THE EXTENSIONS ---
  protected wireFeatures(): void {
    this.config.on("features", this.handleFeatures, { init: true, signal: this.signal });
  }
  protected wireFeature(key: keyof MediaFeatures): void {
    if (!this.wiredSet.has(key)) this.wiredSet.add(key), (this as any)[`wire${capitalize(key)}`]?.();
  }
  // Track Switching Wiring
  protected wireCurrentChapter(): void {
    this.config.set("intent.currentChapter", (term) => (isNum(term) ? term : this.config.settings.metadata.chapterInfo.findIndex((c) => c.title === term)), { signal: this.signal }); // #VALIDATOR: intent type conformation
    this.config.on("intent.currentChapter", this.handleCurrentChapterIntent, this.evtOpts.CONFIG);
    this.config.on("state.currentTime", this.onCurrentTimeState, this.evtOpts.CONFIG), this.onCurrentTimeState();
  }
  // Live Content Wiring
  protected wireLive(): void {
    this.config.on("intent.live", this.handleLiveIntent, this.evtOpts.CONFIG);
    this.config.watch("status.isLive", this.onIsLiveStatus, this.evtOpts.CONFIG), this.onIsLiveStatus();
  }

  // === HANDLERS ===
  protected handleFeatures({ type, target }: REvent<CtlrMedia, "features">): void {
    if (type === "update") return this.wireFeature(target.key);
    if (type === "init") for (const feature of Object.keys(target.value)) this.wireFeature(feature as keyof MediaFeatures);
  }
  protected handleWrite(e: REvent<CtlrMedia, "intent" | "settings">): void {
    if (e.type === "update" && !isFeatured(this.config, e.target.key as keyof MediaFeatures)) return e.reject(this.name), e.stopImmediatePropagation(); // (`&& (e.value || !this.ctlr.flags.wired)` = turn off at runtime) → polyfill()
  }
  protected handleCurrentChapterIntent(e: REvent<CtlrMedia, "intent.currentChapter">): void {
    if (e.resolved || !this.wired) return void (!e.resolved && e.resolve(this.name));
    const chapter = this.config.settings.metadata.chapterInfo[e.value as number]; // #VALIDATED: mediated for cast conformity; no-opy
    if (chapter) (this.config.intent.currentTime = chapter.startTime), this.config.tick("intent.currentTime"), this.onCurrentTimeState(); // #FACADED: silenced intent actual op
    this.ctlr.notify?.("chapter");
    e.resolve(this.name);
  }
  protected handleLiveIntent(e: REvent<CtlrMedia, "intent.live">): void {
    if (e.resolved) return;
    this.ctlr.when("loadedData", e, (seekable = this.config.status.seekable) => e.value && seekable.length && (this.config.intent.currentTime = seekable.end(seekable.length - 1) - 1)); // #FACADED: silenced intent actual op
    e.resolve(this.name);
  }
  // Dog Feeders
  protected onCurrentTimeState(): void {
    const time = this.config.state.currentTime; // VIRTUAL truth
    if (time === this.prevTime) return;
    const chapters = this.config.settings.metadata.chapterInfo;
    if (chapters.length) this.config.state.currentChapter = getMediaChapter(chapters, time);
    this.prevTime = time;
  }
  private prevTime = -1;
  protected onIsLiveStatus(v = this.media.status.isLive): void {
    this.config.features.live = v;
  }

  // === HELPERS ===
  public flush(): void {
    for (const path of this.config.settings.flushKeys.status) this.config.status[path] = deepClone(MEDIA_STATUS_BUILD[path]) as never;
    for (const path of this.config.settings.flushKeys.state) this.config.state[path] = deepClone(MEDIA_STATE_BUILD[path]) as never;
  }
  public polyfill(feature: keyof MediaFeatures | Array<keyof MediaFeatures>, condition?: any, disabled?: any): boolean | void {
    const apply = (f: keyof MediaFeatures, v = !disabled && (!!this.features[f] || !!condition)) => (!v && isBool(disabled) && (this.config.state as any)[f] === true && (silence(() => ((this.config.intent as any)[f] = false)), this.config.tick(`intent.${f}` as any)), (this.config.features[f] = v));
    return !isArr(feature) ? apply(feature) : feature.forEach((f) => apply(f));
  } // #EXTRA-MILE: doing the most with the least
}

export const cacheKeys = ["state", "status", "settings", "features"] as const,
  srcPaths = ["intent.src", "intent.sources", "settings.srcObject"] as const;

export type CacheKey = (typeof cacheKeys)[number];

declare module "@defs/contract" {
  interface MediaStatus {
    hostReady: boolean;
  }
}

// 88: !this.ctlr.flags.wired && force(() => fanout(this.config.status, { ...this.config.status, ...(this.ctlr.isNativeEl && getMediaStatus(this.el as any, true)) }, { skipUndef: true })); // async init proof
// 89: !this.dormant && (this.ctlr.flags.wired || !this.ctlr.isNativeEl) && this.flush();
