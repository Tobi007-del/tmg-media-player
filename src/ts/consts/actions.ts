import { Action } from "@defs/actions";

export const ACTION_LOGIC_OPS = ["set", "increment", "decrement", "toggle"] as const;

export const ACTION_DICT = {
  // --- Keyboard-only actions (no default voice triggers; path router covers voice) ---
  playPause: { label: "Playback: Play or Pause" },
  previous: { label: "Playback: Previous or Restart", notify: "mediaPrevious", gates: ["previousItem"] },
  next: { label: "Playback: Next", notify: "mediaNext", gates: ["nextItem"] },
  timeSkipFwd: { label: "Time: Skip forward", notify: "fwd" },
  timeSkipBwd: { label: "Time: Skip backward", notify: "bwd" },
  timeStart: { label: "Time: Restart", logic: [{ path: "media.intent.currentTime", op: "set", value: 0 }] },
  timeEnd: { label: "Time: End" },
  timePreviousChapter: { label: "Time: Chapter previous", notify: "chapter", gates: ["previousChapter"] },
  timeNextChapter: { label: "Time: Chapter next", notify: "chapter", gates: ["nextChapter"] },
  volumeUp: { label: "Volume: Increase", notify: "volumeUp", gates: ["volume"] },
  volumeDown: { label: "Volume: Decrease", notify: "volumeDown", gates: ["volume"] },
  brightnessUp: { label: "Brightness: Increase", notify: "brightnessUp", gates: ["brightness"] },
  brightnessDown: { label: "Brightness: Decrease", notify: "brightnessDown", gates: ["brightness"] },
  playbackRateUp: { label: "Playback: Speed increase", notify: "playbackRateUp", gates: ["playbackRate"] },
  playbackRateDown: { label: "Playback: Speed decrease", notify: "playbackRateDown", gates: ["playbackRate"] },
  timeStepFwd: { label: "Frame: Next (while paused)" },
  timeStepBwd: { label: "Frame: Previous (while paused)" },
  captions: { label: "Captions: Show or Hide", notify: "captions", gates: ["textVisible"] },
  captionsFontSizeUp: { label: "Captions: Font size increase", gates: ["textVisible"] },
  captionsFontSizeDown: { label: "Captions: Font size decrease", gates: ["textVisible"] },
  captionsFontFamily: { label: "Captions: Font family rotate", gates: ["textVisible"] },
  captionsFontWeight: { label: "Captions: Font weight rotate", gates: ["textVisible"] },
  captionsFontOpacity: { label: "Captions: Font opacity rotate", gates: ["textVisible"] },
  captionsBackgroundOpacity: { label: "Captions: Background opacity rotate", gates: ["textVisible"] },
  captionsWindowOpacity: { label: "Captions: Window opacity rotate", gates: ["textVisible"] },
  captionsCharacterEdgeStyle: { label: "Captions: Character edge style rotate", gates: ["textVisible"] },
  captionsTextAlignment: { label: "Captions: Text alignment rotate", gates: ["textVisible"] },
  captionsResetPos: { label: "Captions: Window position reset", gates: ["textVisible"] },
  objectFit: { label: "Object fit rotate", gates: ["objectFit"] },
  capture: { label: "Frame: Capture", notify: "capture", gates: ["frameCapture"] },
  settings: { label: "Settings toggle", zen: true },
  // --- Logic-expressible actions (logic[] + keyboard, no default voice triggers) ---
  mute: { label: "Volume: Mute or Unmute", notify: "volumeMuted", gates: ["muted"] },
  dark: { label: "Brightness: Dark or Light", notify: "brightnessDark", gates: ["dark"] },
  fullscreen: { label: "Modes: Fullscreen toggle", notify: "fullscreen", logic: [{ path: "media.intent.fullscreen", op: "toggle" }], zen: true, gates: ["fullscreen"] },
  theater: { label: "Modes: Theater toggle", notify: "theater", logic: [{ path: "media.intent.theater", op: "toggle" }], zen: true, gates: ["theater"] },
  pictureInPicture: { label: "Modes: Picture in picture toggle", notify: "pictureInPicture", logic: [{ path: "media.intent.pictureInPicture", op: "toggle" }], zen: true, gates: ["pictureInPicture"] },
  cast: { label: "Modes: Cast toggle", notify: "cast", logic: [{ path: "media.intent.cast", op: "toggle" }], gates: ["cast"] },
  airplay: { label: "Modes: Airplay toggle", notify: "airplay", logic: [{ path: "media.intent.airplay", op: "toggle" }], gates: ["airplay"] },
  escape: { label: "Modes: Escape pop-up", zen: true },
  timeFormat: { label: "Time: Format rotate" },
  timeMode: { label: "Time: Mode switch" },
  // --- Compound (voice|time)-only actions (voice engine meta, path router can't reach these) ---
  reload: { label: "Reload media", zen: true },
  skipAd: { label: "Skip advertisement", zen: true, gates: ["adSkip"] },
  temporalUndo: { label: "Time travel: Undo", zen: true, gates: ["temporalUndo"] },
  temporalRedo: { label: "Time travel: Redo", zen: true, gates: ["temporalRedo"] },
  voiceWake: { label: "Voice: Wake up", zen: true, logic: [{ path: "settings.voice.active.value", op: "set", value: true }] },
  voiceQuit: { label: "Voice: Quit", zen: true, logic: [{ path: "settings.voice.active.value", op: "set", value: false }] },
  voiceMute: { label: "Voice: Mute or Unmute", zen: true, logic: [{ path: "settings.voice.muted", op: "toggle" }] },
  voiceSleep: { label: "Voice: Sleep", zen: true, logic: [{ path: "settings.voice.active.value", op: "set", value: "passive" }] },
  ai: { label: "Voice: AI Toggle", zen: true, logic: [{ path: "settings.voice.ai.active", op: "toggle" }], gates: ["ai"] },
  aiStop: { label: "Voice: AI Stop", zen: true, gates: ["aiStop"] },
  voicePrevious: { label: "Voice: Go back or undo", zen: true, gates: ["voicePrevious"] },
  voiceNext: { label: "Voice: Go forward or redo", zen: true, gates: ["voiceNext"] },
  voiceClear: { label: "Voice: Clear or reset context", zen: true, gates: ["voiceClear"] },
  voiceSubmit: { label: "Voice: Submit", zen: true, gates: ["voiceSubmit"] },
  voiceToggleOn: { label: "Voice: Turn on", zen: true },
  voiceToggleOff: { label: "Voice: Turn off", zen: true },
} as const satisfies Record<string, Omit<Action, "id">>;

export const ACTION_ENTRIES: Record<string, Action> = {};
for (const k of Object.keys(ACTION_DICT)) ACTION_ENTRIES[k] = { id: k as Action["id"], ...ACTION_DICT[k as Action["id"]] };

export const NEW_ACTIONS: Action["id"][] = ["ai", "aiStop"];
