import { BasePlug } from "../../base";
import type { AmbienceConfig, AmbienceState } from "./types";
import { AMBIENT_BUILD } from "./build";
import { createEl } from "@utils/dom";
import { MenuRegistry } from "@core/registries";
import { CtlrMedia } from "@defs/contract";
import { REvent } from "sia-reactor";
import { Controller } from "@core/controller";
import { isSameURL } from "@utils/str";

export class AmbiencePlug extends BasePlug<AmbienceConfig, AmbienceState> {
  public static readonly plugName = "ambience";
  public static readonly BUILD = AMBIENT_BUILD;
  public wrapper!: HTMLDivElement;
  public canvas!: HTMLCanvasElement;
  public ctx!: CanvasRenderingContext2D | null;

  constructor(ctlr: Controller, config = ctlr.settings.ambience) {
    super(ctlr, config, { snubbingAmbience: false });
  }

  public override mount(): void {
    // Variables Assignment
    this.wrapper = createEl("div", { className: "tmg-media-ambience-wrapper tmg-media-no-pointer tmg-media-filtered", ariaHidden: "true" });
    this.canvas = createEl("canvas", { className: "tmg-media-ambience-canvas tmg-media-fill" });
    this.ctx = this.canvas.getContext("2d", { alpha: false });
    // DOM Injection
    this.wrapper.append(this.canvas), this.ctlr.DOM.content?.prepend(this.wrapper);
  }
  public override unmount(): void {
    this.canvas.remove();
  }

  public override wire(): void {
    // Plug Listeners
    this.ctlr.plug("settings.poster")?.state.on("visible", ({ value }) => value && this.syncGlow(true), { signal: this.signal });
    // State Listeners
    this.state.on("snubbingAmbience", ({ value }) => this.syncDisplay(!value), { signal: this.signal });
    // Ctlr Media Watchers
    this.media.watch("tech", this.syncFeatures, { init: true, signal: this.signal });
    this.media.watch("state.poster", this.syncFeatures, { signal: this.signal });
    // ---- State --------
    for (const k of ["width", "height"] as const) this.ctlr.state.watch(`dimensions.container.${k}`, this.syncSize, { init: k === "width", signal: this.signal });
    // ---- Media Listeners
    this.media.on("type", () => this.syncGlow(), { signal: this.signal });
    this.media.on("features.ambience", ({ value }) => this.syncDisplay(!!value), { signal: this.signal });
    this.media.on("intent.ambience", this.handleAmbienceIntent, { capture: true, init: this.ctlr.flags.wired, initType: "set", signal: this.signal }); // #HIGHER-POWER: power arbitration
    this.media.on("state.currentTime", this.pulseGlow, { init: this.ctlr.flags.wired, signal: this.signal });
    // ---- Config --------
    this.ctlr.config.on("settings.ambience.opacity", this.syncFilter, { init: true, signal: this.signal });
    // Post Wiring
    super.wire();
  }

  protected handleAmbienceIntent(e: REvent<CtlrMedia, "intent.ambience">): void {
    if ((this.state.snubbingAmbience = !!e.resolved)) return;
    this.syncDisplay(e.value);
    this.media.state.ambience = e.value;
    e.resolve(this.name);
  }

  protected pulseGlow(): void {
    this.canPulse && this.ctlr.throttle("ambienceGlowing", this.syncGlow, this.config.refresh.interval, false, this.signal);
  }
  protected syncGlow(usePoster = !this.canPulse || !!this.ctlr.plug("settings.poster")?.state.visible, flush = usePoster): void {
    if (this.state.snubbingAmbience || !this.media.state.ambience || !this.media.features.ambience || !this.ctlr.state.mediaIntersecting || !this.ctx) return;
    (this.ctx.globalAlpha = flush ? 1.0 : this.config.refresh.smoothness), flush && this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    try {
      if (usePoster) {
        const seq = ++this.posterSeq,
          img = this.posterImg?.naturalWidth && isSameURL(this.posterImg.src, this.media.state.poster) ? this.ctx.drawImage(this.posterImg, 0, 0, this.canvas.width, this.canvas.height) : (this.posterImg = createEl("img", { crossOrigin: "anonymous", src: this.media.state.poster, onload: () => seq === this.posterSeq && this.ctx?.drawImage(img as HTMLImageElement, 0, 0, this.canvas.width, this.canvas.height) }));
      } else if (!this.ctlr.isNativeEl || this.media.element.readyState < 1) return;
      else this.ctx.drawImage(this.media.element as HTMLVideoElement, 0, 0, this.canvas.width, this.canvas.height);
    } catch (e) {
      this.ctlr.log(e, "error"); // #LESS: error not worth notifying
    }
  }
  private posterImg?: HTMLImageElement;
  private posterSeq = 0;

  protected syncSize(): void {
    const ar = this.ctlr.state.dimensions.container.width / this.ctlr.state.dimensions.container.height;
    if (ar >= 1) (this.canvas.width = 4), (this.canvas.height = Math.max(2, Math.round(4 / ar)));
    else (this.canvas.height = 4), (this.canvas.width = Math.max(2, Math.round(4 * ar)));
    this.syncGlow(undefined, true);
  }
  protected syncDisplay(show: boolean): void {
    this.canvas.style.display = !show ? "none" : "block";
    show && this.media.status.readyState && this.syncGlow(undefined, true);
  }
  protected syncFilter(): void {
    this.canvas.style.opacity = String(this.config.opacity);
  }

  public get canPulse(): boolean {
    return this.ctlr.isNativeEl && this.media.type !== "audio";
  }

  public syncFeatures(): void {
    this.media.tech.polyfill("ambience", !this.canPulse ? !!this.media.state.poster : true);
  }

  protected override registerMenu(): void {
    this.ctlr.plug("settings.panel")?.menu?.registerBefore(MenuRegistry.get("settings.ambience")?.(this));
  }
}

export type * from "./types";
export * from "./build";

declare module "@defs/registries" {
  interface PlugRegistryMap {
    "settings.ambience": typeof AmbiencePlug;
  }
}

declare module "@defs/config" {
  interface Settings {
    ambience: AmbienceConfig;
  }
}
