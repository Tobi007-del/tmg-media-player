import { BaseMenuPanel } from "./base";
import type { SettingsMenuItem } from "@menus/types";
import type { BaseWidget } from "@menus/widgets/base";
import { GroupWidget } from "@menus/widgets/group";
import { createEl, addSafeClicks } from "@utils/dom";
import { parseUIBadge, resolveVal } from "@utils/obj";
import { IconRegistry, WidgetRegistry } from "@core/registries";

export class SubMenuPanel extends BaseMenuPanel<SettingsMenuItem | undefined> {
  private headerLabel!: HTMLElement;
  private widgetSlot!: HTMLElement;
  private backBtn!: HTMLButtonElement;
  private widget: BaseWidget<any, any> | null = null;
  private headerActions!: HTMLElement;
  private footerSlot!: HTMLElement;
  private lastTipHTML?: string;
  public onGoBack?: (restore?: boolean) => void;
  public onItemClick?: (item: SettingsMenuItem) => void;

  public override create() {
    super.create("tmg-media-smenu-sub-panel");
    const header = createEl("div", { className: "tmg-media-smenu-sub-header" });
    this.backBtn = createEl("button", { type: "button", className: "tmg-media-smenu-back-btn", ariaLabel: "Back", title: "Back ↔ Double click→with history", innerHTML: `<span class="tmg-media-smenu-back-arrow">${IconRegistry.get("goBack", true) || "&#8249;"}</span>`, tabIndex: 0 });
    header.append(this.backBtn, (this.headerLabel = createEl("span", { className: "tmg-media-smenu-sub-title", tabIndex: -1 })), (this.headerActions = createEl("div", { className: "tmg-media-smenu-sub-actions" })));
    return this.content.append(header, (this.widgetSlot = createEl("div", { className: "tmg-media-smenu-widget-slot" })), (this.footerSlot = createEl("div", { className: "tmg-media-smenu-sub-footer" }))), this.element;
  }

  public override wire(): void {
    super.wire();
    // prettier-ignore
    for (const el of [this.backBtn, this.headerLabel]) addSafeClicks(el, (e) => (e.stopPropagation(), this.onGoBack?.(false)), (e) => (e.stopPropagation(), this.onGoBack?.(true)), { signal: this.signal });
  }

  public override enter(dir?: "forward" | "backward" | "none", restore = false) {
    super.enter(dir, restore), !restore && this.focusFirst();
  }

  public load(item: SettingsMenuItem): void {
    this.headerLabel.textContent = item.label;
    if (this.config?.id === item.id) return this.syncUI();
    (this.config = item), (this.lastTipHTML = undefined);
    if (this.widget) this.widget.element?.remove(), this.widget.destroy(), (this.widget = null);
    const widget = (this.widget = WidgetRegistry.init(item.widget, this.ctlr, item));
    if (!widget) return;
    if (widget instanceof GroupWidget) widget.onItemClick = (sub) => this.onItemClick?.(sub);
    widget.onSync = this.syncChrome;
    this.widgetSlot.replaceChildren(widget.element);
    this.headerActions.innerHTML = "";
    for (const action of item.actions ?? []) {
      const btn = createEl("button", { className: "tmg-media-smenu-sub-action-btn" + (!action.icon ? " tmg-media-smenu-input-btn tmg-media-smenu-text-action" : ""), type: "button" });
      if (action.id) btn.classList.add(`tmg-media-smenu-${action.id}-btn`);
      if (action.icon) btn.innerHTML = IconRegistry.get(action.icon, true) || "";
      btn.addEventListener("click", (e) => (e.stopPropagation(), action.onClick()), { signal: widget.signal });
      this.headerActions.append(btn);
    }
    this.footerSlot.innerHTML = "";
    if (item.footerActions?.length) {
      const actionsWrap = createEl("div", { className: "tmg-media-smenu-footer-actions" });
      for (const action of item.footerActions) {
        const btn = createEl("button", { className: "tmg-media-smenu-input-btn", type: "button" });
        btn.addEventListener("click", () => action.onClick(), { signal: widget.signal }), actionsWrap.append(btn);
      }
      this.footerSlot.append(actionsWrap);
    }
    this.syncChrome();
  }

  public syncUI(): void {
    this.widget?.syncUI(), this.syncChrome();
  }
  private syncBadge(): void {
    const badge = parseUIBadge(resolveVal(this.config?.badge, this.config));
    badge?.label ? (this.headerLabel.dataset.badge = badge.label) : delete this.headerLabel.dataset.badge;
  }
  private syncChrome(): void {
    this.syncBadge();
    if (this.config?.footerActions?.length) {
      const btns = this.footerSlot.querySelectorAll<HTMLButtonElement>("button");
      this.config.footerActions.forEach((action, i, _, btn = btns[i]) => {
        if (!btn) return;
        const label = resolveVal(action.label, action),
          disabled = resolveVal(action.disabled, action),
          hidden = resolveVal(action.hidden, action);
        if (btn.textContent !== label) btn.textContent = label;
        if (disabled !== undefined) btn.disabled = !!disabled;
        if (hidden !== undefined) btn.style.display = (btn.inert = !!hidden) ? "none" : "";
      });
    }
    if (this.config?.actions?.length) {
      const btns = this.headerActions.querySelectorAll<HTMLButtonElement>("button");
      this.config.actions.forEach((action, i, _, btn = btns[i]) => {
        if (!btn) return;
        const label = resolveVal(action.label, action),
          disabled = resolveVal(action.disabled, action),
          hidden = resolveVal(action.hidden, action);
        if (btn.ariaLabel !== label) (btn.ariaLabel = btn.title = label), (!action.icon || !IconRegistry.get(action.icon, true)) && (btn.textContent = label);
        if (disabled !== undefined) btn.disabled = !!disabled;
        if (hidden !== undefined) btn.style.display = (btn.inert = !!hidden) ? "none" : "";
      });
    }
    const tip = resolveVal(this.config?.tipHTML, this.config);
    if (tip !== undefined && tip !== this.lastTipHTML) {
      const actionsWrap = this.footerSlot.querySelector<HTMLElement>(".tmg-media-smenu-footer-actions");
      actionsWrap?.remove(), (this.footerSlot.innerHTML = this.lastTipHTML = tip), actionsWrap && this.footerSlot.append(actionsWrap);
    }
  }

  public get activeId(): string | null {
    return this.config?.id ?? null;
  }

  protected override onDestroy(): void {
    this.widget?.destroy();
  }
}
