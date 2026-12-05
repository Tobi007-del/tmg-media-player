import { BaseComponent, ComponentState } from "../base";
import { IconRegistry } from "@core/registries";
import { addSafeClicks, createEl } from "@utils/dom";
import { formatActionTooltip } from "@utils/keys";

export type CaptureConfig = undefined;

export class CaptureButton extends BaseComponent<CaptureConfig, ComponentState, HTMLButtonElement> {
  public static readonly componentName: string = "capture";
  public static readonly isControl: boolean = true;
  protected get plug() {
    return this.ctlr.plug("settings.frame");
  }

  public override create() {
    return (this.element = createEl("button", { className: "tmg-media-capture-btn", type: "button", innerHTML: IconRegistry.get("capture") }, { draggableControl: "", controlId: this.name }));
  }

  public override wire(): void {
    // Features Gating
    this.media.on("features.frameCapture", this.gate, { init: true, signal: this.signal });
    this.ctlr.plug("settings.poster")?.state.on("visible", this.gate, { signal: this.signal });
    // Event Listeners
    addSafeClicks(this.el, this.handleClick, this.handleDblClick, { signal: this.signal });
    // Ctlr Config Listeners
    for (const p of ["keys.shortcuts", "voice.commands"] as const) this.ctlr.config.on(`settings.${p}.capture`, this.syncARIA, { init: p === "keys.shortcuts", dedupe: true, signal: this.signal });
  }

  protected handleClick(): void {
    this.plug?.capture();
  }
  protected handleDblClick(): void {
    this.plug?.capture("monochrome");
  }

  public syncARIA(): void {
    this.state.label = "Capture frame";
    this.state.cmd = formatActionTooltip(this.settings, (this.state.cmdKey = "capture"));
    this.el.title = `${this.state.label} ${this.state.cmd} ↔ Double click→ B&W (+alt)`;
    this.setBtnARIA("Capture monochrome frame");
  }

  public get canHide(): boolean {
    return !this.media.features.frameCapture && !this.ctlr.plug("settings.poster")?.state.visible;
  }
}

declare module "@defs/registries" {
  interface ComponentRegistryMap {
    capture: typeof CaptureButton;
  }
}
