import { BaseWidget } from "../base";
import { createEl } from "@utils/dom";
import { ComponentRegistry } from "@core/registries";
import type { RangeInput } from "@components/rangeInput";
import { parseUIOpts, resolveVal } from "@utils/obj";
import type { RangeMenuItem, SettingsMenuRangeConfig } from "./types";
import { fanout } from "sia-reactor/utils";

export class RangeWidget extends BaseWidget<number, RangeMenuItem> {
  public static readonly widgetName = "range";
  private valueLabel!: HTMLElement;
  private comp?: RangeInput;
  private prevRange!: SettingsMenuRangeConfig;

  public override create(): HTMLElement {
    const comp = ComponentRegistry.init("rangeInput", this.ctlr, this.getConfig());
    this.element = createEl("div", { className: "tmg-media-smenu-range-wrapper" });
    this.valueLabel = createEl("span", { className: "tmg-media-smenu-range-value" });
    if (comp) {
      comp.config.on("value", ({ value }) => (this.config.onChange?.(value!), (this.valueLabel.textContent = String(resolveVal(this.config.value, this.config) ?? ""))), { signal: this.signal });
      this.element.append(this.valueLabel, (this.comp = comp).element);
    }
    return this.syncUI(), this.element;
  }

  public override syncUI(): void {
    this.valueLabel.textContent = String(resolveVal(this.config.value, this.config) ?? "");
    if (!this.comp) return;
    const cfg = resolveVal(this.config.range, this.config)!;
    if (this.prevRange.min !== cfg.min || this.prevRange.max !== cfg.max) fanout(this.comp.config, this.getConfig(cfg));
    else this.comp.config.value = this.getRangeValue(cfg);
  }

  private getRangeValue(cfg?: SettingsMenuRangeConfig): number {
    const v = parseFloat(String(resolveVal(this.config.value, this.config) ?? ""));
    return isNaN(v) ? (cfg ?? resolveVal(this.config.range, this.config)!).min : v;
  }
  private getConfig(range = resolveVal(this.config.range, this.config)!) {
    const cfg = (this.prevRange = range),
      divs = (cfg.divs?.map((value: any) => ({ value })) ?? (cfg.options ? parseUIOpts(cfg.options).map((value) => ({ value })) : [])) || [],
      marks: any[] = [];
    if (cfg.step && cfg.step > cfg.max * 0.01) for (let v = cfg.min; v <= cfg.max; v = parseFloat((v + cfg.step).toFixed(5))) marks.push({ start: v, type: "step" });
    return { ...cfg, value: this.getRangeValue(cfg), divs, marks };
  }

  protected override onDestroy(): void {
    this.comp?.destroy();
  }
}

export type * from "./types";

declare module "@defs/registries" {
  interface WidgetRegistryMap {
    range: typeof RangeWidget;
  }
}

declare module "@menus/types" {
  interface MenuItemMap<T = unknown> {
    range: RangeMenuItem;
  }
}
