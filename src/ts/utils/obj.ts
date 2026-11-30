import { camelize } from "./str";
import type { AnyControl, Control, ControlPanelBottomTuple, ControlPanelConfig } from "@plugs/settings/controlPanel/types";
import { setPath } from "sia-reactor/utils";
import type { UISettings, UIOption, UITuple } from "@defs/UIOptions";
import { isObj, isArr, isStr, isFunc } from "@t007/utils";

export { isArr, isObj };
export { isDef, isSym, isBool, isNum, isStr, isPOJO, isIter, isFunc, inBoolArrOpt } from "@t007/utils";

// Type Guards
export function isUISetting<T = unknown>(obj: unknown): obj is UISettings<T> {
  return isObj(obj) && "options" in obj && isArr((obj as UISettings<T>).options);
}
export function isUIOption<T>(opt: UIOption<T>): opt is UITuple<T> {
  return isObj(opt) && "value" in (opt as object);
}

// Assignment & Derivation
export function setHTMLConfig<T extends object>(target: T, attr: string, value: string): void {
  const v = value.trim(),
    // prettier-ignore
    parsed = v === "[]" ? [] : v === "{}" ? {} : v.includes(",") ? v.split(",").map((p) => p.trim()).filter(Boolean) : v === "true" ? true : v === "false" ? false : v === "null" ? null : /^\d+$/.test(v) ? Number(v) : v;
  setPath(target, attr.replace("tmg--", "") as any, parsed, "--", camelize);
}

export function getBoolOrStr(value: string | boolean): string | boolean {
  return value === "true" ? true : value === "false" ? false : value;
}

export function getUIOpt<T = unknown>(opts: readonly UIOption<T>[] | undefined, value: T, key: "display" | "value" = "display"): string {
  for (const opt of opts ?? []) {
    const p = parseUIOpt<T>(opt);
    if (p.value === value) return p[key] as string;
  }
  return String(value);
}

export function getUniqueOpts<T>(opts: UITuple<T>[]) {
  const groups = new Map<string, UITuple<T>[]>();
  for (const opt of opts) {
    let group = groups.get(opt.display);
    !group && groups.set(opt.display, (group = [])), group.push(opt);
  }
  const result: UITuple<T>[] = [];
  for (const [display, group] of groups) group.length > 1 ? group.forEach((opt, idx) => ((opt.display = `${display} ${idx + 1}`), result.push(opt))) : result.push(group[0]);
  return result;
}

export function parseUIOpt<T = unknown>(opt: UIOption<T>): UITuple<T> {
  return isUIOption<T>(opt) ? { ...opt, display: String(opt.display ?? opt.value) } : { value: opt as T, display: String(opt) };
}
export function parseUIOpts<T = unknown>(opts: readonly UIOption<T>[]): T[] {
  return opts.map((opt) => parseUIOpt(opt).value);
}
export function parseUIBadge(badge?: string | { label?: string; value?: string } | null): { label?: string; value?: string } | undefined {
  return isStr(badge) ? { value: badge } : badge || undefined;
}
export function resolveVal<T>(v: T | (() => T), ctx?: unknown): T;
export function resolveVal<T>(v: T | (() => T) | undefined, ctx?: unknown): T | undefined;
export function resolveVal<T>(v: T | (() => T) | undefined, ctx?: unknown): T | undefined {
  return isFunc(v) ? (v as () => T).call(ctx) : v;
}
export function isMenuHidden(h?: boolean | (() => boolean) | { is(): boolean }): boolean {
  return isObj<{ is(): boolean }>(h) ? h.is() : !!resolveVal(h);
}

// Control Panel Utilities
export function parsePanelBottomObj(obj: ControlPanelConfig["bottom"], arr?: false): ControlPanelBottomTuple;
export function parsePanelBottomObj(obj: ControlPanelConfig["bottom"], arr: true): Control[];
export function parsePanelBottomObj(obj: false, arr?: boolean): false;
export function parsePanelBottomObj(obj: any = [], arr = false, _isObj = false): ControlPanelBottomTuple | Control[] | false {
  if (obj === false) return false;
  if ((_isObj = isObj<Partial<ControlPanelBottomTuple>>(obj)) && obj["1"] && obj["2"] && obj["3"]) return arr ? [...obj["3"], ...obj["2"], ...obj["1"]] : (obj as ControlPanelBottomTuple);
  const [third = [], second = [], first = []] = _isObj ? Object.values(obj).reverse() : isArr(obj[0]) ? [...obj].reverse() : [obj];
  return arr ? ([...third, ...second, ...first] as Control[]) : ({ 1: first, 2: second, 3: third } as ControlPanelBottomTuple);
}

export function getPanelSplitCtrls<T = any>(row?: T[]): { left: T[]; center: T[]; right: T[] } {
  if (!row?.length) return { left: [], center: [], right: [] };
  const s1 = row.indexOf("spacer" as any),
    s2 = row.indexOf("spacer" as any, s1 + 1);
  return s1 === -1 ? { left: row, center: [], right: [] } : s2 === -1 ? { left: row.slice(0, s1), center: [], right: row.slice(s1 + 1) } : { left: row.slice(0, s1), center: row.slice(s1 + 1, s2), right: row.slice(s2 + 1) };
}

export function getPanelLocation(b: ControlPanelConfig, id: AnyControl) {
  if (isArr(b.top) && b.top.includes(id)) {
    const split = getPanelSplitCtrls(b.top);
    return { path: "top", row: b.top, zone: split.left.includes(id) ? "left" : split.center.includes(id) ? "center" : "right" };
  } else if (isArr(b.center) && b.center.includes(id)) return { path: "center", row: b.center, zone: "zone" };
  if (b.bottom) {
    const dB = parsePanelBottomObj(b.bottom);
    if (dB) for (const k in dB) if ((dB as any)[k]?.includes(id)) return { path: `bottom.${k}`, row: (dB as any)[k], zone: getPanelSplitCtrls((dB as any)[k]).left.includes(id) ? "left" : getPanelSplitCtrls((dB as any)[k]).center.includes(id) ? "center" : "right" };
  }
  return { path: "bottom.1", row: [], zone: "left" };
}

export function inPanel(b: ControlPanelConfig, id: AnyControl): boolean {
  return (b.top && b.top.includes(id)) || (b.center && b.center.includes(id)) || (b.bottom && parsePanelBottomObj(b.bottom, true).includes(id));
}

export function insertPanelCtrl(current: AnyControl[], defaults: readonly AnyControl[], id: AnyControl, _didx = defaults.indexOf(id)): void {
  let s = 0;
  for (let i = 0; i < _didx; i++) defaults[i] === "spacer" && s++;
  for (let i = _didx + 1; i < defaults.length; i++)
    if (defaults[i] !== "spacer") {
      const idx = current.indexOf(defaults[i]);
      if (idx !== -1) return void current.splice(idx, 0, id);
    } else for (let c = 0, j = 0; j < current.length; j++) if (current[j] === "spacer" && ++c === s + 1) return void current.splice(j, 0, id);
  current.push(id);
}
