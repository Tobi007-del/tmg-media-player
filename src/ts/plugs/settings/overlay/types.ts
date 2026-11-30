import { UISettings } from "@defs/UIOptions";

export interface OverlayConfig {
  autoHide: number;
  curtain: UISettings<"cover" | "edged" | "none">;
  behavior: UISettings<"persistent" | "auto" | "strict" | "hidden">;
}

export interface OverlayState {
  visible: boolean;
}
