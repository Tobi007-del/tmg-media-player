import { BasePin } from "../../base";
import { PanelPlug } from "./index";
import { FOCUS_SELECTOR, PANEL_MENU_BUILD } from "./build";
import type { PanelMenuConfig } from "./types";
import type { MenuHiddenObj, SettingsMenuItem } from "@menus/types";
import { MainMenuPanel } from "@menus/panel/main";
import { SubMenuPanel } from "@menus/panel/sub";
import type { BaseMenuPanel, PanelDir } from "@menus/panel/base";
import { createEl } from "@utils/dom";
import { isMenuHidden } from "@utils/obj";
import { getActiveEl, isArr, isStr, isNum, isObj, NIL, isPOJO } from "@t007/utils";
import { initArrowNavigation, initOutsideClick, initFocusTrap, removeArrowNavigation, removeOutsideClick, removeFocusTrap, syncFocusTrap, syncArrowNavigation, syncOutsideClick } from "@t007/utils/hooks/vanilla";
import { requestAnimationFrame, setInterval } from "@utils/fn";
import { clamp } from "@utils/num";
import { OrderedRegistry } from "@core/registries";

export class PanelMenuPin extends BasePin<PanelPlug, PanelMenuConfig> {
  public static readonly pinName = "menu";
  public static get Plug() {
    return PanelPlug;
  }
  public static readonly BUILD = PANEL_MENU_BUILD;
  private registry = new OrderedRegistry<SettingsMenuItem>();
  private mainPanel!: MainMenuPanel;
  private subPanels: SubMenuPanel[] = [];
  public isOpen = false;
  public anchor?: HTMLElement | { x: number; y: number } | null;
  public element!: HTMLElement;
  public navStack: string[] = [];
  public safeMargin = 12;
  private lastClosedTime = 0;
  private anchorIntervalId: any = -1;
  public onMoreClick?: () => void;

  public override mount(): void {
    this.element = createEl("div", { className: "tmg-media-settings-menu tmg-media-no-pointer", inert: true });
    this.mainPanel = new MainMenuPanel(this.ctlr, this.config);
    this.mainPanel.onItemClick = (item) => this.goTo(item.id);
    this.mainPanel.onMoreClick = () => this.onMoreClick?.();
    this.element.append(this.mainPanel.create()), this.media.container.append(this.element);
  }
  public override unmount(): void {
    if (this.element) removeOutsideClick(this.element), removeArrowNavigation(this.element), removeFocusTrap(this.element), this.element.remove();
  }

  public override wire(): void {
    // Ctlr Media Listeners
    this.media.on("features", () => this.isOpen && this.syncUI(), { signal: this.signal });
    this.media.on("status.floating", () => this.isOpen && (syncOutsideClick(this.element), syncFocusTrap(this.element)), { signal: this.signal });
    // ---- State --------
    for (const k of ["width", "height"] as const) this.ctlr.state.on(`dimensions.container.${k}`, () => this.isOpen && this.syncUI(), { signal: this.signal });
    this.ctlr.config.on("settings.panel.menu.blacklist", () => this.isOpen && this.syncUI(), { signal: this.signal });
    // Event Listeners
    this.element.addEventListener("keydown", this.handleKeyDown, { signal: this.signal });
    // Utility Injection
    this.mainPanel.wire();
  }

  protected handleKeyDown(e: KeyboardEvent, active = getActiveEl(this.element.ownerDocument) as HTMLElement) {
    if ((e.key === "Enter" || e.key === " ") && active && !active.matches("input,textarea,select,option,[contenteditable]") && active.tagName !== "BUTTON" && active.closest(".tmg-media-smenu-panel-active")) e.preventDefault(), active.click();
    else if (e.key === "ArrowRight" && active?.querySelector(".tmg-media-smenu-row-arrow, .tmg-media-smenu-group-arrow")) e.stopImmediatePropagation(), active.click();
    else if (e.key === "ArrowLeft" && !active?.matches("input,textarea,select,option,[contenteditable]")) e.stopImmediatePropagation(), this.goBack(true);
  }

  public toggle(anchor?: typeof this.anchor, preserveStack = false): void {
    this.isOpen ? this.close() : this.open(anchor, preserveStack);
  }
  public open(anchor: typeof this.anchor = this.ctlr.plug("settings.controlPanel")?.compEl("settings"), preserveStack = false): void {
    if (this.isOpen || performance.now() - this.lastClosedTime < 50) return;
    (this.anchor = anchor), (this.isOpen = true), !this.mainPanel && this.mount();
    if (!preserveStack) this.navStack = [];
    if (this.navStack.length === 0) this.syncMain(), this.subPanels.forEach((p) => p.exit()), this.showPanel(this.mainPanel, "none", preserveStack);
    else this.syncUI(this.navStack[this.navStack.length - 1]), this.mainPanel.exit(), this.subPanels.forEach((p, idx) => idx !== this.navStack.length - 1 && p.exit()), this.showPanel(this.subPanels[this.navStack.length - 1], "none", preserveStack);
    if (this.anchor) this.anchorIntervalId = setInterval(this.syncPosition, 250, this.signal);
    this.syncPosition(), this.element.removeAttribute("inert"), this.element.classList.add("tmg-media-smenu-open"), this.element.classList.remove("tmg-media-smenu-closed"), this.media.container.classList.add("tmg-media-menu-settings");
    initOutsideClick(this.element, { enabled: true, onOutside: (e) => !(this.anchor as HTMLElement)?.contains?.(((e as FocusEvent).relatedTarget || e.target) as Node) && this.close() }), initFocusTrap(this.element, { enabled: true, initialSelector: FOCUS_SELECTOR, focusOptions: { preventScroll: true } });
    initArrowNavigation(this.element, { enabled: true, rovingTab: false, grid: { x: 1 }, typeahead: true, selector: `.tmg-media-smenu-panel-active ${FOCUS_SELECTOR}` });
  }
  public close(): void {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.lastClosedTime = performance.now();
    clearInterval(this.anchorIntervalId);
    this.element.setAttribute("inert", ""), this.element.classList.remove("tmg-media-smenu-open", "tmg-media-smenu-down", "tmg-media-smenu-fallback"), this.media.container.classList.remove("tmg-media-menu-settings");
    removeOutsideClick(this.element), removeArrowNavigation(this.element), removeFocusTrap(this.element), this.ctlr.plug("settings.overlay")?.delay();
    this.anchor = undefined;
  }

  public goTo(id: string): void {
    if (id.includes(".")) return id.split(".").forEach(this.goTo);
    if (this.navStack[this.navStack.length - 1] === id) return;
    const item = this.getItem(id);
    if (!item || (!item.items && !item.widget) || item.widget === "button" || item.widget === "toggle") return;
    const currPanel = this.navStack.length === 0 ? this.mainPanel : this.subPanels[this.navStack.length - 1];
    this.navStack.push(id);
    const nextPanel = this.getSubPanel(this.navStack.length - 1);
    nextPanel.load(item), currPanel.exit("backward"), this.showPanel(nextPanel, "forward");
  }
  public goBack(restore = false): void {
    if (this.navStack.length === 0) return;
    const currPanel = this.subPanels[this.navStack.length - 1];
    this.navStack.pop();
    currPanel.exit("forward"), this.showPanel(this.navStack.length === 0 ? this.mainPanel : this.subPanels[this.navStack.length - 1], "backward", restore);
  }
  private showPanel(panel: BaseMenuPanel, dir: PanelDir = "forward", restore = false): void {
    panel.enter(dir, restore), this.syncHeight(panel), syncArrowNavigation(this.element);
  }

  public syncUI(id?: string): void {
    id ? this.subPanels[this.navStack.indexOf(id)]?.syncUI() : this.subPanels.forEach((p) => p.syncUI()), this.syncMain();
    this.isOpen && requestAnimationFrame(() => this.syncHeight(this.navStack.length === 0 ? this.mainPanel : this.subPanels[this.navStack.length - 1]), this.signal);
  }
  private syncMain(): void {
    this.mainPanel.sync(this.registry.getAll().filter((item) => !this.config.blacklist.includes(item.id) && !isMenuHidden(item.hidden) && (!item.feature || !!this.media.features[item.feature])));
    this.isOpen && requestAnimationFrame(() => this.syncHeight(this.navStack.length === 0 ? this.mainPanel : this.subPanels[this.navStack.length - 1]), this.signal);
  }
  private syncHeight(panel: BaseMenuPanel, height = panel.contentHeight): void {
    requestAnimationFrame(() => this.isOpen && (height ||= panel.contentHeight) && (this.element.style.height = `${height}px`), this.signal);
  }
  private syncPosition(anchor = this.anchor): void {
    if (!this.isOpen) return;
    const isContext = isPOJO(anchor),
      menuWidth = this.element.offsetWidth || 320,
      fallback = !anchor || (!isContext && !this.ctlr.plug("settings.overlay")?.state.visible),
      { top: cTop, left: cLeft, width: cWidth, height: cHeight } = this.media.container.getBoundingClientRect(),
      { top: aTop, left: aLeft, width: aWidth } = fallback ? NIL : isContext ? { top: (anchor as any).y, left: (anchor as any).x + menuWidth / 2, width: 0 } : (anchor as any).getBoundingClientRect(),
      y = fallback ? `calc(100% - var(--tmg-media-current-global-safe-inset-bottom))` : aTop - cTop,
      x = fallback ? `calc(100% - var(--tmg-media-current-safe-inset-x) - ${menuWidth}px)` : clamp(this.safeMargin, aLeft - cLeft + aWidth / 2 - menuWidth / 2, cWidth - menuWidth - this.safeMargin);
    this.element.style.setProperty("--tmg-smenu-anchor-x", isStr(x) ? x : `${x}px`), this.element.style.setProperty("--tmg-smenu-anchor-y", isStr(y) ? y : `${y}px`);
    const isDown = isNum(y) && y < cHeight / 2;
    isNum(y) ? this.element.style.setProperty("--tmg-smenu-max-height", `${Math.round(isDown ? cHeight - y - this.safeMargin : y - (parseFloat(this.ctlr.settings.css.currentTopWrapperHeight as string) || 0) - this.safeMargin)}px`) : this.element.style.removeProperty("--tmg-smenu-max-height");
    this.element.classList.toggle("tmg-media-smenu-fallback", fallback || isContext), this.element.classList.toggle("tmg-media-smenu-down", isDown);
  }

  public get anchored(): boolean {
    return !!(this.anchor as HTMLElement)?.tagName;
  }
  private getSubPanel(depth: number): SubMenuPanel {
    if (!this.subPanels[depth]) {
      const p = new SubMenuPanel(this.ctlr, undefined);
      p.setup(), (p.onGoBack = this.goBack);
      p.onItemClick = (item) => this.goTo(item.id);
      this.element.append(p.element), syncFocusTrap(this.element);
      this.subPanels[depth] = p;
    }
    return this.subPanels[depth];
  }
  public getItem(id: string, items = this.registry.getAll()): SettingsMenuItem | undefined {
    for (const item of items)
      if (item.id === id) return item;
      else if (item.items) {
        const found = this.getItem(id, item.items);
        if (found) return found;
      }
    return undefined;
  }

  private mergeItem(item: SettingsMenuItem): SettingsMenuItem {
    const prev = this.getItem(item.id);
    if (!prev && isObj<MenuHiddenObj>(item.hidden)) {
      if (item.hidden.configPaths) for (const path of item.hidden.configPaths) this.ctlr.config.on(path, () => this.isOpen && this.syncMain(), { signal: this.signal });
      if (item.hidden.mediaPaths) for (const path of item.hidden.mediaPaths) this.media.on(path, () => this.isOpen && this.syncMain(), { signal: this.signal });
    } else if (prev) {
      if (item.items)
        for (const subItem of item.items) {
          const exSub = (prev.items ??= []).find((i) => i.id === subItem.id);
          exSub ? this.mergeItem(subItem) : prev.items.push(subItem);
        }
      if (item.actions) prev.actions = [...(prev.actions || []), ...item.actions];
      if (item.footerActions) prev.footerActions = [...(prev.footerActions || []), ...item.footerActions];
      if (item.tipHTML && !prev.tipHTML) prev.tipHTML = item.tipHTML;
      return prev;
    }
    return item;
  }
  public register(items?: SettingsMenuItem | SettingsMenuItem[]): void {
    if (items) isArr(items) ? items.forEach((item) => ((item = this.mergeItem(item)), this.registry.register(item.id, item))) : ((items = this.mergeItem(items)), this.registry.register(items.id, items)), this.isOpen && this.syncMain();
  }
  public registerFirst(item?: SettingsMenuItem): void {
    if (item) (item = this.mergeItem(item)), this.registry.registerFirst(item.id, item), this.isOpen && this.syncMain();
  }
  public registerBefore(key: string, item?: SettingsMenuItem): void {
    if (item) (item = this.mergeItem(item)), this.registry.registerBefore(key, item.id, item), this.isOpen && this.syncMain();
  }
  public registerAfter(key: string, item?: SettingsMenuItem): void {
    if (item) (item = this.mergeItem(item)), this.registry.registerAfter(key, item.id, item), this.isOpen && this.syncMain();
  }
  public unregister(id: string): void {
    this.registry.unregister(id), this.isOpen && this.syncMain();
  }

  protected override onDestroy(): void {
    this.mainPanel?.destroy();
    for (const panel of this.subPanels) panel.destroy();
    this.subPanels.length = this.navStack.length = 0;
    this.registry.clear(), this.unmount();
    super.onDestroy();
  }
}

declare module "@defs/registries" {
  interface PinRegistryMap {
    "panel.menu": typeof PanelMenuPin;
  }
}
