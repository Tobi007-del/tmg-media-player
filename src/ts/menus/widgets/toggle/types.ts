import type { BaseMenuItem, MaybeFn } from "@menus/types";

export interface ToggleMenuItem extends BaseMenuItem<boolean> {
  widget: "toggle";
  value: MaybeFn<boolean | undefined>;
  onChange?(value: boolean): any;
}
