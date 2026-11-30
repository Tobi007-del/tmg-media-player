import type { BaseMenuItem } from "@menus/types";

export interface ButtonMenuItem extends BaseMenuItem {
  widget: "button";
  onClick?(): any;
  onChange?(value: null): any;
}
