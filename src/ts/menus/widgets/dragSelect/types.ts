import type { UIOption } from "@defs/UIOptions";
import type { BaseMenuItem, MaybeFn } from "@menus/types";

export interface DragSelectMenuItem<T = unknown> extends BaseMenuItem<T> {
  widget: "dragSelect";
  options: MaybeFn<readonly UIOption<T>[]>;
  multiple?: MaybeFn<boolean>;
  closeOnSelect?: boolean;
  onChange?(value: T): any;
  /** Whether dragSelect options can be reordered (controls drag handle visibility) */
  canReorder?: MaybeFn<boolean>;
  onReorder?(oldIdx: number, newIdx: number): void;
  /** Whether dragSelect options can be edited (controls edit button visibility) */
  canEdit?: MaybeFn<boolean>;
  onEdit?(idx: number): void;
  /** Whether dragSelect options can be deleted (controls delete button visibility) */
  canDelete?: MaybeFn<boolean>;
  onDelete?(idx: number): void;
}
