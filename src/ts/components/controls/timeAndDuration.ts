import { BaseComponent, ComponentState } from "@components/base";
import { addSafeClicks, createEl } from "@utils/dom";
import { formatActionTooltip } from "@utils/keys";
import { silence } from "sia-reactor/modules";

export type TimeAndDurationConfig = undefined;

export class TimeAndDurationButton extends BaseComponent<TimeAndDurationConfig, ComponentState, HTMLButtonElement> {
  public static readonly componentName: string = "timeAndDuration";
  public static readonly isControl: boolean = true;
  protected time!: HTMLElement;
  protected bridge!: HTMLElement;
  protected duration!: HTMLElement;
  protected get plug() {
    return this.ctlr.plug("settings.time");
  }

  public override create() {
    // Variables Assignments
    this.element = createEl("button", { className: "tmg-media-time-and-duration-btn tmg-media-control-text-btn tmg-media-show-in-micro" }, { draggableControl: "", controlId: this.name });
    this.time = createEl("span", { className: "tmg-media-current-time", textContent: "-:--" });
    this.bridge = createEl("span", { className: "tmg-media-time-bridge", textContent: "/" });
    this.duration = createEl("span", { className: "tmg-media-duration-time", textContent: "-:--" });
    // DOM Injection
    return this.el.append(this.time, this.bridge, this.duration, createEl("span", { className: "tmg-media-live-badge", textContent: "Live" })), this.element;
  }

  public override wire(): void {
    // Event Listeners
    addSafeClicks(this.element, this.handleClick, this.handleDblClick, { signal: this.signal });
    // Ctlr Media Listeners
    this.media.on("state.currentTime", this.syncTime, { signal: this.signal });
    this.media.on("status.duration", this.syncDuration, { signal: this.signal });
    for (const p of ["state.live", "status.isLive"] as const) this.media.on(p, this.syncARIA, { dedupe: true, signal: this.signal });
    // ---- Config --------
    this.ctlr.config.on("settings.time.mode", () => (this.syncTime(), this.syncARIA()), { init: true, signal: this.signal });
    this.ctlr.config.on("settings.time.format", () => (this.syncUI(), this.syncARIA()), { signal: this.signal });
    for (const p of ["keys.shortcuts.timeMode", "voice.commands.timeMode", "keys.shortcuts.timeFormat", "voice.commands.timeFormat"] as const) this.ctlr.config.on(`settings.${p}`, this.syncARIA, { dedupe: true, signal: this.signal });
  }

  protected handleClick(): void {
    !this.media.status.isLive || this.media.state.live ? this.plug?.toggleMode() : silence(() => (this.media.intent.live = true));
  }
  protected handleDblClick(): void {
    this.plug?.rotateFormat();
  }

  public syncUI(): void {
    this.bridge.textContent = this.settings.time.format !== "digital" ? "of" : "/";
    this.syncTime(), this.syncDuration();
  }
  public syncTime(): void {
    this.time.textContent = this.plug?.toTimeText(this.media.state.currentTime, true) || "";
  }
  public syncDuration(e?: unknown): void {
    this.duration.textContent = this.plug?.toTimeText(this.media.status.duration) || "";
    e && this.settings.time.mode === "remaining" && this.syncTime();
  }
  public syncARIA(): void {
    this.state.label = `Show ${this.plug?.nextMode}`;
    this.state.cmd = formatActionTooltip(this.settings, (this.state.cmdKey = "timeMode"));
    this.el.title = !this.media.status.isLive || this.media.state.live ? this.state.label + this.state.cmd + ` / Double click→ Show ${this.plug?.nextFormat} ${formatActionTooltip(this.settings, "timeFormat")}` : "Skip ahead to live broadcast";
    this.setBtnARIA("Switch time format");
  }
}

declare module "@defs/registries" {
  interface ComponentRegistryMap {
    timeAndDuration: typeof TimeAndDurationButton;
  }
}
