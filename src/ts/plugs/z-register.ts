import { PlugRegistry, PinRegistry } from "@core/registries";
import { PersistPlug } from "./settings/persist";
import { TemporalPlug } from "./settings/temporal";
import { MetadataPlug } from "./settings/metadata";
import { CSSPlug } from "./settings/css";
import { SkeletonPlug } from "./main/skeleton";
import { ObjectFitPlug } from "./settings/objectFit";
import { PosterPlug } from "./settings/poster";
import { ControlPanelPlug } from "./settings/controlPanel";
import { OverlayPlug } from "./settings/overlay";
import { NotifiersPlug } from "./settings/notifiers";
import { PlaylistPlug } from "./main/playlist";
import { AutoPlug } from "./settings/auto";
import { TimePlug } from "./settings/time";
import { LightPlug } from "./main/light";
import { VolumePlug } from "./settings/volume";
import { BrightnessPlug } from "./settings/brightness";
import { AdsPlug } from "./main/ads";
import { PlaybackRatePlug } from "./settings/playbackRate";
import { CaptionsPlug } from "./settings/captions";
import { GesturePlug } from "./settings/gesture";
import { ModesPlug } from "./settings/modes";
import { KeysPlug } from "./settings/keys";
import { VoicePlug } from "./settings/voice";
import { FastPlayPlug } from "./settings/fastPlay";
import { ToastsPlug } from "./settings/toasts";
import { LockedPlug } from "./settings/locked";
import { FramePlug } from "./settings/frame";
import { DisabledPlug } from "./main/disabled";
import { ErrorsPlug } from "./settings/errors";
import { AmbiencePlug } from "./settings/ambience";
import { SleepTimerPlug } from "./settings/sleepTimer";
import { PanelPlug } from "./settings/panel";
import { ControlPanelDraggablePin } from "./settings/controlPanel/draggable";
import { ModesFullscreenPin } from "./settings/modes/fullscreen";
import { ModesTheaterPin } from "./settings/modes/theater";
import { ModesPictureInPicturePin } from "./settings/modes/pictureInPicture";
import { ModesMiniplayerPin } from "./settings/modes/miniplayer";
import { ModesCastPin } from "./settings/modes/cast";
import { ModesAirPlayPin } from "./settings/modes/airplay";
import { GestureWheelPin } from "./settings/gesture/wheel";
import { GestureTouchPin } from "./settings/gesture/touch";
import { VoiceAiPin } from "./settings/voice/ai";
import { PanelMenuPin } from "./settings/panel/menu";

for (const Plug of [
  // Priority Order
  PersistPlug,
  TemporalPlug,
  MetadataPlug,
  CSSPlug,
  SkeletonPlug,
  ObjectFitPlug,
  PosterPlug,
  OverlayPlug,
  ControlPanelPlug,
  NotifiersPlug,
  PlaylistPlug,
  AutoPlug,
  TimePlug,
  LightPlug,
  VolumePlug,
  BrightnessPlug,
  AdsPlug,
  PlaybackRatePlug,
  CaptionsPlug,
  ModesPlug,
  GesturePlug,
  KeysPlug,
  VoicePlug,
  FastPlayPlug,
  ToastsPlug,
  LockedPlug,
  FramePlug,
  DisabledPlug,
  ErrorsPlug,
  AmbiencePlug,
  SleepTimerPlug,
  PanelPlug,
])
  PlugRegistry.register(Plug);

for (const Pin of [
  // Random Order
  ControlPanelDraggablePin,
  ModesFullscreenPin,
  ModesTheaterPin,
  ModesPictureInPicturePin,
  ModesMiniplayerPin,
  ModesCastPin,
  ModesAirPlayPin,
  GestureWheelPin,
  GestureTouchPin,
  VoiceAiPin,
  PanelMenuPin,
])
  PinRegistry.register(Pin);
