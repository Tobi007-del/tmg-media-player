import type { UIOption } from "@defs/UIOptions";
import type { BaseMenuItem, MaybeFn } from "@menus/types";

export interface SelectMenuItem<T = unknown> extends BaseMenuItem<T> {
  widget: "select";
  options: MaybeFn<readonly UIOption<T>[]>;
  /** Whether this select supports selecting multiple options */
  multiple?: MaybeFn<boolean>;
  /** Whether the sub-panel should remain open after a selection is made (defaults to true for single selects) */
  closeOnSelect?: boolean;
  onChange?(value: T): any;
}
