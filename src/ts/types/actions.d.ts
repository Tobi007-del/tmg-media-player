import type { ToastOptions } from "@t007/toast";
import type { ACTION_DICT, ACTION_LOGIC_OPS } from "@consts/actions";
import type { MediaFeatures } from "@defs/contract";

export type ActionLogicOp = (typeof ACTION_LOGIC_OPS)[number];

export interface ActionLogic {
  path: string; // any path reachable from { media, settings }, e.g. "media.intent.volume", "settings.time.format.value"
  fpath?: string; // UI friendly formatted path, e.g. "Media > Intent > Volume"
  value?: any; // required for "set"; optional for "increment"/"decrement"; unused for "toggle"
  op?: ActionLogicOp; // defaults to "set"
}

export interface Action {
  id: keyof typeof ACTION_DICT;
  label?: string;
  gates?: Array<keyof MediaFeatures>; // gates notifications/toasts: aborts them if any listed feature is false
  logic?: Array<ActionLogic>; // serializable ops, wide scope on { media, settings }
  fn?: (...args: any[]) => void; // transient; undefined when serialized, re-filled by plug on boot
  notify?: string; // notifier key to fire after execution
  toast?: ToastOptions; // A toast to show when triggered
  system?: boolean; // hidden from the Actions menu (raw key internals etc.)
  zen?: boolean; // both keys and voice respect this, only runs in settings-open / zen mode
  userCreated?: boolean; // true when created via the settings UI, unlocks edit/delete
  disabled?: boolean; // when true, the action will not run
}
