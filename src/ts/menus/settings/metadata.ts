import type { SettingsMenuItem } from "@menus/types";
import { formatMediaTime } from "@utils/time";
import { capitalize } from "@utils/str";
import { isStr, isNum, getUniqueOpts, inPanel, resolveVal } from "@utils/obj";
import type { MetadataPlug } from "@plugs/settings/metadata";
import { getTrackLabel } from "@utils/media";
import { formatSize } from "@utils/file";
import { UITuple } from "@defs/UIOptions";
import { silence } from "sia-reactor/modules";
import { formatActionTooltip } from "@utils/keys";

export const getSettingsMetadataMenu = (plug: MetadataPlug): SettingsMenuItem[] => [
  { id: "loop", label: "Loop", icon: "loop", widget: "toggle", feature: "loop", value: () => plug.media.state.loop, disabled: () => plug.media.status.isLive && !plug.ctlr.settings.time.max, onChange: (val: boolean) => (plug.media.intent.loop = val), mediaPaths: ["state.loop", "status.isLive"], configPaths: ["settings.time.max"] },
  {
    id: "quality",
    label: "Quality",
    icon: "quality",
    widget: "select",
    feature: "levels",
    hidden: { mediaPaths: ["status.levels"], is: () => plug.media.status.levels.length <= 1 },
    tipHTML: (bw = plug.media.status.bandwidth) => `Adjust ${plug.media.type} quality or use auto (adaptive). <br> ${bw ? `<small>Last checked network speed was ~<b>${formatSize(bw, 1).replace(/(?:(B|bytes))$/i, "bps")}</b>.</small>` : ""}`,
    value() {
      const list = plug.media.status.levels,
        opts = resolveVal(this.options, this) as UITuple<number>[];
      return plug.media.state.autoLevel ? opts.at(-1)!.display : !list.length || plug.media.state.currentLevel === -1 ? "" : opts.find((o) => o.value === plug.media.state.currentLevel)?.display || "";
    },
    options() {
      const list = plug.media.status.levels;
      if (!list.length) return [{ value: -1, display: "Auto" }];
      const getOpt = (i: number, t: any = list[i]) => {
        const label = isStr(t) ? capitalize(t) : t?.height ? `${t.height}p${t.frameRate && Math.round(t.frameRate) > 30 ? Math.round(t.frameRate) : ""}` : t?.label || t?.id || "Unknown",
          h = t?.height || parseInt(label.match(/\d{3,}/)?.[0] || "0");
        // prettier-ignore
        return { value: i, display: label, infoText: (t?.bandwidth || t?.bitrate) ? formatSize(t.bandwidth || t.bitrate, 1).replace(/(?:(B|bytes))$/i, "bps") : "", badge: plug.config.levelBadges[`${h}p`] || Object.entries(plug.config.levelBadges).find(([k]) => h >= parseInt(k))?.[1], _h: h };
      };
      const opts = getUniqueOpts(Array.from(list, (_, i) => getOpt(i))),
        { display, infoText, badge } = (plug.media.state.autoLevel && opts.find((o) => o.value === plug.media.state.currentLevel)) || { display: "Unknown", infoText: "", badge: undefined };
      return opts.length && (opts[0] as any)._h < (opts[opts.length - 1] as any)._h && opts.reverse(), opts.push({ value: -1, display: `Auto${display !== "Unknown" ? ` (${display})` : ""}`, infoText, badge }), opts;
    },
    onChange: (val: number) => (val === -1 ? (plug.media.intent.autoLevel = true) : (plug.media.intent.currentLevel = val)),
    mediaPaths: ["status.levels", "state.currentLevel", "state.autoLevel"],
  },
  {
    id: "audioTracks",
    label: "Audio track",
    icon: "audioTrack",
    widget: "select",
    feature: "audioTracks",
    hidden: { mediaPaths: ["status.audioTracks"], is: () => plug.media.status.audioTracks.length <= 1 },
    value() {
      if (plug.media.state.currentAudioTrack === -1 || !plug.media.status.audioTracks.length) return "";
      return (resolveVal(this.options, this) as UITuple<number>[]).find((o) => o.value === plug.media.state.currentAudioTrack)?.display || "";
    }, // this = !()=>{}
    options() {
      const list = plug.media.status.audioTracks;
      return !list.length ? [] : getUniqueOpts(Array.from(list, (t, i) => ({ value: i, display: getTrackLabel(t, i) })));
    },
    onChange: (val: number) => (plug.media.intent.currentAudioTrack = val),
    mediaPaths: ["status.audioTracks", "state.currentAudioTrack"],
  },
  {
    id: "videoTracks",
    label: "Video track",
    icon: "videoTrack",
    widget: "select",
    feature: "videoTracks",
    hidden: { mediaPaths: ["status.videoTracks"], is: () => plug.media.status.videoTracks.length <= 1 },
    value() {
      if (plug.media.state.currentVideoTrack === -1 || !plug.media.status.videoTracks.length) return "";
      return (resolveVal(this.options, this) as UITuple<number>[]).find((o) => o.value === plug.media.state.currentVideoTrack)?.display || "";
    }, // this = !()=>{}
    options() {
      const list = plug.media.status.videoTracks;
      return !list.length ? [] : getUniqueOpts(Array.from(list, (t, i) => ({ value: i, display: getTrackLabel(t, i) })));
    },
    onChange: (val: number) => (plug.media.intent.currentVideoTrack = val),
    mediaPaths: ["status.videoTracks", "state.currentVideoTrack"],
  },
  {
    id: "captions",
    label: "Captions",
    icon: "captions",
    widget: "select",
    feature: "textTracks",
    value() {
      if (plug.media.state.currentTextTrack === -1 || !plug.media.status.textTracks.length || !plug.media.state.textVisible) return "Off";
      return (resolveVal(this.options, this) as UITuple<number>[]).find((o) => o.value === plug.media.state.currentTextTrack)?.display || "Off";
    }, // this = !()=>{}
    options() {
      const list = plug.media.status.textTracks;
      return !list.length ? [] : [{ value: -1, display: "Off" }, ...getUniqueOpts(Array.from(list, (t, i) => ({ value: i, display: getTrackLabel(t, i) })))];
    },
    onChange: (val: number) => ((plug.media.intent.currentTextTrack = val), val !== -1 && (plug.media.intent.textVisible ||= true)),
    mediaPaths: ["status.textTracks", "state.currentTextTrack", "state.textVisible", "features.textTracks"],
  },
  {
    id: "chapters",
    label: "Chapters",
    icon: "chapters",
    widget: "select",
    closeOnSelect: false,
    feature: "currentChapter",
    tipHTML: (len = plug.media.settings.metadata.chapterInfo.length) => (len ? `Navigate through your ${plug.media.type}'s chapters.<br><small>Viewing <b>${plug.media.state.currentChapter + 1}</b> of <b>${plug.media.settings.metadata.chapterInfo.length}</b>.</small>` : ""),
    value() {
      const list = plug.media.settings.metadata.chapterInfo;
      return !list.length || plug.media.state.currentChapter === -1 ? "" : list[plug.media.state.currentChapter]?.title || `Chapter ${plug.media.state.currentChapter + 1}`;
    },
    options() {
      const list = plug.media.settings.metadata.chapterInfo;
      return !list.length ? [] : list.map((c: any, i: number) => ({ value: i, display: c.title || `Chapter ${i + 1}`, infoText: isNum(c.startTime) ? formatMediaTime({ time: c.startTime }) : undefined }));
    },
    onChange: (val: number) => silence(() => (plug.media.intent.currentChapter = val)),
    hidden: {
      is: () => plug.media.settings.metadata.chapterInfo.length <= 1 || inPanel(plug.settings.controlPanel, "chapters"),
      mediaPaths: ["settings.metadata.chapterInfo"],
      configPaths: ["settings.controlPanel.top", "settings.controlPanel.center", "settings.controlPanel.bottom"],
    },
    mediaPaths: ["settings.metadata.chapterInfo", "state.currentChapter"],
    actions: [
      { id: "previousChapter", label: () => `Previous${formatActionTooltip(plug.settings, "timePreviousChapter")}`, icon: "previous", onClick: () => plug.ctlr.perform("timePreviousChapter"), disabled: () => !plug.media.features.previousChapter },
      { id: "nextChapter", label: () => `Next${formatActionTooltip(plug.settings, "timeNextChapter")}`, icon: "next", onClick: () => plug.ctlr.perform("timeNextChapter"), disabled: () => !plug.media.features.nextChapter },
    ],
  },
];

declare module "@defs/registries" {
  interface MenuRegistryMap {
    "settings.metadata": typeof getSettingsMetadataMenu;
  }
}
