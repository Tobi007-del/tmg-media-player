import { silence } from "sia-reactor/modules";
import { BasePlug } from "../../base";
import { PANEL_BUILD, TIPS_HTML } from "./build";
import type { PanelConfig, PanelState } from "./types";
import { PanelMenuPin } from "./menu";
import { IconRegistry, PinRegistry } from "@core/registries";
import { createEl } from "@utils/dom";
import { mockAsync } from "@utils/fn";
import { parseCSSTime } from "@utils/str";
import type { Controller } from "@core/controller";

export class PanelPlug extends BasePlug<PanelConfig, PanelState> {
  public static readonly plugName = "panel";
  public static readonly BUILD = PANEL_BUILD;
  public menu?: PanelMenuPin;
  public closeBtn!: HTMLButtonElement | null;
  protected moreReady = false;
  protected wasPaused = false;

  constructor(ctlr: Controller, config = ctlr.settings.panel) {
    super(ctlr, config, { moreOpen: false });
    const Pin = PinRegistry.get("panel.menu");
    if (Pin) (this.menu = new Pin(this.ctlr, this.config.menu)).onMoreClick = this.toggleMore;
  }

  public override mount(): void {
    !this.ctlr.queryDOM(".tmg-media-settings") && this.ctlr.DOM.contentWrapper?.insertAdjacentHTML("beforeend", `<div class="tmg-media-settings tmg-media-cover tmg-media-fill tmg-media-curve" inert><div class="tmg-media-settings-content tmg-media-fill"><div class="tmg-media-settings-top-panel"><button type="button" class="tmg-media-settings-close-btn">${IconRegistry.get("returnBack")}<span>Close Settings</span></button></div><div class="tmg-media-settings-bottom-panel"><p>Choose Your Color Palette</p></div></div></div>`);
    this.ctlr.DOM.settings = this.ctlr.queryDOM(".tmg-media-settings");
    this.ctlr.DOM.settingsContent = this.ctlr.queryDOM(".tmg-media-settings-content");
    this.closeBtn = this.ctlr.queryDOM(".tmg-media-settings-close-btn");
    this.menu?.mount();
  }
  public override unmount(): void {
    this.menu?.unmount();
    this.media.container.classList.remove("tmg-media-more-settings");
    this.ctlr.DOM.settings?.remove();
    this.ctlr.DOM.settings = this.ctlr.DOM.settingsContent = null;
    this.moreReady = false;
  }

  public override wire(): void {
    // Event Listeners
    this.closeBtn?.addEventListener("click", this.hideMore, { signal: this.signal });
    // State Listeners
    this.state.on("moreOpen", ({ value }) => this.media.container.classList.toggle("tmg-media-more-settings", value), { signal: this.signal });
    // Ctlr Media Listeners
    this.media.on("state.paused", ({ value }) => !value && this.hideMore(), { signal: this.signal });
    // Utility Injection
    this.menu?.wire();
    // Post Wiring
    this.ctlr.learn("settings", { fn: () => (this.menu?.config.actionable ? this.menu.toggle(undefined, true) : this.toggleMore()) }, this.signal);
    super.wire();
  }

  public async toggleMore(): Promise<void> {
    this.state.moreOpen ? await this.hideMore() : await this.showMore();
  }
  public async showMore(): Promise<void> {
    if (this.state.moreOpen) return;
    if (!this.moreReady) this.setupMore(), (this.moreReady = true);
    (this.wasPaused = this.media.state.paused), this.config.autoPause && silence(() => (this.media.intent.paused = true));
    this.menu?.anchored && this.menu.close(), (this.state.moreOpen = true);
    await mockAsync(parseCSSTime(this.settings.css.panelTransitionTime));
    this.ctlr.plug("settings.overlay")?.show();
    this.ctlr.DOM.settings?.removeAttribute("inert"), this.ctlr.DOM.content?.setAttribute("inert", "");
    this.menu?.anchored && this.closeBtn?.focus();
  } // #STANDALONE: needs scoped behavior
  public async hideMore(): Promise<void> {
    if (!this.state.moreOpen) return;
    this.menu?.anchored && this.menu.close(), (this.state.moreOpen = false);
    await mockAsync(parseCSSTime(this.settings.css.panelTransitionTime));
    this.config.autoPause && silence(() => (this.media.intent.paused = this.wasPaused));
    this.ctlr.DOM.settings?.setAttribute("inert", ""), this.ctlr.DOM.content?.removeAttribute("inert");
  } // #STANDALONE: needs scoped behavior

  public async showTips() {
    await this.hideMore();
    t007.alert(TIPS_HTML, { id: `${this.ctlr.config.id}-tips-dialog`, rootElement: this.ctlr.DOM.content, confirmText: "Got it!" });
  }

  protected setupMore() {
    // Theming
    // prettier-ignore
    const options = [{ option: "Light blue", value: "#3198f5" }, { option: "Hot pink", value: "#ff69b4" }, { option: "Fiery red", value: "#ff0033" }, { option: "Neon green", value: "#2cff05" }, { option: "Custom hue", value: "custom" }, { option: "Video derived", value: "auto" }],
      gcolors = options.slice(0, -2).map((opt) => opt.value),
      defs = { brand: this.settings.css.brandColor as string ?? "#e26e02", theme: this.settings.css.themeColor as string ?? "#ffffff", bcolors: ["#e26e02", ...gcolors], tcolors: ["#ffffff", ...gcolors] },
      bField = t007.field({ type: "select", label: "Brand color", helperText: { info: "Sets the primary color for the interface" }, options: [{ option: "Tastey orange", value: "#e26e02" }, ...options], value: !defs.bcolors.includes(defs.brand as string) ? (!this.settings.css.syncWithMedia.brandColor ? "custom" : "auto") : defs.brand }),
      cBField = t007.field({ type: "color", helperText: false }),
      tField = t007.field({ type: "select", label: "Theme color", helperText: { info: "Sets the base color for text and controls" }, options: [{ option: "Pure white", value: "#ffffff" }, ...options], value: !defs.tcolors.includes(defs.theme as string) ? (!this.settings.css.syncWithMedia.themeColor ? "custom" : "auto") : defs.theme }),
      cTField = t007.field({ type: "color", helperText: false }),
      bWrapper = createEl("div", { className: "tmg-media-settings-brand-wrapper" }),
      tWrapper = createEl("div", { className: "tmg-media-settings-theme-wrapper" });
    this.ctlr.config.watch("settings.css.brandColor", (v = defs.brand) => ((v = (v as string).toLowerCase()), (cBField.inputEl.value = v), cBField.style.setProperty("--input-color", v), (bField.inputEl.value = !defs.bcolors.includes(v) ? (!this.settings.css.syncWithMedia.brandColor ? "custom" : "auto") : v)), { init: true, signal: this.signal });
    this.ctlr.config.watch("settings.css.themeColor", (v = defs.theme) => ((v = (v as string).toLowerCase()), (cTField.inputEl.value = v), cTField.style.setProperty("--input-color", v), (tField.inputEl.value = !defs.tcolors.includes(v) ? (!this.settings.css.syncWithMedia.themeColor ? "custom" : "auto") : v)), { init: true, signal: this.signal });
    this.ctlr.DOM.settingsContent?.lastElementChild?.append((bWrapper.append(bField, cBField), bWrapper), (tWrapper.append(tField, cTField), tWrapper));
    const id = { theme: "", brand: "" },
      sync = (cb: any, req = true, type = "brand") => ((this.settings.css.syncWithMedia[`${type}Color`] = req), cb(req)),
      assert = (opts: any, type: "brand" | "theme" = "brand") => this.ctlr.toast?.update(id[type], opts),
      setBColor = async (val: string) => {
        id.brand && t007.toast?.dismiss(id.brand);
        let col;
        if (val === "custom") return cBField.inputEl.click();
        if (val !== "auto") col = this.settings.css.brandColor = val;
        else col = this.settings.css.brandColor = (await this.ctlr.plug("settings.frame")?.getMainColor(this.media.state.currentTime)) ?? this.ctlr.plug("settings.css")?.build.brandColor!; // said 'video' not 'poster' derived
        const cb = (s: any) => (bField.inputEl.value = defs.bcolors.includes(col as string) ? (col as string) : s ? "auto" : "custom"),
          No = () => (sync(cb, false), assert({ actions: { Yes } })),
          Yes = () => (sync(cb, true), assert({ actions: { No } }));
        sync(cb, val === "auto");
        val === "auto" && (id.brand = this.ctlr.toast?.("The brand color will change anytime a video loads", { tag: "tmg-bync", icon: "🎨", autoClose: 15000, hideProgressBar: false, actions: { No }, onClose: () => (id.brand = ""), signal: this.signal }) || "");
      },
      setTColor = async (val: string) => {
        id.theme && t007.toast?.dismiss(id.theme);
        let col;
        if (val === "custom") return cTField.inputEl.click();
        if (val !== "auto") col = this.settings.css.themeColor = val;
        else col = this.settings.css.themeColor = (await this.ctlr.plug("settings.frame")?.getMainColor(this.media.state.currentTime)) ?? this.ctlr.plug("settings.css")?.build.themeColor!;
        const cb = (s: any) => (tField.inputEl.value = defs.tcolors.includes(col as string) ? (col as string) : s ? "auto" : "custom"),
          No = () => (sync(cb, false, "theme"), assert({ actions: { Yes } }, "theme")),
          Yes = () => (sync(cb, true, "theme"), assert({ actions: { No } }, "theme"));
        sync(cb, val === "auto", "theme");
        val === "auto" && (id.theme = this.ctlr.toast?.("The theme color will change anytime a video loads", { tag: "tmg-tync", icon: "🎨", autoClose: 15000, hideProgressBar: false, actions: { No }, onClose: () => (id.theme = ""), signal: this.signal }) || "");
      };
    cBField.inputEl.addEventListener("input", ({ target }: any) => this.ctlr.throttle("brandColorPicking", () => setBColor(target.value), 150), { signal: this.signal }), [bField, cBField].forEach((el) => el.inputEl.addEventListener("change", ({ target }: any) => setBColor(target.value), { signal: this.signal }));
    cTField.inputEl.addEventListener("input", ({ target }: any) => this.ctlr.throttle("themeColorPicking", () => setTColor(target.value), 150), { signal: this.signal }), [tField, cTField].forEach((el) => el.inputEl.addEventListener("change", ({ target }: any) => setTColor(target.value), { signal: this.signal }));
    // Helpful Tips
    const tipsBtn = createEl("button", { className: "tmg-media-settings-tips-btn", innerHTML: `<span>💡 Did You Know?</span>` });
    this.closeBtn?.insertAdjacentElement("afterend", tipsBtn);
    tipsBtn.addEventListener("click", this.showTips, { signal: this.signal });
  }

  protected override onDestroy(): void {
    this.menu?.destroy(), super.onDestroy();
  }
}

declare module "@defs/registries" {
  interface PlugRegistryMap {
    "settings.panel": typeof PanelPlug;
  }
  interface ControllerDOMMap {
    settings?: HTMLDivElement | null;
    settingsContent?: HTMLDivElement | null;
  }
}

declare module "@defs/config" {
  interface Settings {
    panel: PanelConfig;
  }
}

export type * from "./types";
export * from "./build";
export * from "./menu";
