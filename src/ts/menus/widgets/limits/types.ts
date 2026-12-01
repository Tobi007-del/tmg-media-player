import type { BaseMenuItem, MaybeFn } from "@menus/types";

export interface SettingsMenuLimitItem {
  name: string;
  type?: string;
  label: string;
  min?: number | string;
  max?: number | string;
  step?: number | string;
  start?: number | string | null;
  end?: number | string | null;
}

export interface LimitsMenuItem extends BaseMenuItem<Record<string, any>> {
  widget: "limits";
  limits: MaybeFn<SettingsMenuLimitItem[]>;
  resets?: () => Record<string, string | number | null | undefined>;
  closeOnSelect?: boolean;
  onChange?(value: Record<string, any>): any;
}
