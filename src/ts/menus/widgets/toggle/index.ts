import { BaseWidget } from "../base";
import type { ToggleMenuItem } from "./types";
import { createEl } from "@utils/dom";
import { resolveVal } from "@utils/obj";

export class ToggleWidget extends BaseWidget<boolean, ToggleMenuItem> {
  public static readonly widgetName = "toggle";
  private track!: HTMLElement;
  private input!: HTMLInputElement;

  public override create(): HTMLElement {
    this.track = createEl("span", { className: "tmg-media-smenu-toggle-track" });
    this.input = createEl("input", { type: "checkbox", className: "t007-input tmg-media-smenu-toggle-input" });
    this.element = createEl("label", { className: "tmg-media-smenu-toggle-wrapper tmg-media-flex-center", role: "switch" });
    const onChange = () => (this.config.onChange?.(this.input.checked), (this.element.ariaChecked = String(this.input.checked)), this.syncTrack(this.input.checked));
    this.track.append(createEl("span", { className: "tmg-media-smenu-toggle-thumb" })), this.element.append(this.input, this.track);
    return this.input.addEventListener("change", onChange, { signal: this.signal }), this.syncUI(), this.element;
  }

  public override syncUI(): void {
    this.input.checked = Boolean(resolveVal(this.config.value, this.config));
    (this.element.ariaChecked = String(this.input.checked)), this.syncTrack(this.input.checked);
  }
  private syncTrack(on: boolean): void {
    this.track.classList.toggle("tmg-media-smenu-toggle-on", on);
  }
}

export type * from "./types";

declare module "@defs/registries" {
  interface WidgetRegistryMap {
    toggle: typeof ToggleWidget;
  }
}

declare module "@menus/types" {
  interface MenuItemMap<T = unknown> {
    toggle: ToggleMenuItem;
  }
}
