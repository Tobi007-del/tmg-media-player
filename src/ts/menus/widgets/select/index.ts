import type { UITuple } from "@defs/UIOptions";
import type { SelectMenuItem } from "./types";
import { BaseWidget } from "../base";
import { createEl, createListRenderer } from "@utils/dom";
import { isArr, parseUIOpt, resolveVal } from "@utils/obj";
import { setTimeout } from "@utils/fn";
import { removeScrollAssist } from "@t007/utils/hooks/vanilla";
import { createSelectOption, destroySelectOption, updateSelectOption } from "@menus/panel/row";
import { IconRegistry } from "@core/registries";

export class SelectWidget<T = unknown> extends BaseWidget<T, SelectMenuItem<T>> {
  public static readonly widgetName = "select";
  private renderRows!: ReturnType<typeof createListRenderer<UITuple<T>>>;
  private currentValue: any = "";

  public override create(): HTMLElement {
    this.element = createEl("ul", { className: "tmg-media-smenu-select-list", role: "listbox" });
    this.renderRows = createListRenderer<UITuple<T>>({
      container: this.element,
      getKey: (opt) => opt.value as string,
      createNode: (opt) => {
        const check = createEl("span", { className: "tmg-media-smenu-select-check", ariaHidden: "true" });
        check.innerHTML = IconRegistry.get("check", true) || "✓";
        const li = createSelectOption(opt, check),
          onClick = () => {
            const isMulti = resolveVal(this.config.multiple, this.config);
            if (!isMulti && (li.dataset.optDisplay === this.currentValue || (li.optVal as any) == this.currentValue)) return void (this.config.closeOnSelect !== false && setTimeout(() => this.ctlr.plug("settings.panel")?.menu?.goBack(true), 0, this.signal));
            this.config.onChange?.(li.optVal), (this.currentValue = isMulti ? resolveVal(this.config.value, this.config) ?? [] : li.dataset.optDisplay!);
            this.syncActive(), !isMulti && this.config.closeOnSelect !== false && setTimeout(() => this.ctlr.plug("settings.panel")?.menu?.goBack(true), 0, this.signal);
          };
        return li.addEventListener("click", onClick, { signal: this.signal }), li;
      },
      updateNode: (node: HTMLElement & { optVal?: T }, opt) => {
        updateSelectOption(node, opt);
        const isMulti = resolveVal(this.config.multiple, this.config),
          vals = isMulti ? (isArr(this.currentValue) ? this.currentValue : [this.currentValue]) : [this.currentValue];
        node.ariaSelected = String(vals.includes(opt.display) || vals.some((v) => v == node.optVal));
      },
      destroyNode: destroySelectOption,
    });
    return this.syncUI(), this.element;
  }

  public override syncUI(): void {
    if (!this.renderRows) return;
    const isMulti = resolveVal(this.config.multiple, this.config);
    this.currentValue = resolveVal(this.config.value, this.config) ?? (isMulti ? [] : "");
    isMulti ? this.element.setAttribute("aria-multiselectable", "true") : this.element.removeAttribute("aria-multiselectable");
    this.renderRows((resolveVal(this.config.options, this.config) ?? []).map(parseUIOpt));
    this.syncActive(isMulti);
  }
  private syncActive(isMulti = resolveVal(this.config.multiple, this.config)): void {
    const vals = isMulti ? (isArr(this.currentValue) ? this.currentValue : [this.currentValue]) : [this.currentValue];
    for (const li of this.element.querySelectorAll<HTMLElement & { optVal?: T }>(".tmg-media-smenu-select-option")!) {
      const active = vals.includes(li.dataset.optDisplay!) || vals.some((v) => v == li.optVal);
      li.classList.toggle("tmg-media-smenu-option-active", active), (li.ariaSelected = String(active));
    }
  }

  protected override onDestroy(): void {
    for (const el of this.element?.querySelectorAll<HTMLElement>(".tmg-media-smenu-select-label, .tmg-media-smenu-text") ?? []) removeScrollAssist(el);
    super.onDestroy();
  }
}

export type * from "./types";

declare module "@defs/registries" {
  interface WidgetRegistryMap {
    select: typeof SelectWidget;
  }
}

declare module "@menus/types" {
  interface MenuItemMap<T = unknown> {
    select: SelectMenuItem<T>;
  }
}
