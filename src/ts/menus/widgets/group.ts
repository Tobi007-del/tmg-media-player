import type { GroupMenuItem, MenuHiddenObj, SettingsMenuItem } from "@menus/types";
import { BaseWidget } from "./base";
import { createMenuRow, destroyMenuRow, SettingsRowEl, updateMenuRow } from "@menus/panel/row";
import { createEl, createListRenderer } from "@utils/dom";
import { isMenuHidden, isObj } from "@utils/obj";

export class GroupWidget extends BaseWidget<unknown, GroupMenuItem> {
  public static readonly widgetName = "group";
  private renderRows!: ReturnType<typeof createListRenderer<SettingsMenuItem, SettingsRowEl>>;
  public onItemClick?: (item: SettingsMenuItem) => void;

  public override create(): HTMLElement {
    this.element = createEl("ul", { className: "tmg-media-smenu-group-list" });
    this.renderRows = createListRenderer<SettingsMenuItem, SettingsRowEl>({ container: this.element, getKey: (sub) => sub.id, createNode: (sub) => createMenuRow(this.ctlr, sub, { prefix: "group", signal: this.signal, onSelect: (s) => this.onItemClick?.(s) }), updateNode: (node, sub) => updateMenuRow(node, sub, "group"), destroyNode: destroyMenuRow });
    return this.syncUI(), this.element;
  }

  protected override onSetup(): void {
    super.onSetup();
    for (const sub of this.config.items ?? [])
      if (isObj<MenuHiddenObj>(sub.hidden)) {
        if (sub.hidden.configPaths) for (const p of sub.hidden.configPaths) this.ctlr.config.on(p as any, this.syncUI, { dedupe: true, signal: this.signal });
        if (sub.hidden.mediaPaths) for (const p of sub.hidden.mediaPaths) this.media.on(p as any, this.syncUI, { dedupe: true, signal: this.signal });
      }
  }

  public override syncUI(): void {
    if (!this.renderRows || !this.config) return;
    const active = (this.config.items ?? []).filter((sub) => (this.settings.panel.menu.blacklist.includes(sub.id) || isMenuHidden(sub.hidden) ? false : !sub.feature || !!this.media.features[sub.feature]));
    this.renderRows(active);
  }

  protected override onDestroy(): void {
    this.renderRows?.([]);
  }
}

declare module "@defs/registries" {
  interface WidgetRegistryMap {
    group: typeof GroupWidget;
  }
}

declare module "@menus/types" {
  interface MenuItemMap<T = unknown> {
    group: GroupMenuItem;
  }
}
