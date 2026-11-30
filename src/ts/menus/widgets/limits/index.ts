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
    this.form.append(createEl("button", { className: "tmg-media-smenu-limits-btn", type: "submit", textContent: "Save Limits" }));
    this.form.onSubmit = () => {
      const val = [...this.form.elements].filter((el): el is HTMLInputElement => el instanceof HTMLInputElement && !!el.name).reduce((acc, el) => ((acc[el.name] = el.value === "" ? undefined : el.type === "number" ? Number(el.value) : el.value), acc), {} as Record<string, any>);
      setTimeout(() => (this.config.onChange?.(val), this.config.closeOnSelect !== false && this.ctlr.plug("settings.panel")?.menu?.goBack(true)), 0, this.signal);
    };
    return t007.handleFormValidation?.(this.form), this.element.append(this.form), this.syncUI(), this.element;
  }

  public override syncUI(): void {
    for (const inp of resolveVal(this.config.limits, this.config) || []) {
      for (const key of ["min", "max", "step", "start", "end"] as const) {
        const input = key in inp ? this.form.querySelector<HTMLInputElement>(`input[name="${inp.name}_${key}"]`) : null;
        if (input && getActiveEl(input.ownerDocument) !== input) input.value = inp[key] != null ? String(inp[key]) : "";
      }
      const minEl = this.form.querySelector<HTMLInputElement>(`input[name="${inp.name}_min"]`),
        maxEl = this.form.querySelector<HTMLInputElement>(`input[name="${inp.name}_max"]`);
      if (minEl && maxEl) (minEl.max = maxEl.value), (maxEl.min = minEl.value);
      const startEl = this.form.querySelector<HTMLInputElement>(`input[name="${inp.name}_start"]`),
        endEl = this.form.querySelector<HTMLInputElement>(`input[name="${inp.name}_end"]`);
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
