import { setTimeout } from "@t007/utils";
import { createEl } from "@utils/dom";
import { Controllable } from "@core/controllable";
import { FOCUS_SELECTOR } from "@plugs/settings/panel/build";

export type PanelDir = "forward" | "backward" | "none";

export abstract class BaseMenuPanel<Config = any> extends Controllable<Config> {
  public element!: HTMLDivElement;
  public content!: HTMLDivElement;
  public lastFocused: HTMLElement | null = null;

  protected override onSetup(): void {
    this.create(), this.wire();
  }

  public create(className = "") {
    this.element = createEl("div", { className: `tmg-media-smenu-panel tmg-media-cover tmg-media-no-pointer ${className}`.trim() });
    return this.element.append((this.content = createEl("div", { className: "tmg-media-smenu-panel-content" }))), this.element;
  }

  public wire(): void {
    this.element.addEventListener("focusin", ({ target }) => (this.lastFocused = target as HTMLElement), { signal: this.signal });
  }

  public enter(dir: PanelDir = "forward", restore = false): void {
    if (!restore) this.lastFocused = null;
    this.element.classList.remove("tmg-media-smenu-panel-exit", "tmg-media-smenu-panel-active");
    (this.element.dataset.dir = dir), this.element.style.removeProperty("display"), this.element.removeAttribute("inert");
    void this.element.offsetWidth, this.element.classList.add("tmg-media-smenu-panel-active");
    restore && setTimeout(() => this.isActive && (this.lastFocused ? this.lastFocused.focus({ preventScroll: true }) : this.focusFirst()), 50, this.signal);
  }
  public exit(dir: PanelDir = "backward"): void {
    (this.element.dataset.dir = dir), this.element.setAttribute("inert", "");
    this.element.classList.remove("tmg-media-smenu-panel-active", "tmg-media-smenu-panel-exit");
    this.element.style.display = "none";
  }

  protected focusFirst(selector = FOCUS_SELECTOR): void {
    const onTimeout = () => {
      if (!this.isActive) return;
      const active = this.element.querySelector<HTMLElement>(".tmg-media-smenu-option-active");
      (active || this.element.querySelector<HTMLElement>(selector))?.focus({ preventScroll: true }), !active && (this.content.scrollTop = 0);
    };
    setTimeout(onTimeout, 50, this.signal);
  }

  public get isActive(): boolean {
    return this.element.classList.contains("tmg-media-smenu-panel-active");
  }
  public get contentHeight(): number {
    // prettier-ignore
    return Array.prototype.reduce.call(this.element.children, ((acc: number, el: HTMLElement) => {
      const oldHeight = el.style.height;
      el.style.height = "auto";
      const h = el.scrollHeight;
      return (oldHeight ? (el.style.height = oldHeight) : el.style.removeProperty("height"), acc + h);
    }) as any, 0) as number;
  }
}
