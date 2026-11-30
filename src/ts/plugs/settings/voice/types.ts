import type { ToastOptions } from "@t007/toast";
import type { Action } from "@defs/actions";
import { UISettings } from "@defs/UIOptions";

export type VoiceStage = "anytime" | "pre-route" | "post-route" | "never" | "";
export type VoiceMatch = "blob" | "chunk" | "";

export interface VoiceCommands extends Record<Action["id"], string | string[]> {}

export interface VoiceAiConfig {
  active: boolean;
  persona: { model: string; limit: number; voice: string; preference: string };
  feedback: { captions: boolean; volume: number; rate: number };
  apiKey: string;
  endpoint: string;
  history: Array<{ role: "user" | "assistant"; content: string }>;
  draft: { frame: number; text: string };
}

export interface VoiceConfig {
  active: UISettings<boolean | "passive">;
  muted: boolean;
  ai: VoiceAiConfig;
  process: {
    accuracy: number;
    allowCommands: boolean;
    stage: UISettings<VoiceStage>;
    defaultMatch: UISettings<VoiceMatch>;
  };
  routing: {
    timeout: number;
    startOnMedia: boolean;
    requireSubmit: UISettings<boolean | "auto">;
    autoToggles: boolean;
  };
  commands: VoiceCommands;
  toasts: {
    behavior: UISettings<"persistent" | "auto" | "strict">; // "persistent" means UI always show, "auto" means UI show on speech, "strict" means UI after wake word
    quoter: ToastOptions;
    router: ToastOptions;
  };
}

export interface VoiceAiState {
  status: string;
  prompt: string;
  speech: string;
  speaking: boolean;
}

export interface VoiceState {
  ctx: string; // "*" means no context, otherwise it's a path like "media" or "settings"
  routing: boolean;
}

export interface AiResponse {
  action?: Action["id"];
  path?: string;
  value?: any;
  type?: "delete" | string;
  query?: string;
  speech?: string;
}

declare module "@defs/actions" {
  interface Action {
    voice?: {
      stage?: VoiceStage;
      match?: VoiceMatch;
    };
  }
}
