import { RangeInput, RangeInputDiv, type RangeState } from "@components/rangeInput";
import type { TimelineConfig } from "./types";
import type { Controller } from "@core/controller";
import type { REvent } from "sia-reactor";
import type { CtlrMedia } from "@defs/contract";
import { formatMediaTime } from "@utils/time";
import { IS_MOBILE } from "@utils/env";
import { getMediaMax as getMax, getMediaProgress as getProgress, getMediaTime as getTime } from "@utils/time";
import { createEl } from "@utils/dom";
import { setTimeout, requestAnimationFrame } from "@utils/fn";
import { safeNum } from "@utils/num";
import { isBool } from "@t007/utils";
import { silence } from "sia-reactor/modules";

export class Timeline extends RangeInput<TimelineConfig> {
  public static readonly componentName = "timeline"; // enforced name
  public static readonly isControl: boolean = true;
  public marksActive = true;
  public chaptersWrapper!: HTMLDivElement;
  public previewContainer!: HTMLDivElement;
  public previewImg!: HTMLDivElement;
  public previewCanvas!: HTMLCanvasElement;
  public thumbnailImg!: HTMLDivElement;
  public thumbnailCanvas!: HTMLCanvasElement;
  public previewCtx: CanvasRenderingContext2D | null = null;
  public thumbnailCtx: CanvasRenderingContext2D | null = null;
  protected wasPaused = false;
  protected scrubbingId = -1;
  protected get plug() {
    return this.ctlr.plug("settings.time");
  }

  constructor(ctlr: Controller, config = ctlr.settings.controlPanel.timeline as Partial<TimelineConfig>) {
    super(ctlr, config);
  }

  public override create() {
    // Variables Assignments
    this.element = super.create();
    this.el.dataset.controlId = this.name;
    this.previewContainer = createEl("div", { className: "tmg-media-preview-container tmg-media-no-pointer" });
    this.previewImg = createEl("div", { className: "tmg-media-preview" });
    this.previewCanvas = createEl("canvas", { className: "tmg-media-preview" });
    this.previewCtx = this.previewCanvas.getContext("2d", { alpha: false });
    this.thumbnailImg = createEl("div", { className: "tmg-media-thumbnail tmg-media-no-pointer tmg-media-filtered tmg-media-object" });
    this.thumbnailCanvas = createEl("canvas", { className: "tmg-media-thumbnail tmg-media-no-pointer tmg-media-filtered tmg-media-object" });
    this.thumbnailCtx = this.thumbnailCanvas.getContext("2d", { alpha: false });
    // DOM Injection
    this.el.classList.add("tmg-media-timeline-container"), this.barsWrapper.classList.add("tmg-media-timeline-bars-wrapper", "tmg-media-timeline"), this.thumbEl.classList.add("tmg-media-timeline-thumb");
    this.previewContainer.append(this.previewImg, this.previewCanvas);
    return this.el.append(this.previewContainer), this.el; // parent handled element assignment
  }

  public override mount(): void {
    this.ctlr.DOM.controlsContainer?.prepend(this.thumbnailImg, this.thumbnailCanvas);
  }

  public override wire(): void {
    super.wire();
    // Event Listeners
    for (const ev of ["loadeddata", "seeked"]) this.media.pseudoElement.addEventListener(ev, this.syncCanvases, { signal: this.signal });
    // State Listeners
    this.state.on("scrubbing", this.handleScrubbing, { signal: this.signal });
    this.state.on("previewing", ({ value }) => (value ? (this.clearCanvases(), this.media.container.classList.add("tmg-media-previewing")) : setTimeout(() => this.media.container.classList.remove("tmg-media-previewing"), 0, this.signal)), { signal: this.signal });
    this.state.on("cancelScrub", ({ value }) => this.ctlr.plug("settings.notifiers")?.comp("cancelScrubNotifier")?.[value ? "active" : "inactive"](), { signal: this.signal });
    // Config --------
    this.config.on("previewValue", this.syncPreviewText, { init: true, signal: this.signal });
    this.config.on("previews", this.syncPreviews, { init: true, dedupe: true, signal: this.signal });
    this.config.on("autopause", ({ value }) => [this.thumbnailCanvas, this.thumbnailImg].forEach((el) => el.classList.toggle("tmg-media-control-hidden", !value)), { init: true, signal: this.signal });
    this.config.on("compact", ({ value }) => this.el.classList.toggle("tmg-media-control-compact", value), { init: true, signal: this.signal });
    const syncMarks = () => this.syncMarks();
    for (const p of ["bufferMarks", "playedMarks", "advertMarks"] as const) this.config.on(p, syncMarks, { dedupe: true, signal: this.signal });
    // Ctlr Media Listeners
    this.media.on("tech", this.syncPreviews, { signal: this.signal });
    this.media.on("state.src", () => this.clearCanvases(true), { signal: this.signal });
    this.media.on("state.paused", ({ value }) => (!value ? this.ctlr.RAFLoop(`${this.config.label}Updating`, this.syncValue, this.signal) : this.ctlr.cancelRAFLoop(`${this.config.label}Updating`)), { init: this.ctlr.flags.wired, signal: this.signal });
    this.media.on("state.currentTime", this.handleCurrentTime, { init: this.ctlr.flags.wired, signal: this.signal });
    this.media.on("intent.currentTime", this.handleCurrentTime, { signal: this.signal }); // #APPRENTICE: folklore embodiment
    this.media.on("status.buffered", this.handleBufferedStatus, { init: this.ctlr.flags.wired, signal: this.signal });
    this.media.on("status.played", () => this.config.playedMarks && this.syncMarks(), { signal: this.signal });
    this.media.on("status.adPoints", () => this.config.advertMarks && this.syncMarks(), { signal: this.signal });
    this.media.on("status.duration", ({ value }) => (this.el.ariaValueMax = String(Math.floor(value))), { init: this.ctlr.flags.wired, signal: this.signal });
    this.media.on("status.error", ({ value }) => value && this.syncChunks("buffer", 0), { init: this.ctlr.flags.wired, signal: this.signal });
    this.media.on("status.isLive", ({ value }) => (this.config.readonly = value && !this.media.status.canSeekLive), { init: this.ctlr.flags.wired, signal: this.signal });
    this.media.on("status.canSeekLive", ({ value }) => (this.config.readonly = !value && !!this.media.status.isLive), { init: this.ctlr.flags.wired, signal: this.signal });
    this.media.on("settings.metadata.chapterInfo", (e) => (e.currentTarget.value.length < 2 ? (this.config.divs = []) : this.ctlr.when("duration", e, this.syncChapters, this.signal)), { init: this.ctlr.flags.wired, signal: this.signal });
    // ---- State --------
    for (const k of ["width", "height"] as const) this.ctlr.state.on(`dimensions.object.${k}`, ({ value }) => ((this.thumbnailCanvas[k] = value), this.state.scrubbing && this.ctlr.state.stall(this.syncCanvases)), { init: true, signal: this.signal });
    // ---- Config --------
    for (const k of ["format", "mode"] as const) this.ctlr.config.on(`settings.time.${k}`, this.syncPreviewText, { init: k === "mode", dedupe: true, signal: this.signal });
  }
  protected override scrub(value: number, bypass?: boolean): boolean {
    return super.scrub(value, bypass) ? (!bypass && (this.media.intent.currentTime = safeNum(getTime(this.media, this.config.value / 100))), true) : false;
  }

  protected handleCurrentTime({ value, rejectable, resolved }: REvent<CtlrMedia, "state.currentTime" | "intent.currentTime">): void {
    if (this.state.scrubbing || (rejectable && !resolved)) return; // shouldn't mind `.scrubbing`; it's binded to `intent.currentTime` but base class `.value` just renders faster
    this.media.state.paused && this.syncValue(false, value);
    this.el.ariaValueText = `${formatMediaTime({ time: value, format: "human-long" })} of ${formatMediaTime({ time: this.media.status.duration, format: "human-long" })}`;
  } // !(a full embodiment) for near native range perf but close enough

  protected handleBufferedStatus({ value }: REvent<CtlrMedia, "status.buffered">): void {
    this.config.bufferMarks && this.syncMarks();
    for (let i = 0; i < value.length; i++) if (value.start(value.length - 1 - i) < this.media.state.currentTime) return void this.syncChunks("buffer", this.getPosValue(safeNum(value.end(value.length - 1 - i) / getMax(this.media))));
  }

  public syncValue(auto = true, value = this.media.state.currentTime): void {
    if ((!auto || this.ctlr.state.mediaIntersecting) && !this.state.scrubbing) this.config.value = safeNum(getProgress(this.media, value)) * 100; // (value / safeNum(this.media.status.duration, 60))
  }

  protected handleScrubbing({ value }: REvent<RangeState, "scrubbing">): void {
    this.media.container.classList.toggle("tmg-media-scrubbing", value);
    if (!value) return this.config.autopause && silence(() => (this.media.intent.paused = this.wasPaused)), cancelAnimationFrame(this.scrubbingId), this.ctlr.plug("settings.notifiers")?.comp("scrubNotifier")?.inactive();
    this.wasPaused = this.media.state.paused;
    this.scrubbingId = requestAnimationFrame(() => (this.config.autopause && silence(() => (this.media.intent.paused = true)), IS_MOBILE && this.ctlr.plug("settings.notifiers")?.comp("scrubNotifier")?.active()), this.signal);
    this.clearCanvases();
  }

  public override stopScrubbing(): void {
    if (!this.state.scrubbing) return;
    if (!this.state.cancelScrub) {
      this.media.intent.currentTime = getTime(this.media, this.config.value / 100);
      Math.abs(this.currThumbPos - this.lastThumbPos) > 0.005 && this.ctlr.plug("settings.temporal")?.teachBasics();
    }
    super.stopScrubbing();
  }

  protected onInput(_e: MouseEvent | PointerEvent, pos: number): void {
    const handle = () => {
      this.syncElPos(this.previewContainer, !this.config.compact ? pos : 0.5, false, true);
      const previews = this.config.previews,
        type = this.media.container.dataset.previewType;
      if (type === "sprite" && previews && !isBool(previews) && previews.cols && previews.rows) {
        const frameIndex = Math.floor((pos * getMax(this.media)) / (previews.spf || 1)) || 1,
          { cols, rows } = previews,
          clampedI = Math.min(frameIndex, cols * rows - 1),
          xPercent = ((clampedI % cols) * 100) / (cols - 1 || 1),
          yPercent = (Math.floor(clampedI / cols) * 100) / (rows - 1 || 1);
        if (!this.config.compact) this.settings.css.currentPreviewPosition = `${xPercent}% ${yPercent}%`;
        if (this.state.scrubbing && this.config.autopause) this.settings.css.currentThumbnailPosition = `${xPercent}% ${yPercent}%`;
      } else if (type === "image" && previews && !isBool(previews) && previews.address) {
        const frameIndex = Math.floor((pos * getMax(this.media)) / (previews.spf || 1)) || 1,
          url = `url(${previews.address.replace("$", String(frameIndex))})`;
        if (!this.config.compact) this.settings.css.currentPreviewUrl = url;
        if (this.state.scrubbing && this.config.autopause) this.settings.css.currentThumbnailUrl = url;
      } else if (previews && !this.ctlr.state.frameReadyPromise) this.media.pseudoElement.currentTime = safeNum(getTime(this.media, pos));
    };
    this.ctlr.throttle(`${this.config.label}Previewing`, handle, 30);
  }

  public syncChapters(): void {
    const divs: RangeInputDiv[] = [],
      chaps = this.media.settings.metadata.chapterInfo;
    for (let i = 0, len = chaps.length; i < len; i++) divs.push({ value: (chaps[i].startTime / getMax(this.media)) * 100, label: chaps[i].title });
    this.config.divs = divs;
  }
  public syncPreviews(): void {
    const value = this.config.previews === true ? {} : this.config.previews,
      manual = value && value.address && (value.spf || (value.cols && value.rows)),
      type = (this.media.container.dataset.previewType = manual ? (value.cols && value.rows ? "sprite" : "image") : value ? "canvas" : "none");
    this.media.container.classList.toggle("tmg-media-no-previews", !value || ((this.media.type === "audio" || !this.ctlr.isNativeTech) && type === "canvas"));
    if (type === "sprite" && value && value.address) this.settings.css.currentPreviewUrl = this.settings.css.currentThumbnailUrl = `url(${value.address})`;
    else if (type !== "none") this.settings.css.currentPreviewPosition = this.settings.css.currentThumbnailPosition = "center";
  }
  public syncPreviewText(): void {
    this.previewContainer.dataset.previewText = `${this.plug?.toTimeText(getTime(this.media, this.config.previewValue / 100), true) || ""}  ${this.getValueChunk(this.config.previewValue)?.label || ""}`.trim();
  }
  public syncCanvases(): void {
    if (!this.previewCtx || !this.thumbnailCtx || !this.media.status.loadedData || this.ctlr.state.frameReadyPromise || this.media.pseudoElement.readyState < 2) return;
    const sync = () => {
      this.previewCanvas.width = this.previewCanvas.clientWidth || this.previewCanvas.width;
      this.previewCanvas.height = this.previewCanvas.clientHeight || this.previewCanvas.height;
      if (!this.config.compact) this.previewCtx!.drawImage(this.media.pseudoElement as HTMLVideoElement, 0, 0, this.previewCanvas.width, this.previewCanvas.height);
      if (this.state.scrubbing && this.config.autopause) this.thumbnailCtx!.drawImage(this.media.pseudoElement as HTMLVideoElement, 0, 0, this.thumbnailCanvas.width, this.thumbnailCanvas.height);
    };
    this.ctlr.throttle("canvasPreviewSync", sync, 33);
  }
  public clearCanvases(bool = this.media.container.dataset.previewType === "canvas" && this.media.pseudoElement.readyState < 1): void {
    if (bool) this.ctlr.setCanvasFallback(this.previewCanvas, this.previewCtx), this.ctlr.setCanvasFallback(this.thumbnailCanvas, this.thumbnailCtx);
  }

  protected override syncDivs(divs = this.config.divs): void {
    super.syncDivs(divs);
    for (let i = 0, len = this.chunks.length; i < len; i++) {
      const c = this.chunks[i];
      c.el.classList.add("tmg-media-timeline-chapter"), c.base.classList.add("tmg-media-timeline-base-bar", "tmg-media-timeline-bar"), c.preview.classList.add("tmg-media-timeline-preview-bar", "tmg-media-timeline-bar"), c.value.classList.add("tmg-media-timeline-played-bar", "tmg-media-timeline-bar");
      c.el.insertBefore((c.buffer = createEl("div", { className: "tmg-media-range-bar tmg-media-no-pointer tmg-media-buffered-bar tmg-media-timeline-buffered-bar tmg-media-timeline-bar" })), c.value);
    }
    this.handleBufferedStatus({ value: this.media.status.buffered } as REvent<CtlrMedia, "status.buffered">);
  }
  protected override syncMarks(marks = this.config.marks): void {
    if (!this.hasExtMarks) return super.syncMarks(marks);
    !this.media.status.loadedMetadata && super.syncMarks(marks); // immediacy
    const handle = (agg = [...marks], { buffered: bufs, played: plys, adPoints: pnts } = this.media.status, max = getMax(this.media)) => {
      if (this.config.playedMarks)
        for (let i = 0, len = plys.length; i < len; i++) {
          const start = plys.start(i),
            end = plys.end(i);
          agg.push({ start: (start / max) * 100, end: (end / max) * 100, label: `${formatMediaTime({ time: start })}${end > start + 1 ? ` - ${formatMediaTime({ time: end })}` : ""}  Played`, type: "played" });
        }
      if (this.config.bufferMarks)
        for (let i = 0, len = bufs.length; i < len; i++) {
          const start = bufs.start(i),
            end = bufs.end(i);
          agg.push({ start: (start / max) * 100, end: (end / max) * 100, label: `${formatMediaTime({ time: start })}${end > start + 1 ? ` - ${formatMediaTime({ time: end })}` : ""}  Loaded`, type: "buffered" });
        }
      if (this.config.advertMarks) for (let i = 0, len = pnts.length; i < len; i++) agg.push({ start: (pnts[i] / max) * 100, label: `Advert at ${formatMediaTime({ time: pnts[i] })}`, type: "advert" });
      super.syncMarks(agg); // all weightless logic
    };
    this.ctlr.when("duration", undefined, handle, this.signal);
  }
  public get hasExtMarks(): boolean {
    return this.config.bufferMarks || this.config.playedMarks || this.config.advertMarks;
  }
}

export type * from "./types";

declare module "@defs/registries" {
  interface ComponentRegistryMap {
    timeline: typeof Timeline;
  }
}
