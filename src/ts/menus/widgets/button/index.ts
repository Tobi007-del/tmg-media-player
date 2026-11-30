import { BaseWidget } from "../base";
import { createEl } from "@utils/dom";
import { IconRegistry } from "@core/registries";
import type { ButtonMenuItem } from "./types";
import { resolveVal } from "@utils/obj";

export class ButtonWidget extends BaseWidget<unknown, ButtonMenuItem> {
  public static readonly widgetName = "button";

  public override create(): HTMLElement {
    const btn = (this.element = createEl("button", { type: "button", className: "tmg-media-smenu-input-btn", innerHTML: (this.config.icon ? `<span class="tmg-media-smenu-row-icon tmg-media-flex-center">${IconRegistry.get(this.config.icon, true) || ""}</span>` : "") + `<span class="tmg-media-smenu-row-label">${this.config.label}</span>` })),
      onClick = (e: MouseEvent) => (e.stopPropagation(), !btn.hasAttribute("disabled") && (this.config.onClick ? this.config.onClick() : this.config.onChange?.(null)));
    return btn.addEventListener("click", onClick, { signal: this.signal }), this.syncUI(), btn;
  }

  public override syncUI(): void {
    if (!this.element) return;
    const disabled = !!resolveVal(this.config.disabled, this.config),
      title = resolveVal(this.config.title, this.config);
    (this.element.inert = disabled), this.element.toggleAttribute("disabled", disabled);
    if (title !== undefined) this.element.title = title;
  }
}

export type * from "./types";

declare module "@defs/registries" {
  interface WidgetRegistryMap {
    button: typeof ButtonWidget;
  }
}

declare module "@menus/types" {
  interface MenuItemMap<T = unknown> {
    button: ButtonMenuItem;
  }
}
