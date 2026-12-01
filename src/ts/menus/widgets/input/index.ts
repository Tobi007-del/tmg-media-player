import { BaseWidget } from "../base";
import type { InputMenuItem, SettingsMenuInput } from "./types";
import { createEl } from "@utils/dom";
import { getActiveEl } from "@t007/utils";
import { isMenuHidden, resolveVal } from "@utils/obj";
import { setTimeout } from "sia-reactor/utils";

export class InputWidget extends BaseWidget<string | number | undefined | Record<string, string | number | undefined>, InputMenuItem> {
  public static readonly widgetName = "input";
  private form!: HTMLFormElement;

  public override create(): HTMLElement {
    this.form = createEl("form", { className: "t007-input-form", noValidate: true });
    let row: HTMLDivElement | null = null;
    (this.config.inputs || [{ ...(this.config as any), label: this.config.label || "Enter text" } as SettingsMenuInput]).forEach((inp) => {
      const field = t007.field({ required: !this.config.inputs, name: inp.name || inp.label, ...inp, value: String(resolveVal(inp.value, inp) ?? ""), title: resolveVal(inp.title, inp) || "", hidden: isMenuHidden(inp.hidden), min: resolveVal(inp.min, inp)?.toString(), max: resolveVal(inp.max, inp)?.toString() });
      inp.inline ? (!row && this.form.append((row = createEl("div", { className: "tmg-media-smenu-input-row" }))), row.append(field), row.children.length === 2 && (row = null)) : ((row = null), this.form.append(field));
    });
    const actions = createEl("div", { className: "tmg-media-smenu-input-actions" }).appendChild(createEl("button", { className: "tmg-media-smenu-input-btn", type: "submit", textContent: "Submit" })).parentElement!;
    this.config.resets && actions.append(createEl("button", { className: "tmg-media-smenu-input-btn", type: "button", textContent: "Reset", onclick: this.handleReset })), this.form.append(actions);
    this.form.onSubmit = () => {
      const val = this.config.inputs ? [...this.form.elements].filter((el): el is HTMLInputElement => el instanceof HTMLInputElement && !!el.name).reduce((acc, el) => ((acc[el.name] = el.type === "number" ? (el.value === "" ? undefined : Number(el.value)) : el.value), acc), {} as Record<string, string | number | undefined>) : (this.form.elements[0] as HTMLInputElement).type === "number" ? ((this.form.elements[0] as HTMLInputElement).value === "" ? undefined : Number((this.form.elements[0] as HTMLInputElement).value)) : (this.form.elements[0] as HTMLInputElement).value;
      setTimeout(() => (this.config.onChange?.(val), this.form.reset(), this.config.closeOnSelect !== false && this.ctlr.plug("settings.panel")?.menu?.goBack(true)), 0, this.signal);
    };
    this.element = createEl("div", { className: "tmg-media-smenu-input-wrapper" });
    return t007.handleFormValidation?.(this.form), this.element.append(this.form), this.syncUI(), this.element;
  }

  protected handleReset(): void {
    for (const [name, value] of Object.entries(this.config.resets?.() ?? {})) {
      const input = this.form.elements.namedItem(name) as HTMLInputElement;
      if (input) input.value = String(value ?? "");
    }
  }

  public override syncUI(): void {
    const activeEl = getActiveEl(this.form.ownerDocument);
    if (this.config.inputs) {
      for (const inp of this.config.inputs) {
        const input = this.form.elements.namedItem(inp.name || inp.label || "") as HTMLInputElement;
        if (!input || activeEl === input) return;
        for (const key of ["value", "min", "max"] as const) {
          const value = resolveVal(inp[key], inp);
          if (value != null) input[key] = String(value);
        }
      }
    } else {
      const input = this.form.elements[0] as HTMLInputElement;
      for (const key of ["value", "min", "max"] as const) {
        if (key === "value" && activeEl === input) continue;
        const value = resolveVal(this.config[key], this.config);
        if (value != null) input[key] = String(value);
      }
    }
  }
}

export type * from "./types";

declare module "@defs/registries" {
  interface WidgetRegistryMap {
    input: typeof InputWidget;
  }
}

declare module "@menus/types" {
  interface MenuItemMap<T = unknown> {
    input: InputMenuItem;
  }
}
