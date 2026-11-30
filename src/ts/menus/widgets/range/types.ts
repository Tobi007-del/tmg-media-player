import type { UIOption } from "@defs/UIOptions";
import type { BaseMenuItem, MaybeFn } from "@menus/types";

export interface SettingsMenuRangeConfig {
  min: number;
  max: number;
  step?: number;
  /** Explicit manual divisions to draw, overriding options */
  divs?: number[];
  /** Optional discrete snap-point options displayed as markers */
  options?: UIOption<number>[];
  /** Optional custom tooltip formatter */
  formatTooltip?: (val: number) => string;
}

export interface RangeMenuItem extends BaseMenuItem<number> {
  widget: "range";
  range: MaybeFn<SettingsMenuRangeConfig>;
  onChange?(value: number): any;
}
