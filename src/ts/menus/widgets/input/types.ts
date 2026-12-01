import type { FieldOptions } from "@t007/input";
import type { BaseMenuItem, DOmit, MaybeFn } from "@menus/types";

export type SettingsMenuInput = DOmit<Partial<FieldOptions>, "value" | "min" | "max" | "hidden" | "title"> & {
  name?: string;
  hidden?: MaybeFn<boolean>;
  inline?: boolean;
  title?: MaybeFn<string>;
  value?: MaybeFn<string | number | undefined>;
  min?: MaybeFn<string | number>;
  max?: MaybeFn<string | number>;
};

export type InputMenuItem = BaseMenuItem<string | number | undefined> &
  DOmit<Partial<FieldOptions>, "title" | "hidden" | "min" | "max" | "value" | "options" | "label" | "id" | "disabled" | "onChange"> & {
    widget: "input";
    min?: MaybeFn<string | number>;
    max?: MaybeFn<string | number>;
    inputs?: SettingsMenuInput[];
    resets?: () => Record<string, string | number | undefined>;
    closeOnSelect?: boolean;
    onChange?(value: any): any;
  };
