import type { MediaFeatures, CtlrMedia } from "@defs/contract";
import type { Paths } from "sia-reactor";
import type { CtlrConfig } from "@defs/config";
import type { IconRegistryMap } from "@defs/registries";

export type MaybeFn<T> = T | (() => T);
export type MenuBadge = { label?: string; value?: string } | string | undefined;
export type MenuHiddenObj = { configPaths?: Paths<CtlrConfig>[]; mediaPaths?: Paths<CtlrMedia>[]; is(): boolean };
export type MenuHidden = MaybeFn<boolean> | MenuHiddenObj;
export type MenuValue<T = unknown> = T | boolean | number | string | string[] | undefined | null;

export interface SettingsMenuAction {
  id?: string;
  label: MaybeFn<string>;
  icon?: keyof IconRegistryMap;
  onClick(): void;
  disabled?: MaybeFn<boolean>;
  hidden?: MaybeFn<boolean>;
}

export interface BaseMenuItem<V = unknown> {
  id: string;
  label: string;
  icon?: keyof IconRegistryMap;
  infoText?: MaybeFn<string>;
  title?: MaybeFn<string>;
  badge?: MaybeFn<MenuBadge>;
  /** Hide the row statically, via callback, or dynamically via reactive paths */
  hidden?: MenuHidden;
  /** Hide the row if this feature flag is falsy */
  feature?: keyof MediaFeatures;
  /** Whether the widget should be rendered directly inside the parent group (inline) rather than opening a sub-panel */
  inline?: boolean;
  /** Current human-readable value badge shown on the row (or array of active values/displays for multi) */
  value?: MaybeFn<MenuValue<V>>;
  /** Whether the row is disabled (greyed out, non-interactive) */
  disabled?: MaybeFn<boolean>;
  /** Nested items rendered in a deeper sub-panel */
  items?: SettingsMenuItem[];
  /** Reactor paths on media to observe so the value badge re-renders */
  mediaPaths?: Paths<CtlrMedia>[];
  /** Reactor paths on config to observe so the value badge re-renders */
  configPaths?: Paths<CtlrConfig>[];
  /** Custom lifecycle hook called when the row is rendered. Used to attach custom event listeners to trigger `syncUI`. */
  onWire?: (syncUI: () => void, signal: AbortSignal) => void;
  /** Optional header actions (buttons) */
  actions?: SettingsMenuAction[];
  /** Optional form-like actions rendered at the bottom of a sub-panel */
  footerActions?: SettingsMenuAction[];
  /** Optional helper text/HTML to show below the widget */
  tipHTML?: MaybeFn<string>;
}

export interface GroupMenuItem extends BaseMenuItem {
  widget: "group";
  items: SettingsMenuItem[];
}

export interface MenuItemMap<T = unknown> {}

export type SettingsMenuItem<T = unknown> = MenuItemMap<T>[keyof MenuItemMap<T>];

// The magic utility that doesn't kill your union types
export type DOmit<T, K extends keyof any> = T extends any ? Omit<T, K> : never;
