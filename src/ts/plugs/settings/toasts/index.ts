import { BasePlug } from "../../base";
import type { ToastsConfig } from "./types";
import { TOASTS_BUILD } from "./build";
import { createEl } from "@utils/dom";
import { setTimeout, clamp } from "sia-reactor/utils";
import type { Toast, ToastOptions } from "@t007/toast";
import { NOOP, REvent } from "sia-reactor";
import { CtlrConfig } from "@defs/config";
import { IconRegistry } from "@core/registries";

export class ToastsPlug extends BasePlug<ToastsConfig> {
  public static readonly plugName = "toasts";
  public static readonly BUILD = TOASTS_BUILD;
  public toast?: Toast;
  public timeouts = new Map<string, Record<"tid" | "after", number>>();
  public container?: HTMLElement;

  public override mount(): void {
    this.media.container.append((this.container = createEl("div", { className: "tmg-media-toasts-container tmg-media-cover tmg-media-fill tmg-media-no-pointer tmg-media-curve" })));
    const t = t007.toaster({ rootElement: this.container, signal: this.signal, ...this.config }, this.ctlr.config.id),
      fmt = (opts: any, raw = opts?.icon, icon = (raw && IconRegistry.get(raw, true)) || raw) => (icon ? { ...opts, icon } : opts);
    this.toast = new Proxy(t, { apply: (t, _, [msg, opts]) => t(msg, fmt(opts)), get: (t, k) => (k === "update" ? (id: any, opts: any) => t.update(id, fmt(opts)) : (t as any)[k]) });
  }
  public override unmount(): void {
    this.container?.remove();
  }

  public override wire(): void {
    // Ctlr Config Listeners
    this.ctlr.config.on("settings.toasts", ({ type, value, path, target: { key } }) => type === "update" && !path.includes("reminders") && t007.toast?.doForAll("update", { [key]: ((this.toast!.defaults as any)[key] = value) }, this.ctlr.config.id), { signal: this.signal });
    this.ctlr.config.on("settings.toasts.reminders", this.handleReminders, { init: true, signal: this.signal });
    // Post Wiring
    super.wire();
  }

  protected handleReminders({ target: { key }, currentTarget: { value } }: REvent<CtlrConfig, "settings.toasts.reminders">): void {
    if ((key as string) === "target") return;
    for (const [id, entry] of this.timeouts) if (!value?.[id]) clearTimeout(entry.tid), this.timeouts.delete(id);
    for (const [id, rmdr] of Object.entries(value ?? {})) {
      const entry = this.timeouts.get(id);
      if (entry?.after === rmdr.after) continue;
      if (entry || !rmdr.target) rmdr.target = Date.now() + rmdr.after;
      this.trigger(id, rmdr, entry);
    }
  }

  protected trigger(id: string, rmdr = this.config.reminders[id], entry?: Record<"tid" | "after", number>): void {
    if (!rmdr) return;
    const rem = rmdr.target ? rmdr.target - Date.now() : 0;
    if (rem > 0) return this.timeout(id, rem, rmdr.after, entry); // rolling timeout
    const { id: _i, message, after, actionId, repeat, ...opts } = rmdr;
    repeat ? ((rmdr.target = Date.now() + after), this.timeout(id, after)) : (this.timeouts.delete(id), delete this.config.reminders[id]);
    this.ctlr.perform(actionId), this.toast?.(message, { tag: id, renotify: true, ...Object.fromEntries(Object.entries(opts).filter(([, v]) => v !== undefined)) });
  }

  protected timeout(id: string, duration = 0, after = duration, entry = this.timeouts.get(id)): void {
    clearTimeout(entry?.tid), this.timeouts.set(id, { tid: setTimeout(() => this.trigger(id), clamp(0, duration, 2147483647), this.signal), after });
  }

  protected override onDestroy(): void {
    this.timeouts.forEach(({ tid }) => clearTimeout(tid));
  }
}

export const tutorialOpts = (onGotIt: () => void = NOOP, actions?: ToastOptions["actions"]): Partial<ToastOptions> => ({ type: "info", icon: "💡", position: "center-center", hideProgressBar: false, compact: true, autoClose: 7000, actions: { ...actions, "Got it": (_, t) => (onGotIt(), t007.toast?.dismiss(t.opts.id)) } });

declare module "@defs/registries" {
  interface PlugRegistryMap {
    "settings.toasts": typeof ToastsPlug;
  }
}

declare module "@defs/config" {
  interface Settings {
    toasts: ToastsConfig;
  }
}

export type * from "./types";
export * from "./build";
