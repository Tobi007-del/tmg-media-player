import { BaseSliderPlug } from "@plugs/base/slider";
import type { VolumeConfig, VolumeState } from "./types";
import { VOLUME_BUILD } from "./build";
import type { Controller } from "@core/controller";
import { REvent, TERMINATOR } from "sia-reactor";
import type { CtlrMedia } from "@defs/contract";
import { clamp } from "@utils/num";
import { AUDIO_CONTEXT, connectToAudioManager, disconnectFromAudioManager, globalState } from "@tools/runtime";
import { KeyMod } from "../keys";
import { silence } from "sia-reactor/modules";

export class VolumePlug extends BaseSliderPlug<VolumeConfig, VolumeState> {
  public static readonly plugName = "volume";
  public static readonly BUILD = VOLUME_BUILD;
  protected shadowVolume?: number;
  protected gainNode?: GainNode | null;
  protected get ctime(): number {
    return AUDIO_CONTEXT?.currentTime ?? 0;
  }
  protected get toggleKey() {
    return "muted" as const;
  }

  constructor(ctlr: Controller, config = ctlr.settings.volume) {
    super(ctlr, config, { aptValue: 0, audioSetup: false });
    // this.sliderAptValue = 5; // old yt mime
  }

  public override mount(): void {
    globalState.audioCtxReady ? this.connectAudio() : globalState.once("audioCtxReady", this.connectAudio, { signal: this.signal });
  }

  public override wire(): void {
    // Variables Assignment
    this.state.aptValue = clamp(this.config.min, this.media[this.ctlr.gospel].volume, this.config.max);
    this.shouldToggle = this.useAptValue = this.media[this.ctlr.gospel].muted;
    this.media.intent.volume = this.shouldToggle ? 0 : this.state.aptValue;
    // Event Listeners
    this.media.element.addEventListener("volumechange", this.handleNativeVolumeChange, { capture: true, signal: this.signal }), this.handleNativeVolumeChange();
    // Ctlr Media Setters
    this.media.set("intent.volume", (v) => clamp(this.shouldToggle ? 0 : this.config.min, v, this.config.max), { signal: this.signal }); // #VALIDATOR: rules enforcement
    this.media.set("state.volume", (v) => ((this.ctlr.isNativeEl || !this.ctlr.flags.wired) && v !== this.shadowVolume ? TERMINATOR : v), { signal: this.signal }); // #DICTATOR: reliable authority
    // ----------- Watchers
    this.media.watch("tech", () => this.media.tech.polyfill(["volume", "muted"], this.ctlr.isNativeEl), { init: true, signal: this.signal });
    // ----------- Listeners
    this.media.on("intent.volume", this.handleVolumeIntent, { capture: true, init: this.ctlr.flags.wired, initType: "set", signal: this.signal }); // #HIGHER-POWER: power arbitration
    this.media.on("intent.muted", this.handleMutedIntent, { capture: true, init: this.ctlr.flags.wired, initType: "set", signal: this.signal }); // #HIGHER-POWER: power arbitration
    this.media.on("state.volume", ({ value }) => this.handleSliderState(value), { init: this.ctlr.flags.wired, signal: this.signal });
    // ---- Config ---------
    this.ctlr.config.on("settings.volume.min", ({ value }) => this.handleMin(value), { init: true, signal: this.signal });
    this.ctlr.config.on("settings.volume.max", ({ value }) => this.handleMax(value), { init: true, signal: this.signal });
    this.ctlr.config.on("settings.volume.factor", () => this.setGainTarget(), { signal: this.signal });
    // Post Wiring
    this.ctlr.learn("mute", { fn: this.handleKeyMute }, this.signal);
    this.ctlr.learn("volumeUp", { fn: this.handleKeyVolumeUp, keyboard: { phase: "keydown" } }, this.signal);
    this.ctlr.learn("volumeDown", { fn: this.handleKeyVolumeDown, keyboard: { phase: "keydown" } }, this.signal);
    super.wire();
  }

  protected handleVolumeIntent(e: REvent<CtlrMedia, "intent.volume">, isNext = this.nextLevel === e.value): void {
    if (isNext) this.nextLevel = null;
    if (e.resolved) return;
    this.setValueState(e.value, isNext);
    this.ctlr.isNativeEl && this.setGainTarget(e.value);
    if (!isNext && e.value > 0) this.media.settings.defaultMuted = false; // youtube courtesy
    if (this.ctlr.isNativeEl || !this.ctlr.flags.wired) this.media.state.volume = this.shadowVolume = e.value;
    // e.resolve(this.name); // #UMBRELLA: must envelope logic
  }

  protected handleMutedIntent(e: REvent<CtlrMedia, "intent.muted">, isNext = this.nextToggle === e.value): void {
    if (isNext) this.nextToggle = null;
    if (e.resolved) return;
    if (!isNext && this.media.state.muted === e.value && !!this.media.state.volume) return e.resolve(this.name);
    this.setToggleState(e.value, isNext);
    this.media.state.muted = e.value;
    // e.resolve(this.name); // #UMBRELLA: must envelope logic
  }

  protected handleKeyMute(): void {
    this.toggle("auto"), this.media.features.volume && this.media.wonce("state.volume", (v) => v && this.ctlr.notify?.("volumeUp"), { signal: this.signal });
  }
  protected handleKeyVolumeUp(_: KeyboardEvent, mod: KeyMod): void {
    this.changeAptValue(this.ctlr.plug("settings.keys")?.getModded("volume", mod, this.config.skip) ?? this.config.skip);
  }
  protected handleKeyVolumeDown(_: KeyboardEvent, mod: KeyMod): void {
    this.changeAptValue(-(this.ctlr.plug("settings.keys")?.getModded("volume", mod, this.config.skip) ?? this.config.skip));
    if (!this.useAptValue && this.media.features.volume) !this.media.state.volume ? this.ctlr.notify?.("volumeMuted") : this.media.wonce("state.volume", (v) => !v && this.ctlr.notify?.("volumeMuted"), { signal: this.signal });
  }

  protected handleNativeVolumeChange(): void {
    (this.media.element.volume = 1), this.ctlr.isNativeEl && this.media.state.muted !== this.media.element.muted && silence(this.toggle); // even advanced systems have edge cases
  }

  protected connectAudio(): void {
    if (this.state.audioSetup || connectToAudioManager(this.media.element) === "unavailable") return;
    this.gainNode = this.media.element._tmgGainNode;
    const DCN = this.media.element._tmgDynamicsCompressorNode;
    if (DCN) (DCN.threshold.value = -30), (DCN.knee.value = 20), (DCN.ratio.value = 12), (DCN.attack.value = 0.003), (DCN.release.value = 0.25);
    this.state.audioSetup = true;
    this.ctlr.isNativeEl && this.setGainTarget();
  }
  protected disconnectAudio(): void {
    if (!this.state.audioSetup) return;
    this.media.element.volume = clamp(0, this.media.state.volume / 100, 1);
    disconnectFromAudioManager(this.media.element);
    this.state.audioSetup = false;
  }
  public setGainTarget(value = this.media.state.volume, time = 0.05): void {
    this.gainNode?.gain.setTargetAtTime((value / 100) * this.config.factor, this.ctime, time);
  }

  protected override onDestroy(): void {
    this.disconnectAudio(), super.onDestroy();
  }
}

export type * from "./types";
export * from "./build";

declare module "@defs/registries" {
  interface PlugRegistryMap {
    "settings.volume": typeof VolumePlug;
  }
}

declare module "@defs/config" {
  interface Settings {
    volume: VolumeConfig;
  }
}
