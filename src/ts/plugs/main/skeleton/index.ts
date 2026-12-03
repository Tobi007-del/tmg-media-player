import { BasePlug } from "../../base";
import type { SkeletonConfig } from "./types";
import { SKELETON_BUILD } from "./build";
import type { REvent } from "sia-reactor";
import type { CtlrMedia } from "@defs/contract";
import { assignEl } from "@utils/dom";
import { capitalize } from "@utils/str";
import { setTimeout } from "@utils/fn";
import { IS_MOBILE } from "@utils/env";
import { MenuRegistry } from "@core/registries";
import { isStr } from "@utils/obj";

export class SkeletonPlug extends BasePlug<SkeletonConfig> {
  public static readonly plugName = "skeleton";
  public static readonly BUILD = SKELETON_BUILD;
  public static readonly isCore: boolean = true;
  public static readonly isMain: boolean = true;
  public rootEl = document.body;

  public override mount(): void {
    // Properties Assignment
    assignEl(this.media.container, { role: "region", ariaLabel: `${capitalize(this.media.type)} Player`, className: `tmg-${this.media.type}-container tmg-media-container tmg-host-container${IS_MOBILE ? " tmg-media-mobile" : ""}${this.media.state.paused ? " tmg-media-paused" : ""}` }, { textKind: "captions", volumeLevel: "muted", brightnessLevel: "dark", objectFit: "contain" });
    assignEl(this.media.pseudoContainer, { role: "status", className: `tmg-pseudo-${this.media.type}-container tmg-pseudo-media-container tmg-host-container` });
    assignEl(this.media.pseudoElement, { ariaHidden: "true", className: `tmg-pseudo-${this.media.type} tmg-pseudo-media tmg-host`, muted: true, autoplay: false });
    // DOM Injection
    this.media.pseudoContainer.appendChild(this.media.pseudoElement);
    this.media.element.parentElement?.insertBefore(this.media.container, this.media.element);
    this.injectInterface(), this.ctlr.DOM.content?.prepend(this.media.element);
  }
  public override unmount(): void {
    if (this.media.pseudoElement.isConnected) this.media.element.isConnected && this.exitPseudoMode(true), this.media.container.remove();
    else if (this.media.element.isConnected) this.media.container.parentElement?.replaceChild(this.media.element, this.media.container);
  }

  public override wire(): void {
    // Ctlr Media Listeners
    this.media.on("state.paused", this.handlePaused, { init: this.ctlr.flags.wired, signal: this.signal });
    // this.media.on("intent.paused", this.handlePaused, { signal: this.signal }); // #APPRENTICE: folklore embodiment
    this.media.on("state.poster", ({ value }) => (this.settings.css.currentPosterUrl = `url(${value})`), { signal: this.signal });
    this.media.on("state.live", ({ value }) => this.media.container.classList.toggle("tmg-media-live", value), { init: true, signal: this.signal }); // #BLIND SPOT: numb reactive edge case
    this.media.on("status.ended", ({ value }) => this.media.container.classList.toggle("tmg-media-replay", value), { init: this.ctlr.flags.wired, signal: this.signal });
    this.media.on("status.isLive", ({ value }) => this.media.container.classList.toggle("tmg-media-is-live", value), { init: true, signal: this.signal }); // #BLIND SPOT: numb reactive edge case
    this.media.on("status.waiting", ({ value }) => this.media.container.classList.toggle("tmg-media-buffering", value), { init: this.ctlr.flags.wired, signal: this.signal });
    this.media.on("status.loadedMetadata", this.handleLoadedMetadataStatus, { init: this.ctlr.flags.wired, signal: this.signal });
    // ---- State --------
    this.ctlr.state.on("readyState", ({ value }) => (this.media.container.dataset.readyTier = "x".repeat(value)), { init: true, signal: this.signal });
    // Post Wiring
    super.wire();
  }

  protected injectInterface(): void {
    !this.ctlr.queryDOM(".tmg-media-content-wrapper") && this.media.container.insertAdjacentHTML("beforeend", `<div class="tmg-media-content-wrapper"><div class="tmg-media-content tmg-media-fill tmg-media-curve tmg-media-flex-center"><div class="tmg-media-controls-container tmg-media-fill"> <div class="tmg-media-curtain tmg-media-no-pointer tmg-media-top-curtain"></div><div class="tmg-media-curtain tmg-media-no-pointer tmg-media-bottom-curtain"></div><div class="tmg-media-curtain tmg-media-no-pointer tmg-media-cover-curtain"></div></div></div></div>`);
    this.ctlr.DOM.contentWrapper = this.ctlr.queryDOM(".tmg-media-content-wrapper");
    this.ctlr.DOM.content = this.ctlr.queryDOM(".tmg-media-content");
    this.ctlr.DOM.controlsContainer = this.ctlr.queryDOM(".tmg-media-controls-container");
  }

  protected handlePaused({ value, resolved, rejectable }: REvent<CtlrMedia, "state.paused" | "intent.paused">): void {
    if (rejectable && !resolved) return;
    if (!rejectable && !value && this.config.exclusivePlay.value) for (const media of this.media.container.ownerDocument.querySelectorAll<HTMLMediaElement>(isStr(this.config.exclusivePlay.value) ? this.config.exclusivePlay.value : "video, audio")) media !== this.media.element && !media.paused && media.pause();
    this.media.container.classList.toggle("tmg-media-paused", value);
  }

  protected handleLoadedMetadataStatus({ value }: REvent<CtlrMedia, "status.loadedMetadata">, src = this.media.element.currentSrc): void {
    this.media.pseudoElement.crossOrigin = this.media.element.crossOrigin;
    value && src && this.ctlr.isNativeTech ? (this.media.pseudoElement.src = src) : this.media.pseudoElement.removeAttribute("src");
  }

  public enterPseudoMode(): void {
    if (this.ctlr.state.pseudoActive) return;
    (this.ctlr.state.pseudoActive = true), (this.media.pseudoElement.id = this.media.element.id), (this.media.element.id = "");
    this.media.pseudoElement.className += " " + this.media.element.className.replace(/tmg-(?:media|video|audio|host)/g, "");
    this.media.pseudoContainer.className += " " + this.media.container.className.replace(/tmg-(?:media|video|audio|host)-container/g, "");
    this.media.container.parentElement?.insertBefore(this.media.pseudoContainer, this.media.container), this.rootEl.append(this.media.container);
  }

  public exitPseudoMode(destroy = false): void {
    if (!this.ctlr.state.pseudoActive) return;
    (this.ctlr.state.pseudoActive = false), (this.media.element.id = this.media.pseudoElement.id), (this.media.pseudoElement.id = "");
    this.media.pseudoElement.className = `tmg-pseudo-${this.media.type} tmg-pseudo-media tmg-host`;
    this.media.pseudoContainer.className = `tmg-pseudo-${this.media.type}-container tmg-pseudo-media-container tmg-host-container`;
    this.media.pseudoContainer.parentElement?.replaceChild(destroy ? this.media.element : this.media.container, this.media.pseudoContainer);
  }

  protected registerMenu(): void {
    setTimeout(() => super.registerMenu(), 0, this.signal), this.ctlr.plug("settings.panel")?.menu?.registerBefore(MenuRegistry.get("actions")?.(this.ctlr));
  }
}

export type * from "./types";
export * from "./build";

declare module "@defs/registries" {
  interface PlugRegistryMap {
    skeleton: typeof SkeletonPlug;
  }
  interface ControllerDOMMap {
    contentWrapper?: HTMLDivElement | null;
    content?: HTMLDivElement | null;
    controlsContainer?: HTMLDivElement | null;
  }
}

declare module "@defs/config" {
  interface CtlrConfig {
    skeleton: SkeletonConfig;
  }
}
