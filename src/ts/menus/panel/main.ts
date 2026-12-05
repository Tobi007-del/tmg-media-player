import { BaseMenuPanel } from "./base";
import { createMenuRow, destroyMenuRow, SettingsRowEl, updateMenuRow } from "./row";
import type { SettingsMenuItem } from "@menus/types";
import type { PanelMenuConfig } from "@plugs/settings/panel/types";
import { createEl, createListRenderer } from "@utils/dom";
import { IconRegistry } from "@core/registries";

export class MainMenuPanel extends BaseMenuPanel<PanelMenuConfig> {
  private moreDiv!: HTMLElement;
  private moreBtn!: HTMLButtonElement;
  private renderRows!: ReturnType<typeof createListRenderer<SettingsMenuItem, SettingsRowEl>>;
  public onItemClick?: (item: SettingsMenuItem) => void;
  public onMoreClick?: () => void;

  public override create() {
    super.create("tmg-media-smenu-main-panel");
    const list = this.content.appendChild(createEl("ul", { className: "tmg-media-smenu-main-list", role: "menu" }));
    this.renderRows = createListRenderer<SettingsMenuItem, SettingsRowEl>({ container: list, getKey: (item) => item.id, createNode: (item) => createMenuRow(this.ctlr, item, { prefix: "row", signal: this.signal, onSelect: (it) => this.onItemClick?.(it) }), updateNode: (node, item) => updateMenuRow(node, item, "row"), destroyNode: destroyMenuRow });
    this.moreBtn = createEl("button", { type: "button", className: "tmg-media-smenu-more-btn", innerHTML: `<span class="tmg-media-smenu-row-icon tmg-media-flex-center">${IconRegistry.get("returnBack")}</span><span class="tmg-media-smenu-more-label"></span>` });
    return this.content.append((this.moreDiv = createEl("div", { className: "tmg-media-smenu-divider" })), this.moreBtn), this.element;
  }

  public override wire(): void {
    super.wire();
    // Event Listeners
    this.moreBtn.addEventListener("click", () => this.onMoreClick?.(), { signal: this.signal });
    // Plug Listeners
    this.ctlr.plug("settings.panel")?.state.on("moreOpen", ({ value }, lbl = this.moreBtn?.querySelector(".tmg-media-smenu-more-label")) => lbl && (lbl.textContent = value ? "Hide more" : "Show more"), { init: true, signal: this.signal });
    // Ctlr Config Listeners
    this.ctlr.config.on("settings.panel.menu.showMore", ({ value }) => (this.moreDiv.style.display = this.moreBtn.style.display = (this.moreBtn.inert = !value) ? "none" : ""), { init: true, signal: this.signal });
  }

  public override enter(dir?: "forward" | "backward" | "none", restore = false): void {
    super.enter(dir, restore), !restore && this.focusFirst();
  }

  public sync(items: SettingsMenuItem[]): void {
    this.renderRows(items);
  }

  protected override onDestroy() {
    this.renderRows?.([]);
  }
}
