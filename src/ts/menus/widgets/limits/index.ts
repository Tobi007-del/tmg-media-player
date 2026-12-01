import { BaseWidget } from "../base";
import type { LimitsMenuItem } from "./types";
import { createEl } from "@utils/dom";
import { getActiveEl } from "@t007/utils";
import { resolveVal } from "@utils/obj";
import { setTimeout } from "sia-reactor/utils";

export class LimitsWidget extends BaseWidget<Record<string, any>, LimitsMenuItem> {
  public static readonly widgetName = "limits";
  private form!: HTMLFormElement;

  public override create(): HTMLElement {
    this.form = createEl("form", { className: "t007-input-form tmg-media-limits-form", noValidate: true });
    this.element = createEl("div", { className: "tmg-media-smenu-limits-wrapper" });
    for (const inp of resolveVal(this.config.limits, this.config) || []) {
      const row = createEl("fieldset", { className: "tmg-media-limits-row" }),
        wrap = createEl("div", { className: "tmg-media-limits-row-wrap" });
      row.append(createEl("legend", { className: "tmg-media-limits-row-legend", textContent: inp.label }));
      for (const key of ["min", "max", "step", "start", "end"] as const) if (key in inp) wrap.append(t007.field({ type: (inp as any).type || "number", name: `${inp.name}_${key}`, label: key.toUpperCase(), required: false, className: "tmg-media-limits-field", ...((inp as any).type !== "text" && { step: "any" }) }));
      row.append(wrap), this.form.append(row);
    }
    const actions = createEl("div", { className: "tmg-media-smenu-input-actions" }).appendChild(createEl("button", { className: "tmg-media-smenu-limits-btn", type: "submit", textContent: "Submit" })).parentElement!;
    this.config.resets && actions.append(createEl("button", { className: "tmg-media-smenu-limits-btn", type: "button", textContent: "Reset", onclick: this.handleReset })), this.form.append(actions);
    this.form.onSubmit = () => {
      const val = [...this.form.elements].filter((el): el is HTMLInputElement => el instanceof HTMLInputElement && !!el.name).reduce((acc, el) => ((acc[el.name] = el.value === "" ? undefined : el.type === "number" ? Number(el.value) : el.value), acc), {} as Record<string, any>);
      setTimeout(() => (this.config.onChange?.(val), this.config.closeOnSelect !== false && this.ctlr.plug("settings.panel")?.menu?.goBack(true)), 0, this.signal);
    };
    return t007.handleFormValidation?.(this.form), this.element.append(this.form), this.syncUI(), this.element;
  }

  protected handleReset(): void {
    for (const [name, value] of Object.entries(this.config.resets?.() ?? {})) {
      const input = this.form.elements.namedItem(name) as HTMLInputElement;
      if (input) input.value = String(value ?? "");
    }
    this.syncConstraints();
  }

  public override syncUI(): void {
    for (const inp of resolveVal(this.config.limits, this.config) || []) {
      for (const key of ["min", "max", "step", "start", "end"] as const) {
        const input = key in inp ? (this.form.elements.namedItem(`${inp.name}_${key}`) as HTMLInputElement) : null;
        if (input && getActiveEl(input.ownerDocument) !== input) input.value = inp[key] != null ? String(inp[key]) : "";
      }
    }
    this.syncConstraints();
  }
  public syncConstraints(): void {
    for (const inp of resolveVal(this.config.limits, this.config) || []) {
      // prettier-ignore
      const minEl = this.form.elements.namedItem(`${inp.name}_min`) as HTMLInputElement, maxEl = this.form.elements.namedItem(`${inp.name}_max`) as HTMLInputElement, startEl = this.form.elements.namedItem(`${inp.name}_start`) as HTMLInputElement, endEl = this.form.elements.namedItem(`${inp.name}_end`) as HTMLInputElement;
      if (minEl && maxEl) (minEl.max = maxEl.value), (maxEl.min = minEl.value);
      if (startEl && endEl) (startEl.max = endEl.value), (endEl.min = startEl.value);
    }
  }
}

export type * from "./types";

declare module "@defs/registries" {
  interface WidgetRegistryMap {
    limits: typeof LimitsWidget;
  }
}

declare module "@menus/types" {
  interface MenuItemMap<T = unknown> {
    limits: LimitsMenuItem;
  }
}
