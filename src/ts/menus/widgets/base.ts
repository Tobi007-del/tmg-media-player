import type { BaseMenuItem, SettingsMenuItem } from "@menus/types";
import { Controllable } from "@core/controllable";
import type { Controller } from "@core/controller";

export interface WidgetConstructor<T extends BaseWidget<any, any> = BaseWidget<any, any>> {
  new (ctlr: Controller, item: any): T;
  widgetName: string;
}

export abstract class BaseWidget<T = unknown, I extends BaseMenuItem<any> = SettingsMenuItem<T>> extends Controllable<I> {
  public static readonly widgetName: string;
  public get name() {
    return (this.constructor as WidgetConstructor).widgetName;
  }
  public element!: HTMLElement;
  public get el() {
    return this.element;
  }
  public onSync?: () => void;

  constructor(ctlr: Controller, item: I) {
    super(ctlr, item);
  }

  protected override onSetup(): void {
    if (this.config.mediaPaths) for (const path of this.config.mediaPaths) this.media.on(path, this.sync, { dedupe: true, signal: this.signal });
    if (this.config.configPaths) for (const path of this.config.configPaths) this.ctlr.config.on(path, this.sync, { dedupe: true, signal: this.signal });
    this.config.onWire?.(this.sync, this.signal);
  }

  public abstract create(): HTMLElement;

  public abstract syncUI(): void;
  public sync(): void {
    this.syncUI(), this.onSync?.();
  }

  protected override onDestroy(): void {}
}
