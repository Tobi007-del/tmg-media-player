import type { UIOption } from "@defs/UIOptions";
import type { BaseMenuItem, MaybeFn } from "@menus/types";

export interface ColorMenuItem<T = unknown> extends BaseMenuItem<T> {
  widget: "color";
  options?: MaybeFn<readonly UIOption<T>[]>;
  onChange?(value: T): any;
}
