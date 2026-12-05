import type { SettingsMenuItem } from "@menus/types";
import type { UITuple } from "@defs/UIOptions";
import type { Controller } from "@core/controller";
import { IconRegistry, WidgetRegistry } from "@core/registries";
import { createEl } from "@utils/dom";
import { isArr, isNum, parseUIBadge, parseUIOpt, resolveVal } from "@utils/obj";
import { initScrollAssist, removeScrollAssist } from "@t007/utils/hooks/vanilla";
import { BaseWidget } from "@menus/widgets/base";

export interface SettingsRowEl extends HTMLElement {
  widget?: BaseWidget<any, any>;
  _ac?: AbortController;
}

export function createMenuRow(ctlr: Controller, item: SettingsMenuItem, opts: { prefix: "row" | "group"; signal: AbortSignal; onSelect?: (item: SettingsMenuItem) => void }): SettingsRowEl {
  const { prefix, signal, onSelect } = opts,
    isWidget = item.widget === "toggle" || !!item.inline,
    rowClass = `tmg-media-smenu-${prefix}${prefix === "group" ? "-row" : ""}`,
    dataset: Record<string, string> = prefix === "row" ? { itemId: item.id } : { subId: item.id, label: item.label },
    li = createEl("li", { className: rowClass, role: "menuitem", tabIndex: 0 }, dataset) as SettingsRowEl,
    lblWrap = createEl("div", { className: `tmg-media-smenu-${prefix}-label-wrapper` }),
    lbl = createEl("span", { className: `tmg-media-smenu-${prefix}-label`, textContent: item.label });
  const attachLbl = () => (lblWrap.append(lbl), initScrollAssist(lbl, { vertical: false }), lblWrap);

  if (item.icon) {
    const iconSvg = IconRegistry.get(item.icon, true);
    if (iconSvg) li.append(createEl("span", { className: `tmg-media-smenu-${prefix}-icon tmg-media-flex-center`, innerHTML: iconSvg }));
  }
  if (isWidget) {
    const widget = WidgetRegistry.init(item.widget, ctlr, item);
    if (widget) {
      item.inline && item.widget !== "toggle" ? (li.removeAttribute("tabindex"), li.classList.replace(rowClass, "tmg-media-smenu-inline-wrapper"), li.append(widget.element), item.widget === "range" && li.classList.add("tmg-media-smenu-row-inline-block")) : (li.append(attachLbl(), widget.element), li.classList.add("tmg-media-smenu-row-inline"));
      (li.widget = widget).onSync = () => updateMenuRow(li, item, prefix, false);
      li.addEventListener("click", (e) => !li.hasAttribute("disabled") && (e.target === li || e.target === lbl || e.target === lblWrap) && li.querySelector<HTMLElement>("input, button")?.click(), { signal });
    } else li.append(attachLbl());
  } else if (item.widget === "button") {
    li.append(attachLbl());
    li.addEventListener("click", () => !li.hasAttribute("disabled") && (item.onClick ? item.onClick() : item.onChange?.(null)), { signal });
  } else {
    const val = createEl("span", { className: `tmg-media-smenu-${prefix}-value` }),
      valText = createEl("span", { className: "tmg-media-smenu-text" }),
      arrow = createEl("span", { className: `tmg-media-smenu-${prefix}-arrow`, ariaHidden: "true", innerHTML: "&#8250;" });
    val.append(valText), initScrollAssist(valText, { vertical: false });
    if ("infoText" in item) {
      const info = createEl("span", { className: `tmg-media-smenu-${prefix}-info` }),
        infoText = createEl("span", { className: "tmg-media-smenu-text" });
      info.append(infoText), initScrollAssist(infoText, { vertical: false }), li.append(attachLbl(), info, val, arrow);
    } else li.append(attachLbl(), val, arrow);
    li.addEventListener("click", () => !li.hasAttribute("disabled") && onSelect?.(item), { signal });
  }
  updateMenuRow(li, item, prefix, false);

  if (!li.widget && (item.mediaPaths || item.configPaths || item.onWire)) {
    const ac = (li._ac = new AbortController()),
      sig = AbortSignal.any([ac.signal, signal]),
      syncUI = () => updateMenuRow(li, item, prefix);
    if (item.mediaPaths) for (const path of item.mediaPaths) ctlr.media.on(path, syncUI, { dedupe: true, signal: sig });
    if (item.configPaths) for (const path of item.configPaths) ctlr.config.on(path, syncUI, { dedupe: true, signal: sig });
    item.onWire?.(syncUI, sig);
  }
  return li;
}

export function updateMenuRow(li: SettingsRowEl, item: SettingsMenuItem, prefix: "row" | "group", syncWidget = true): void {
  const value = resolveVal(item.value, item),
    isSelect = item.widget === "select" || item.widget === "dragSelect",
    opts = isSelect && !resolveVal(item.multiple, item) ? resolveVal(item.options, item) : undefined,
    badge = parseUIBadge(resolveVal(item.badge, item) || (opts?.find((o, _, __, parsed = parseUIOpt(o)) => parsed.display === value || parsed.value === value) as any)?.badge),
    valNode = li.querySelector<HTMLElement>(`.tmg-media-smenu-${prefix}-value`),
    lblNode = li.querySelector<HTMLElement>(`.tmg-media-smenu-${prefix}-label`),
    infoNode = li.querySelector<HTMLElement>(`.tmg-media-smenu-${prefix}-info .tmg-media-smenu-text`),
    title = resolveVal(item.title, item);

  if (title !== undefined) li.title = title;
  if (lblNode) {
    lblNode.textContent = item.label;
    if (badge?.label) lblNode.append(createEl("span", { className: "tmg-media-control-badge", textContent: badge.label }));
  }
  const info = infoNode ? resolveVal(item.infoText, item) : undefined;
  if (infoNode && info !== undefined) infoNode.textContent = info;
  if (valNode) {
    const text = isArr(value) ? value.join(", ") : String(value ?? ""),
      valText = valNode.querySelector<HTMLElement>(".tmg-media-smenu-text");
    if (valText) valText.textContent = text;
    else valNode.textContent = text;
    valNode.querySelector(".tmg-media-control-badge")?.remove();
    if (badge?.value) valNode.append(createEl("span", { className: "tmg-media-control-badge", textContent: badge.value }));
  } else {
    const el = li.widget?.element;
    if (el) badge?.value ? (el.dataset.badge = badge.value) : delete el.dataset.badge;
    syncWidget && li.widget?.syncUI();
  }

  const disabled = resolveVal(item.disabled, item) ?? (isSelect && resolveVal(item.options, item)?.length === 0);
  (li.inert = disabled), li.toggleAttribute("disabled", disabled);
}

export function destroyMenuRow(li: SettingsRowEl): void {
  for (const el of li.querySelectorAll<HTMLElement>(".tmg-media-smenu-row-label, .tmg-media-smenu-group-label, .tmg-media-smenu-text")) removeScrollAssist(el);
  li._ac?.abort(), li.widget?.destroy(), li.remove();
}

export function createSelectOption<T>(opt: UITuple<T>, prefixEl?: HTMLElement | null): HTMLLIElement & { optVal: T } {
  const li = Object.assign(createEl("li", { className: "tmg-media-smenu-select-option", role: "option", tabIndex: 0 }, { optDisplay: opt.display, label: opt.display }), { optVal: opt.value as T }),
    labelWrap = createEl("div", { className: "tmg-media-smenu-select-label-wrapper" }),
    label = createEl("span", { className: "tmg-media-smenu-select-label" });
  labelWrap.append(label), initScrollAssist(label, { vertical: false }), prefixEl ? li.append(prefixEl, labelWrap) : li.append(labelWrap);
  return updateSelectOption(li, opt), li;
}

export function updateSelectOption<T>(node: HTMLElement & { optVal?: T }, opt: UITuple<T>): void {
  const label = node.querySelector<HTMLElement>(".tmg-media-smenu-select-label")!,
    info = resolveVal(opt.infoText),
    infoNode = node.querySelector<HTMLElement>(".tmg-media-smenu-select-info"),
    infoText = infoNode?.querySelector<HTMLElement>(".tmg-media-smenu-text"),
    progressEl = node.querySelector<HTMLElement>(".tmg-media-smenu-select-progress");
  label.className = `tmg-media-smenu-select-label${opt.className ? ` ${opt.className}` : ""}`;
  label.textContent = opt.display;
  opt.style ? label.setAttribute("style", opt.style) : label.removeAttribute("style");
  if (opt.badge) label.append(createEl("span", { className: "tmg-media-control-badge", textContent: opt.badge }));
  opt.title ? (node.title = opt.title) : node.removeAttribute("title");
  if (!info) infoNode && (infoText && removeScrollAssist(infoText), infoNode.remove());
  else if (infoText) infoText.textContent = info;
  else {
    const wrap = createEl("span", { className: "tmg-media-smenu-select-info" }),
      text = createEl("span", { className: "tmg-media-smenu-text", textContent: info });
    wrap.append(text), initScrollAssist(text, { vertical: false }), node.insertBefore(wrap, node.querySelector(".tmg-media-smenu-sub-action-btn"));
  }
  if (isNum(opt.progress)) progressEl ? (progressEl.style.width = `${opt.progress}%`) : node.append(createEl("div", { className: "tmg-media-smenu-select-progress tmg-media-cover" }, {}, { width: `${opt.progress}%` }));
  else progressEl?.remove();
  node.optVal = opt.value as T;
  node.dataset.optDisplay = opt.display;
}

export function destroySelectOption(li: HTMLElement): void {
  for (const el of li.querySelectorAll<HTMLElement>(".tmg-media-smenu-select-label, .tmg-media-smenu-text")) removeScrollAssist(el);
  li.remove();
}
