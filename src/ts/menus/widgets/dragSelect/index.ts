import { BaseWidget } from "../base";
import { createEl, createListRenderer, getElSiblingAt } from "@utils/dom";
import { isArr, parseUIOpt, resolveVal } from "@utils/obj";
import { clamp } from "@utils/num";
import { setTimeout } from "@utils/fn";
import { initVScrollerator, removeScrollAssist } from "@t007/utils/hooks/vanilla";
import { createSelectOption, destroySelectOption, updateSelectOption } from "@menus/panel/row";
import { IconRegistry } from "@core/registries";
import type { UITuple } from "@defs/UIOptions";
import type { DragSelectMenuItem } from "./types";

export class DragSelectWidget<T = unknown> extends BaseWidget<T, DragSelectMenuItem<T>> {
  public static readonly widgetName = "dragSelect";
  private renderRows!: ReturnType<typeof createListRenderer<UITuple<T>>>;
  private currentValue = "";

  public override create(): HTMLElement {
    const el = (this.element = createEl("ul", { className: "tmg-media-smenu-select-list tmg-media-smenu-drag-list", role: "listbox" }));
    this.renderRows = createListRenderer<UITuple<T>>({
      container: el,
      getKey: (opt) => opt.value as string,
      createNode: (opt) => {
        const dragHandle = this.config.onReorder ? createEl("span", { className: "tmg-media-smenu-drag-handle", innerHTML: IconRegistry.get("dragIndicator", true) || "☰" }) : null,
          li = createSelectOption(opt, dragHandle),
          editBtn = this.config.onEdit ? createEl("button", { className: "tmg-media-smenu-sub-action-btn tmg-media-smenu-edit-btn", innerHTML: IconRegistry.get("edit", true) || "✎", type: "button", title: "Edit" }) : null,
          deleteBtn = this.config.onDelete ? createEl("button", { className: "tmg-media-smenu-sub-action-btn tmg-media-smenu-delete-btn", innerHTML: IconRegistry.get("bin", true) || "✕", type: "button", title: "Delete" }) : null;
        const canReorder = resolveVal(this.config.canReorder, this.config) ?? !!this.config.onReorder,
          canEdit = resolveVal(this.config.canEdit, this.config) ?? !!this.config.onEdit,
          canDelete = resolveVal(this.config.canDelete, this.config) ?? !!this.config.onDelete;
        if (dragHandle) dragHandle.style.display = canReorder ? "" : "none";
        if (editBtn) {
          editBtn.style.display = (editBtn.inert = !canEdit) ? "none" : "";
          const onClick = (e: MouseEvent) => {
            e.stopPropagation();
            const i = (resolveVal(this.config.options, this.config) ?? []).findIndex((o) => parseUIOpt(o).value === li.optVal);
            if (i !== -1) this.config.onEdit?.(i);
          };
          editBtn.addEventListener("click", onClick, { signal: this.signal }), li.append(editBtn);
        }
        if (deleteBtn) {
          deleteBtn.style.display = (deleteBtn.inert = !canDelete) ? "none" : "";
          const onClick = (e: MouseEvent) => {
            e.stopPropagation();
            const i = (resolveVal(this.config.options, this.config) ?? []).findIndex((o) => parseUIOpt(o).value === li.optVal);
            if (i !== -1) this.config.onDelete?.(i);
          };
          deleteBtn.addEventListener("click", onClick, { signal: this.signal }), li.append(deleteBtn);
        }
        if (dragHandle) {
          const onPointerDown = (e: PointerEvent) => {
            if (e.button !== 0 || li.classList.contains("tmg-media-smenu-dragging")) return;
            e.preventDefault(), navigator.vibrate?.([50]);
            const scrollEl = (el.closest(".tmg-media-smenu-panel-content") || el.parentElement) as HTMLElement,
              initialOffsetY = el.getBoundingClientRect().top,
              initialScrollY = scrollEl.scrollTop,
              placeholder = createEl("li", { className: "tmg-media-smenu-drag-placeholder" }, {}, { cssText: `height:${li.offsetHeight}px;width:${li.offsetWidth}px;` }),
              scrollerator = initVScrollerator({ margin: 60, car: scrollEl });
            li.parentElement!.insertBefore(placeholder, li.nextElementSibling), li.classList.add("tmg-media-smenu-dragging"), (li.style.top = `${clamp(0, e.clientY - initialOffsetY - li.offsetHeight / 2, el.offsetHeight - li.offsetHeight)}px`);
            const onPointerMove = (evt: Event, ev = evt as PointerEvent) => {
              ev.preventDefault();
              const loop = () => {
                const liTop = clamp(0, scrollEl.scrollTop - initialScrollY + ev.clientY - initialOffsetY - li.offsetHeight / 2, el.offsetHeight - li.offsetHeight),
                  afterLine = getElSiblingAt(ev.clientY, "y", el.querySelectorAll<HTMLElement>(".tmg-media-smenu-select-option:not(.tmg-media-smenu-dragging)"));
                (li.style.top = `${liTop}px`), scrollerator.drive(ev.clientY, !(liTop > 0 && liTop < el.offsetHeight - li.offsetHeight), scrollEl.getBoundingClientRect().top);
                afterLine ? el.insertBefore(placeholder, afterLine) : el.append(placeholder);
              };
              this.ctlr.RAFLoop("listItemDragging", loop, this.signal);
            };
            const onPointerUp = () => {
              navigator.vibrate?.([50]), this.ctlr.cancelRAFLoop("listItemDragging"), scrollerator.reset();
              li.classList.remove("tmg-media-smenu-dragging"), (li.style.top = ""), placeholder.parentElement?.replaceChild(li, placeholder);
              const newIdx = [...el.querySelectorAll(".tmg-media-smenu-select-option")].indexOf(li),
                oldIdx = (resolveVal(this.config.options, this.config) ?? []).findIndex((o) => parseUIOpt(o).value === li.optVal);
              newIdx !== -1 && oldIdx !== -1 && newIdx !== oldIdx && this.config.onReorder?.(oldIdx, newIdx);
              for (const evt of ["pointermove", "pointerup", "pointercancel"]) el.ownerDocument.removeEventListener(evt, evt === "pointermove" ? onPointerMove : onPointerUp);
            };
            for (const evt of ["pointermove", "pointerup", "pointercancel"]) el.ownerDocument.addEventListener(evt, evt === "pointermove" ? onPointerMove : onPointerUp, { passive: false, signal: this.signal });
          };
          dragHandle.addEventListener("pointerdown", onPointerDown, { signal: this.signal });
        }
        const onClick = (e: MouseEvent) => {
          if (!this.config.onChange || li.classList.contains("tmg-media-smenu-dragging") || (dragHandle && dragHandle.contains(e.target as Node))) return;
          if (li.dataset.optDisplay === this.currentValue || (li.optVal as any) == this.currentValue) return void (this.config.closeOnSelect !== false && setTimeout(() => this.ctlr.plug("settings.panel")?.menu?.goBack(true), 0, this.signal));
          this.config.onChange?.(li.optVal) != null && ((this.currentValue = li.dataset.optDisplay!), this.syncActive());
          this.config.closeOnSelect !== false && setTimeout(() => this.ctlr.plug("settings.panel")?.menu?.goBack(true), 0, this.signal);
        };
        return li.addEventListener("click", onClick, { signal: this.signal }), li;
      },
      updateNode: (node: HTMLElement & { optVal?: T }, opt) => {
        if (node.classList.contains("tmg-media-smenu-dragging")) return;
        updateSelectOption(node, opt);
        const dragHandle = node.querySelector<HTMLElement>(".tmg-media-smenu-drag-handle"),
          editBtn = node.querySelector<HTMLElement>(".tmg-media-smenu-edit-btn"),
          deleteBtn = node.querySelector<HTMLElement>(".tmg-media-smenu-delete-btn");
        if (dragHandle) dragHandle.style.display = resolveVal(this.config.canReorder, this.config) ?? !!this.config.onReorder ? "" : "none";
        if (editBtn) editBtn.style.display = (editBtn.inert = !(resolveVal(this.config.canEdit, this.config) ?? !!this.config.onEdit)) ? "none" : "";
        if (deleteBtn) deleteBtn.style.display = (deleteBtn.inert = !(resolveVal(this.config.canDelete, this.config) ?? !!this.config.onDelete)) ? "none" : "";
        node.ariaSelected = String(opt.display === this.currentValue || (node.optVal as any) == this.currentValue);
      },
      destroyNode: destroySelectOption,
    });
    return this.syncUI(), this.element;
  }

  public override syncUI(): void {
    if (!this.renderRows) return;
    const val = resolveVal(this.config.value, this.config) ?? "";
    this.currentValue = isArr(val) ? val.join(", ") : String(val);
    this.renderRows((resolveVal(this.config.options, this.config) ?? []).map(parseUIOpt));
    this.syncActive();
  }
  private syncActive(): void {
    if (!this.config.onChange) return;
    for (const li of this.element.querySelectorAll<HTMLElement & { optVal?: T }>(".tmg-media-smenu-select-option")) {
      const active = li.dataset.optDisplay === this.currentValue || (li.optVal as any) == this.currentValue;
      li.classList.toggle("tmg-media-smenu-option-active", active), (li.ariaSelected = String(active));
    }
  }

  protected override onDestroy(): void {
    for (const el of this.element?.querySelectorAll<HTMLElement>(".tmg-media-smenu-select-label, .tmg-media-smenu-text") ?? []) removeScrollAssist(el);
    super.onDestroy();
  }
}

export type * from "./types";

declare module "@defs/registries" {
  interface WidgetRegistryMap {
    dragSelect: typeof DragSelectWidget;
  }
}

declare module "@menus/types" {
  interface MenuItemMap<T = unknown> {
    dragSelect: DragSelectMenuItem<T>;
  }
}
