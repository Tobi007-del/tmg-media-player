import { BasePlug } from "../../base";
import type { PosterConfig, PosterState } from "./types";
import { POSTER_BUILD } from "./build";
import type { Controller } from "@core/controller";
import type { CtlrMedia } from "@defs/contract";
import type { REvent } from "sia-reactor";
import { silence } from "sia-reactor/modules";
import { createEl } from "@utils/dom";
import { isSameURL } from "@utils/str";

export class PosterPlug extends BasePlug<PosterConfig, PosterState> {
  public static readonly plugName = "poster";
  public static readonly BUILD = POSTER_BUILD;
  public element!: HTMLImageElement;

  constructor(ctlr: Controller, config = ctlr.settings.poster) {
    super(ctlr, config, { visible: true });
  }

  public override mount(): void {
    // Variables Assignment
    this.ctlr.DOM.poster = this.element = this.ctlr.syncImgLoadState(createEl("img", { className: "tmg-media-poster tmg-media-no-pointer tmg-media-filtered tmg-media-object", alt: "Poster Image" }));
    // Event Listeners
    this.element.addEventListener("load", () => this.ctlr.plug("settings.objectFit")?.syncPosterSize(), { signal: this.signal });
    // DOM Injection
    this.ctlr.DOM.controlsContainer?.prepend(this.element);
  }
  public override unmount(): void {
    this.element.remove();
  }

  public override wire(): void {
    // State Setters
    this.state.set("visible", (v) => this.media.type === "audio" || v, { signal: this.signal });
    // ---- Listeners
    this.state.on("visible", this.syncView, { signal: this.signal });
    // Ctlr Media Watchers
    this.media.watch("tech", () => (this.media.tech.polyfill("poster", true), this.syncView()), { init: true, signal: this.signal });
    // --------- Listeners
    this.media.on("type", this.syncView, { dedupe: true, signal: this.signal });
    this.media.on("intent.poster", this.handlePosterIntent, { capture: true, init: this.ctlr.flags.wired, initType: "set", signal: this.signal }); // #HIGHER-POWER: power arbitration
    this.media.on("state.src", () => this.syncState(true), { signal: this.signal });
    this.media.on("state.poster", ({ value }) => this.syncSrc(value), { init: this.ctlr.flags.wired, signal: this.signal });
    this.media.on("state.paused", ({ value }) => !value && this.config.eager && this.syncState(false), { init: this.ctlr.flags.wired, signal: this.signal });
    this.media.on("state.currentTime", (e) => (!this.config.eager || e.value) && !e.silent && this.ctlr.when("loadedData", e, () => this.syncState(false), this.signal), { init: this.ctlr.flags.wired, signal: this.signal }); // if strict, sets hides like html5, light Plug blocks
    this.media.on("status.loadedData", ({ value }) => value && this.captureFrame(), { init: this.ctlr.flags.wired, signal: this.signal });
    for (const k of ["ended", "teasing"] as const) this.media.on(`status.${k}`, this.syncView, { dedupe: true, signal: this.signal });
    // Post Wiring
    super.wire();
  }

  protected handlePosterIntent(e: REvent<CtlrMedia, "intent.poster">): void {
    if (e.resolved) return;
    this.media.state.poster = e.value;
    this.syncView(), this.syncSrc(); // UX boost
    e.resolve(this.name);
  }

  protected syncSrc(src = this.media.state.poster): void {
    if (!isSameURL(src, this.element.src)) (this.element.dataset.loaded = "false"), src ? (this.element.src = src) : this.element.removeAttribute("src");
  }
  protected syncView(): void {
    if (this.media.type === "audio") this.media.state.poster ||= window.TMG_MEDIA_ALT_IMG_SRC || "";
    this.media.container.classList.toggle("tmg-media-poster-visible", this.syncState());
  }
  protected syncState(bool = this.state.visible): boolean {
    return (this.state.visible = !this.media.status.teasing && (bool || (this.config.eager && this.media.status.ended)));
  }

  public async captureFrame(): Promise<void> {
    const url = this.media.state.poster;
    if (!this.config.autoCapture || !this.ctlr.isNativeEl || this.media.type === "audio" || (url && !url.endsWith(this.ctlr.hash))) return;
    const frame = await this.ctlr.plug("settings.frame")?.extract("", this.ctlr.config.light.preview.max);
    silence(() => (this.media.intent.poster = frame?.url ? frame.url + this.ctlr.hash : "")), url && URL.revokeObjectURL(url.replace(this.ctlr.hash, ""));
  }
}

export type * from "./types";
export * from "./build";

declare module "@defs/registries" {
  interface PlugRegistryMap {
    "settings.poster": typeof PosterPlug;
  }
  interface ControllerDOMMap {
    poster?: HTMLImageElement | null;
  }
}

declare module "@defs/config" {
  interface Settings {
    poster: PosterConfig;
  }
}

declare module "sia-reactor" {
  interface ReactorMeta {
    silent?: boolean; // incase temporal ain't augmented
  }
}
