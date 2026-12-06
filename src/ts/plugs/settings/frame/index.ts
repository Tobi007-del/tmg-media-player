import { BasePlug } from "../../base";
import type { FrameConfig } from "./types";
import { FRAME_BUILD } from "./build";
import { getDominantColor, getRGBBri, getRGBSat } from "@utils/color";
import { createEl, srcToImg } from "@utils/dom";
import { clamp, safeNum } from "@utils/num";
import { parseCSSTime } from "@utils/str";
import { formatMediaTime } from "@utils/time";
import { setTimeout } from "@utils/fn";
import { getMediaMin, getMediaMax } from "@utils/time";
import { NIL } from "sia-reactor";
import { withMeta } from "sia-reactor/utils";

export class FramePlug extends BasePlug<FrameConfig> {
  public static readonly plugName = "frame";
  public static readonly BUILD = FRAME_BUILD;
  public exportCanvas: HTMLCanvasElement = createEl("canvas");
  public exportCtx: CanvasRenderingContext2D = this.exportCanvas.getContext("2d", { alpha: false })!;

  public override wire(): void {
    // Ctlr Media Watchers
    this.media.watch("tech", this.syncFeatures, { init: true, signal: this.signal });
    // ---- Config --------
    this.ctlr.config.watch("settings.frame.disabled", this.syncFeatures, { signal: this.signal });
    // Post Wiring
    this.ctlr.learn("capture", { fn: (e?: KeyboardEvent) => this.capture(e?.altKey ? "monochrome" : "") }, this.signal);
    this.ctlr.learn("timeStepFwd", { fn: () => this.moveFrame("forwards"), keyboard: { phase: "keydown" } }, this.signal);
    this.ctlr.learn("timeStepBwd", { fn: () => this.moveFrame("backwards"), keyboard: { phase: "keydown" } }, this.signal);
    super.wire();
  }

  public async extract(display: "" | "monochrome", time?: number, raw?: false, min?: number, source?: HTMLVideoElement | HTMLImageElement): Promise<{ blob: Blob | null; url: string }>;
  public async extract(display: "" | "monochrome", time?: number, raw?: true, min?: number, source?: HTMLVideoElement | HTMLImageElement): Promise<{ canvas: HTMLCanvasElement; context: CanvasRenderingContext2D }>;
  public async extract(display: string = "", time = safeNum(this.media.state.currentTime), raw = false, min = 0, source: HTMLVideoElement | HTMLImageElement = (this.ctlr.isNativeTech ? this.media.pseudoElement : this.media.element) as HTMLVideoElement): Promise<any> {
    const isImg = source instanceof HTMLImageElement;
    if (!isImg && !this.media.features.frameCapture) return raw ? { canvas: this.exportCanvas, context: (this.exportCtx.clearRect(0, 0, this.exportCanvas.width, this.exportCanvas.height), this.exportCtx) } : { blob: null, url: "" };
    if (!isImg && source !== this.media.element) {
      while (this.ctlr.state.frameReadyPromise) await this.ctlr.state.frameReadyPromise; // wait for it to get set by last getter
      const wait = (ev = "seeked") => (this.ctlr.state.frameReadyPromise = new Promise<null>((res, _, cb = () => (clearTimeout(t), res(null)), t?: any) => ([ev, "error"].forEach((e) => source.addEventListener(e, cb, { once: true, signal: this.signal })), (t = setTimeout(cb, 10000, this.signal))))); // me sef no small, been burned
      if (source.readyState < 1) this.ctlr.state.frameReadyPromise = await wait("loadedmetadata");
      const seeking = source.readyState && (Math.abs(source.currentTime - (time = Math.max(time, 0.01))) >= 0.01 || source.seeking || source.readyState < 2);
      if (seeking) wait(), (source.currentTime = time), (this.ctlr.state.frameReadyPromise = await this.ctlr.state.frameReadyPromise); // small epsilon tolerance for video time comparison - 0.01(10ms)
    }
    if (!isImg) (this.exportCanvas.width = source.videoWidth || min), (this.exportCanvas.height = source.videoHeight || min);
    else (this.exportCanvas.width = source.naturalWidth || min), (this.exportCanvas.height = source.naturalHeight || min);
    this.exportCtx.filter = `${withMeta({ live: true }, () => this.settings.css.filter as string)}${display === "monochrome" ? " grayscale(100%)" : ""}`;
    this.exportCtx.drawImage(source, 0, 0, this.exportCanvas.width, this.exportCanvas.height), (this.exportCtx.filter = "none");
    if (raw === true) return { canvas: this.exportCanvas, context: this.exportCtx };
    let blob: Blob | null | false | 0 = null;
    try {
      blob = (this.exportCanvas.width || this.exportCanvas.height) && (await new Promise<Blob | null>((res) => this.exportCanvas.toBlob(res)));
    } catch (err) {
      this.ctlr.log(err, "error"); // #LESS: error not worth notifying
    }
    return { blob: blob || null, url: blob ? URL.createObjectURL(blob) : "" };
  }

  public async capture(display: "" | "monochrome" = "", time = safeNum(this.media.state.currentTime), usePoster = this.ctlr.plug("settings.poster")?.state.visible): Promise<void> {
    if (!usePoster && !this.media.features.frameCapture) return;
    this.ctlr.notify?.("capture"); // #STALLING: necessary optimistic distraction
    const tTxt = formatMediaTime({ time, format: "human", showMs: true });
    let fTxt = `${this.media.type} ${usePoster ? "poster" : "frame"}${display === "monochrome" ? " in b&w" : ""}${usePoster ? "" : ` at ${tTxt}`}`;
    const tId = this.ctlr.toast?.loading(`Capturing ${fTxt}...`, { delay: parseCSSTime(this.settings.css.notifierAnimationTime), image: window.TMG_MEDIA_ALT_IMG_SRC, tag: `tmg-${this.media.settings.metadata.title ?? "Video"}fcpa${tTxt}${display}`, signal: this.signal, ...this.config.toast }),
      frame = await this.extract(display, time, false, 0, (usePoster && (await srcToImg(this.media.state.poster).catch((err) => (usePoster = void this.ctlr.log(err, "error"))))) || (this.media.element as HTMLVideoElement)),
      filename = `${this.media.settings.metadata.title ?? this.media.type}_${usePoster ? "poster" : "frame"}${display === "monochrome" ? `_black&white` : ""}${usePoster ? "" : `_at_${tTxt}`}.png`.replace(/[\/:*?"<>|\s]+/g, "_"); // system filename safe
    fTxt = `${this.media.type} ${usePoster ? "poster" : "frame"}${display === "monochrome" ? " in b&w" : ""}${usePoster ? "" : ` at ${tTxt}`}`;
    const Save = () => (this.ctlr.toast?.loading(tId, { render: `Saving ${fTxt}`, actions: false }), createEl("a", { href: frame.url, download: filename })?.click?.(), this.ctlr.toast?.success(tId, { delay: 1000, render: `Saved ${fTxt}`, actions: false }));
    const Share = () => {
      this.ctlr.toast?.loading(tId, { render: `Sharing ${fTxt}`, actions: false });
      navigator.share?.({ title: this.media.settings.metadata.title ?? "Video", text: `Captured ${fTxt}`, files: [new File([frame.blob!], filename, { type: frame.blob!.type })] }).then(
        () => this.ctlr.toast?.success(tId, { render: `Shared ${fTxt}`, actions: false }),
        () => this.ctlr.toast?.error(tId, { render: `Failed sharing ${fTxt}`, autoClose: this.config.toast.autoClose, actions: { Save } })
      ) || this.ctlr.toast?.warn(tId, { delay: 1000, render: `Couldn't share ${fTxt}`, autoClose: this.config.toast.autoClose, actions: { Save } });
    };
    frame?.url ? this.ctlr.toast?.success(tId, { render: `Captured ${fTxt}`, image: frame.url, actions: { Save, Share }, onClose: () => URL.revokeObjectURL(frame.url), autoClose: this.config.toast.autoClose }) : this.ctlr.toast?.error(tId, { render: `Failed capturing ${fTxt}` });
  }

  public async getGoodTime({ time: t = safeNum(this.media.state.currentTime), searchDuration: s = this.config.main.searchDuration, saturation: sat = this.config.main.minSaturation, brightness: bri = this.config.main.minBrightness } = NIL): Promise<number | undefined> {
    const end = clamp(getMediaMin(this.media), t + s, getMediaMax(this.media)),
      seq = ++this.findSeq;
    for (; t <= end; t += 0.333) {
      if (seq !== this.findSeq) return;
      const rgb = await getDominantColor((await this.extract("", t, true, 1)).canvas, "rgb", true);
      if (rgb && getRGBBri(rgb) > bri && getRGBSat(rgb) > sat) return t; // <= FIRST legit content frame
    }
    return;
  }
  private findSeq = 0;

  public async getMainColor(time?: number, poster = this.config.main.usePoster || !this.media.features.frameCapture || !this.media.status.loadedData ? this.media.state.poster : "", config?: Parameters<typeof this.getGoodTime>[0]): Promise<string | null> {
    try {
      return await getDominantColor(poster ? await srcToImg(poster) : (await this.extract("", time ?? (await this.getGoodTime(config)), true, 1)).canvas);
    } catch (err) {
      return this.ctlr.log(err, "error"), null; // #LESS: error not worth notifying
    }
  }

  public moveFrame(dir: "forwards" | "backwards" = "forwards"): void {
    this.media.state.paused && this.ctlr.throttle("frameStepping", () => (this.media.intent.currentTime = clamp(getMediaMin(this.media), Math.round(this.media.state.currentTime * this.config.fps) + (dir === "backwards" ? -1 : 1), Math.floor(getMediaMax(this.media) * this.config.fps)) / this.config.fps), Math.round(1000 / this.config.fps));
  }

  public syncFeatures(): void {
    this.media.tech.polyfill("frameCapture", this.ctlr.isNativeEl && this.media.type === "video", this.config.disabled);
  }
} // Video only

export type * from "./types";
export * from "./build";

declare module "@defs/registries" {
  interface PlugRegistryMap {
    "settings.frame": typeof FramePlug;
  }
}

declare module "@defs/config" {
  interface Settings {
    frame: FrameConfig;
  }
}

declare module "@defs/contract" {
  interface MediaFeaturesExt {
    frameCapture: boolean;
  }
}
