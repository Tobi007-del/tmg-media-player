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
    this.form.append(createEl("button", { className: "tmg-media-smenu-input-btn", type: "submit", textContent: "Submit" }));
    this.form.onSubmit = () => {
      const val = this.config.inputs ? [...this.form.elements].filter((el: any) => el.name).reduce((acc, el: any) => ((acc[el.name] = el.type === "number" ? (el.value === "" ? undefined : Number(el.value)) : el.value), acc), {} as Record<string, string | number | undefined>) : (this.form.elements[0] as HTMLInputElement).type === "number" ? ((this.form.elements[0] as HTMLInputElement).value === "" ? undefined : Number((this.form.elements[0] as HTMLInputElement).value)) : (this.form.elements[0] as HTMLInputElement).value;
      setTimeout(() => (this.config.onChange?.(val), this.form.reset(), this.config.closeOnSelect !== false && this.ctlr.plug("settings.panel")?.menu?.goBack(true)), 0, this.signal);
    };
    this.element = createEl("div", { className: "tmg-media-smenu-input-wrapper" });
    return t007.handleFormValidation?.(this.form), this.element.append(this.form), this.syncUI(), this.element;
  }

  public override syncUI(): void {
    if (this.config.inputs)
      this.config.inputs.forEach((inp) => {
        const input = this.form.querySelector<HTMLInputElement>(`[name="${inp.name || inp.label}"]`);
        if (!input || getActiveEl(input.ownerDocument) === input) return;
        const val = resolveVal(inp.value, inp),
          min = resolveVal(inp.min, inp),
          max = resolveVal(inp.max, inp);
        if (val != null) input.value = String(val);
        if (min !== undefined) input.min = String(min);
        if (max !== undefined) input.max = String(max);
      });
    else {
      const input = this.form.elements[0] as HTMLInputElement,
        val = getActiveEl(input.ownerDocument) !== input ? resolveVal(this.config.value, this.config) : undefined,
        min = resolveVal(this.config.min, this.config),
        max = resolveVal(this.config.max, this.config);
      if (val !== undefined) input.value = String(val ?? "");
      if (min !== undefined) input.min = String(min);
      if (max !== undefined) input.max = String(max);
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
