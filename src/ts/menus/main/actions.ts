import type { SettingsMenuItem } from "@menus/types";
import { Controller } from "@core/controller";
import { syncToastConfig, getToastMenuInputs, getToastMenuResets } from "@menus/settings/toasts";
import { capitalize, camelize, uncam, fpath, fvalue } from "@utils/str";
import type { Action, ActionLogic, ActionLogicOp } from "@defs/actions";
import { ACTION_LOGIC_OPS, NEW_ACTIONS } from "@consts/actions";
import { getPath, mirror, fanout } from "sia-reactor/utils";
import { isFunc, getBoolOrStr, isArr, parseUIOpt } from "@utils/obj";
import { requestAnimationFrame } from "@utils/fn";
import { formatAction } from "@utils/keys";
import { NOOP } from "sia-reactor";

const toId = (label: string) => camelize(label.toLowerCase().replace(/[^a-z0-9\s]/g, "")) || "",
  canDelete = (label: string, ctlr: Controller) => t007.confirm?.(`Delete "${label}" from your actions? This cannot be undone.`, { id: `${ctlr.config.id}-delete-confirm`, rootElement: ctlr.plug("settings.panel")?.menu?.element, confirmText: "Delete" }),
  navNodeId = (actionId: string, stepTag: string, path: string = "*") => (path === "*" ? `actions-${actionId}-logic-nav-${stepTag}` : `actions-${actionId}-logic-nav-${stepTag}-${path.replace(/\./g, "-")}`),
  stepLabel = (step: ActionLogic) => (step.path ? `${(step.fpath ??= fpath(step.path))} (${step.op ?? "set"}${step.op === "toggle" ? "" : fvalue(step.value)})` : "Empty step");

const buildPathNavNode = (actionId: string, stepTag: string, path: string, root: any, ctlr: Controller, onConfirm: (step: ActionLogic) => void, existingStep?: ActionLogic): SettingsMenuItem => {
  const label = path === "*" ? "Choose Key" : uncam(path.split(".").pop()!),
    val = path === "*" ? undefined : getPath(root, mirror(path, root));
  if (ctlr.isLogical(path, true, val, true)) {
    const type = isArr(val) ? "array" : typeof val,
      tempStep: ActionLogic = { path, fpath: fpath(path), op: existingStep?.path === path && existingStep?.op ? existingStep?.op : type === "boolean" ? "toggle" : "set", value: existingStep?.path === path ? existingStep?.value : undefined };
    return {
      id: navNodeId(actionId, stepTag, path),
      label,
      widget: "group",
      value: path === "*" ? "Choose Key" : undefined,
      tipHTML: () => `Path: ${tempStep.fpath}<br>Current value: <code>${fvalue(val)}</code>`,
      actions: [
        {
          id: "confirm",
          label: "Confirm Step",
          icon: "check",
          onClick: () => {
            onConfirm({ ...tempStep });
            const menu = ctlr.plug("settings.panel")?.menu;
            if (!menu) return;
            const target = actionId === "new" ? "actions-add" : `actions-logic-${actionId}`;
            while (menu.navStack.length > 1 && menu.navStack[menu.navStack.length - 1] !== target) menu.goBack();
            menu.syncUI(`actions-logic-${actionId}`);
          },
        },
      ],
      items: [
        { id: `${navNodeId(actionId, stepTag, path)}-op`, label: "Operation", widget: "select", value: () => capitalize(tempStep.op ?? (type === "boolean" ? "toggle" : "set")), options: () => (type === "boolean" ? (["set", "toggle"] as const) : ACTION_LOGIC_OPS).map((o) => ({ value: o, display: capitalize(o) })), onChange: (v: ActionLogicOp) => ((tempStep.op = v), ctlr.plug("settings.panel")?.menu?.syncUI(navNodeId(actionId, stepTag, path))) },
        type === "boolean"
          ? { id: `${navNodeId(actionId, stepTag, path)}-value`, label: "Value", widget: "toggle", hidden: () => tempStep.op === "toggle", value: () => !!tempStep.value, onChange: (v: boolean) => ((tempStep.value = !!v), ctlr.plug("settings.panel")?.menu?.syncUI(navNodeId(actionId, stepTag, path))) }
          : {
              id: `${navNodeId(actionId, stepTag, path)}-value`,
              label: "Value",
              widget: "input",
              hidden: () => tempStep.op === "toggle",
              value: () => (tempStep.value !== undefined ? String(tempStep.value) : ""),
              onChange: (v: any, _raw = String(v.value ?? "").trim()) => ((tempStep.value = _raw === "" ? undefined : type === "number" || !isNaN(+_raw) ? +_raw : type === "array" ? _raw.split(",").map((s) => s.trim()) : getBoolOrStr(_raw)), ctlr.plug("settings.panel")?.menu?.syncUI(navNodeId(actionId, stepTag, path))),
              inputs: [{ name: "value", label: "Value", type: type === "number" ? "number" : "text", placeholder: type === "number" ? "e.g. 80" : type === "array" ? "e.g. a, b, c" : "e.g. hello", value: () => (tempStep.value !== undefined ? String(tempStep.value) : ""), helperText: { info: type === "number" ? "Enter a number" : type === "array" ? "Comma-separated values" : "Text value, leave blank for increment/decrement" } }],
            },
      ],
    };
  }
  const childPaths = ctlr.getLogicPaths(path, true),
    childNodes = childPaths.map((p) => buildPathNavNode(actionId, stepTag, p, root, ctlr, onConfirm, existingStep));
  const directInput: SettingsMenuItem = {
    id: `${navNodeId(actionId, stepTag, path)}-direct`,
    label: "Type key",
    widget: "input",
    inline: true,
    inputs: [{ name: "path", label: "Path", type: "text", helperText: { info: "Type to navigate directly, or pick from the list above" } }],
    onChange: (v: Record<string, string>) => {
      const typed = camelize(v.path ?? "").trim(),
        match = typed ? childPaths.find((p) => p.split(".").pop()?.toLowerCase() === typed.toLowerCase()) : null;
      if (match) return void requestAnimationFrame(() => ctlr.plug("settings.panel")?.menu?.goTo(navNodeId(actionId, stepTag, match)), ctlr.signal);
      const fullPath = path === "*" ? typed : `${path}.${typed}`,
        val = ctlr.isLogical(fullPath, true, undefined, true) ? getPath(root, mirror(fullPath, root)) : undefined,
        id = navNodeId(actionId, stepTag, fullPath),
        menu = ctlr.plug("settings.panel")?.menu;
      if (typed && val !== undefined && menu) !menu.getItem(id) && menu.register(buildPathNavNode(actionId, stepTag, fullPath, root, ctlr, onConfirm, existingStep)), requestAnimationFrame(() => menu.goTo(id), ctlr.signal);
    },
  };
  return { id: navNodeId(actionId, stepTag, path), label, widget: "group", value: path === "*" ? "Pick a path" : undefined, tipHTML: () => (path === "*" ? `Media controls the ${ctlr.media.type} (volume, fullscreen, etc.). Settings controls configuration values.` : `Drilling into ${fpath(path)}, pick a sub-property or type its name above`), items: [...childNodes, directInput] };
};

const makeLogicNavTree = (actionId: string, stepTag: string, ctlr: Controller, onConfirm: (step: ActionLogic) => void, existingStep?: ActionLogic): SettingsMenuItem => buildPathNavNode(actionId, stepTag, "*", ctlr.logicRoot, ctlr, onConfirm, existingStep);

const makeLogicStepView = (step: ActionLogic, idx: number, actionId: string, ctlr: Controller, logicItems: SettingsMenuItem[]): SettingsMenuItem => {
  const onConfirm = (newStep: ActionLogic, _act = ctlr.actions.entries[actionId] as Action) => {
      _act.logic![idx] = newStep;
      logicItems[idx] = makeLogicStepView(_act.logic![idx], idx, actionId, ctlr, logicItems);
      ctlr.plug("settings.panel")?.menu?.syncUI(`actions-logic-${actionId}`);
    },
    navTree = makeLogicNavTree(actionId, String(idx), ctlr, onConfirm, step);
  return { id: `actions-${actionId}-logic-${idx}`, label: `Step ${idx + 1}`, widget: "group", value: () => stepLabel(step), items: [navTree] };
};

const makeLogicGroup = (action: Action, ctlr: Controller, logicItems: SettingsMenuItem[]): SettingsMenuItem => {
  const hasLogicSupport = action.logic !== undefined || action.userCreated,
    liveLogic = () => ((ctlr.actions.entries[action.id] || {}) as Action).logic ?? [];
  return {
    id: `actions-logic-${action.id}`,
    label: "Logic steps",
    widget: "dragSelect",
    value() {
      if (!hasLogicSupport) return "Internal";
      const len = liveLogic().length;
      return len ? `${len} step${len !== 1 ? "s" : ""}` : "None"; // bashed len → strict alternative
    },
    disabled: !hasLogicSupport,
    options: () => liveLogic().map((step, i) => ({ value: i, display: stepLabel(step), title: step.value !== undefined ? `Value: ${step.value}` : undefined })),
    onReorder: (from: number, to: number) => {
      const steps = liveLogic();
      steps.splice(to, 0, ...steps.splice(from, 1)), logicItems.splice(0, logicItems.length, ...steps.map((s, i) => makeLogicStepView(s, i, action.id, ctlr, logicItems)));
      ctlr.plug("settings.panel")?.menu?.syncUI(`actions-logic-${action.id}`);
    },
    onEdit: (i: number, _step = liveLogic()[i], _menu = ctlr.plug("settings.panel")?.menu, _id = navNodeId(action.id, String(i), _step.path)) => (_menu && !_menu.getItem(_id) && _menu.register(buildPathNavNode(action.id, String(i), _step.path, ctlr.logicRoot, ctlr, (s) => (((ctlr.actions.entries[action.id] as Action).logic![i] = s), (logicItems[i] = makeLogicStepView(s, i, action.id, ctlr, logicItems)), _menu.syncUI(`actions-logic-${action.id}`)), _step)), _menu?.goTo(_id)),
    onDelete: async (i: number) => {
      if (!(await canDelete(stepLabel(liveLogic()[i]), ctlr))) return;
      const steps = liveLogic();
      steps.splice(i, 1), logicItems.splice(0, logicItems.length, ...steps.map((s, j) => makeLogicStepView(s, j, action.id, ctlr, logicItems))), ctlr.plug("settings.panel")?.menu?.syncUI(`actions-logic-${action.id}`);
    },
    actions: hasLogicSupport
      ? [
          {
            id: "add",
            label: "Add step",
            icon: "add",
            onClick: () => {
              const tag = `new-${ctlr.config.id}-${Math.random().toString(36).slice(2, 9)}`,
                navTree = makeLogicNavTree(action.id, tag, ctlr, (newStep, _act = ctlr.actions.entries[action.id] as Action) => ((_act.logic ||= []).push(newStep), logicItems.splice(0, logicItems.length, ..._act.logic.map((s, j) => makeLogicStepView(s, j, action.id, ctlr, logicItems))), ctlr.plug("settings.panel")?.menu?.syncUI(`actions-logic-${action.id}`))),
                placeholder: SettingsMenuItem = { id: `actions-${action.id}-logic-${tag}`, label: "New step", widget: "group", value: "New", items: [navTree] };
              logicItems.push(placeholder), ctlr.plug("settings.panel")?.menu?.goTo(navNodeId(action.id, tag));
            },
          },
        ]
      : undefined,
    items: logicItems,
    tipHTML: hasLogicSupport ? "Logic runs top-to-bottom when triggered. Use + to add a step, drag to reorder." : "This action runs native code. Logic steps are not supported.",
  };
};

const makeActionContent = (action: Action, ctlr: Controller, logicItems: SettingsMenuItem[]): SettingsMenuItem[] => {
  const live = () => (ctlr.actions.entries[action.id] || {}) as Action,
    toFormText = (value: string | string[] | undefined) => (isArr(value) ? value.join(", ") : value ?? "");
  return [
    { id: `actions-disabled-${action.id}`, label: "Disable", widget: "toggle", value: () => !!live().disabled, onChange: (val: boolean) => (live().disabled = val || undefined), configPaths: [`actions.entries.${action.id}.disabled` as any], hidden: { configPaths: ["devMode"], is: () => !ctlr.config.devMode } },
    { id: `actions-label-${action.id}`, label: "Action label", widget: "input", disabled: !!action.system, inputs: [{ name: "name", label: "Name", type: "text", minLength: 3, maxLength: 50, value: () => live().label ?? "", placeholder: uncam(action.id), helperText: { info: "Change the display name of this action" } }], resets: () => ({ name: ctlr.build.actions.entries[action.id]?.label ?? uncam(action.id) }), value: () => live().label ?? uncam(action.id), onChange: (val: Record<string, string>) => (live().label = val.name.trim() || undefined), configPaths: [`actions.entries.${action.id}.label` as any] },
    {
      id: `actions-key-${action.id}`,
      label: "Keyboard shortcut",
      widget: "input",
      inputs: [
        { name: "keys", label: "Key(s)", type: "text", placeholder: "f, Shift+f", inline: true, value: (_s = action.system ? action.id : ctlr.settings.keys.shortcuts[action.id]) => (isArr(_s) ? _s.join(", ") : _s ?? ""), helperText: { info: "Comma-separated key combos for actions (e.g. f, Shift+f)." } },
        { name: "phase", label: "Phase", type: "select", inline: true, options: ctlr.settings.keys.defaultPhase.options.map((o, _, __, _opt = parseUIOpt(o)) => ({ option: _opt.display, value: String(_opt.value) })), value: () => live().keyboard?.phase ?? "", helperText: { info: "Trigger on keydown or keyup?" } },
      ],
      resets: () => ({ keys: toFormText(ctlr.build.settings.keys.shortcuts[action.id]), phase: ctlr.build.actions.entries[action.id]?.keyboard?.phase ?? "" }),
      value: () => formatAction(action.system ? action.id : ctlr.settings.keys.shortcuts[action.id]) || "None",
      onChange: (val: Record<string, string>) => {
        const keys = val.keys
          .split(",")
          .map((k) => k.trim())
          .filter(Boolean);
        ctlr.settings.keys.shortcuts[action.id] = keys.length > 1 ? keys : keys[0] ?? "";
        fanout((live().keyboard ??= {}), { phase: val.phase as any });
      },
      disabled: !!action.system,
      configPaths: [`settings.keys.shortcuts.${action.id}` as any],
    },
    {
      id: `actions-voice-${action.id}`,
      label: "Voice commands",
      widget: "input",
      inputs: [
        { name: "phrases", label: "Phrase(s)", type: "text", placeholder: "play, start playing", value: (_t = ctlr.settings.voice.commands[action.id] ?? "") => (isArr(_t) ? _t.join(", ") : String(_t)), helperText: { info: "Comma-separated phrases for voice control (e.g. play, start playing)." } },
        { name: "stage", label: "Stage", type: "select", inline: true, options: ctlr.settings.voice.process.stage.options.map((o, _, __, _opt = parseUIOpt(o)) => ({ option: _opt.display, value: String(_opt.value) })), value: () => live().voice?.stage ?? "", helperText: { info: "When allowed to trigger the action" } },
        { name: "match", label: "Match", type: "select", inline: true, options: ctlr.settings.voice.process.defaultMatch.options.map((o, _, __, _opt = parseUIOpt(o)) => ({ option: _opt.display, value: String(_opt.value) })), value: () => live().voice?.match ?? "", helperText: { info: "Match all said or a part?" } },
      ],
      resets: () => ({ phrases: toFormText(ctlr.build.settings.voice.commands[action.id]), stage: ctlr.build.actions.entries[action.id]?.voice?.stage ?? "", match: ctlr.build.actions.entries[action.id]?.voice?.match ?? "" }),
      value: () => formatAction("", ctlr.settings.voice.commands[action.id]) || "None",
      onChange: (val: Record<string, string>, _live = live()) => {
        const triggers = val.phrases
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);
        ctlr.settings.voice.commands[action.id] = triggers.length > 1 ? triggers : triggers[0] ?? "";
        fanout((_live.voice ??= {}), { stage: val.stage as any, match: val.match as any });
      },
      configPaths: [`actions.entries.${action.id}.voice` as any, `settings.voice.commands.${action.id}` as any],
    },
    makeLogicGroup(action, ctlr, logicItems),
    {
      id: `actions-advanced-${action.id}`,
      label: "Feedback rules",
      widget: "group",
      value: (_live = live()) => (_live.notify || _live.toast?.render || _live.gates?.length || _live.zen ? "On" : "Off"),
      configPaths: [`actions.entries.${action.id}.notify` as any, `actions.entries.${action.id}.toast` as any, `actions.entries.${action.id}.gates` as any, `actions.entries.${action.id}.zen` as any],
      items: [
        {
          id: `actions-notify-${action.id}`,
          label: "Pop-up",
          widget: "select",
          options: () => [
            { value: "", display: "None" },
            ...Array.from(new Set(ctlr.plug("settings.notifiers")?.state.events ?? []))
              .sort()
              .map((n) => ({ value: n, display: uncam(n) })),
          ],
          value: () => (live().notify ? uncam(live().notify!) : "None"),
          onChange: (val: string) => (live().notify = val || undefined),
          configPaths: [`actions.entries.${action.id}.notify` as any],
        },
        { id: `actions-toast-${action.id}`, label: "Notification", widget: "input", value: (_r = live().toast?.render) => (_r ? (isFunc(_r) ? "Dynamic text" : capitalize(_r)) : "None"), inputs: [{ name: "message", label: "Message", type: "text", value: (_live = live()) => (isFunc(_live.toast?.render) ? (_live.toast!.render as Function)?.() : _live.toast?.render) ?? "", placeholder: "Action performed!", helperText: { info: "The message to display in the notification" } }, ...getToastMenuInputs(live().toast || {})], resets: (_toast = ctlr.build.actions.entries[action.id]?.toast || {}) => ({ message: (isFunc(_toast.render) ? _toast.render() : _toast.render) ?? "", ...getToastMenuResets(_toast) }), onChange: (val: any) => (live().toast = !val.message ? undefined : syncToastConfig(val, { render: val.message })) },
        {
          id: `actions-gates-${action.id}`,
          label: "Gates (with features)",
          widget: "select",
          multiple: true,
          options: () =>
            Object.keys(ctlr.media.features)
              .sort()
              .map((f) => ({ value: f, display: uncam(f) })),
          value: (_v = live().gates?.map(uncam) || []) => (_v.length ? _v : ["Off"]),
          onChange: (val: string, _live = live()) => {
            const c = isArr(_live.gates) ? _live.gates! : (_live.gates = []),
              idx = c.indexOf(val as any);
            idx > -1 ? c.splice(idx, 1) : c.push(val as any);
            if (!c.length) _live.gates = undefined;
          },
          configPaths: [`actions.entries.${action.id}.gates` as any],
          hidden: { configPaths: ["devMode"], is: () => !ctlr.config.devMode },
        },
        { id: `actions-zen-${action.id}`, label: `Zen (in ${ctlr.zenlist.map(uncam).join(" or ").toLowerCase()} too)`, widget: "toggle", value: () => !!live().zen, onChange: (val: boolean) => (live().zen = val), hidden: { configPaths: ["devMode"], is: () => !ctlr.config.devMode }, configPaths: [`actions.entries.${action.id}.zen` as any] },
      ],
    },
  ];
};

const makeActionDetail = (action: Action, ctlr: Controller, onDeleteAction: () => void): SettingsMenuItem => {
  const live = () => (ctlr.actions.entries[action.id] || {}) as Action,
    logicItems: SettingsMenuItem[] = [];
  logicItems.push(...(action.logic ?? []).map((step, i) => makeLogicStepView(step, i, action.id, ctlr, logicItems)));
  return {
    id: `actions-detail-${action.id}`,
    label: action.label ?? uncam(action.id),
    badge: (_badges: string[] = []) => {
      NEW_ACTIONS.includes(action.id) && _badges.push("new");
      action.system ? _badges.push("sys") : action.userCreated && _badges.push("own"), live().disabled && _badges.push("off");
      return _badges.length ? { label: _badges.join(" • ") } : undefined;
    },
    widget: "group",
    value: () => formatAction(action.system ? action.id : ctlr.settings.keys.shortcuts[action.id], ctlr.settings.voice.commands[action.id]) || "None",
    configPaths: ["devMode", `actions.entries.${action.id}` as any, `settings.keys.shortcuts.${action.id}` as any],
    onWire: (syncUI, signal) => ctlr.config.on(`actions.entries.${action.id}.disabled` as any, () => (syncUI(), ctlr.plug("settings.panel")?.menu?.syncUI(`actions-detail-${action.id}`)), { signal }),
    actions: [
      { id: "run", label: "Run", icon: "play", onClick: () => ctlr.perform(action.id), disabled: () => !!live().disabled },
      ...(action.userCreated
        ? [
            {
              id: "delete",
              label: "Delete",
              icon: "bin" as const,
              onClick: async () => {
                if (await canDelete(live().label ?? uncam(action.id), ctlr)) delete ctlr.actions.entries[action.id], onDeleteAction(), ctlr.plug("settings.panel")?.menu?.goBack(true);
              },
            },
          ]
        : []),
    ],
    items: makeActionContent(action, ctlr, logicItems),
  };
};

const makeActionForm = (ctlr: Controller, onAdd: () => void): SettingsMenuItem => {
  return {
    id: "actions-add",
    label: "Create action",
    widget: "input",
    hidden: true,
    inputs: [
      { name: "label", label: "Action label", type: "text", placeholder: "My Custom Action", required: true, minLength: 3, maxLength: 50, helperText: { info: "Give it a name. The ID is auto-generated from it." } },
      { name: "keys", label: "Keyboard shortcut", type: "text", placeholder: "f, Shift+f", helperText: { info: "Optional, you can add or change this later" } },
      { name: "voice", label: "Voice commands", type: "text", placeholder: "play, start playing", helperText: { info: "Optional, you can add or change this later. After creating, go add logic steps." } },
    ],
    onChange: (vals: Record<string, string>) => {
      const label = vals.label.trim(),
        id = toId(label);
      if (!id || ctlr.actions.entries[id]) return;
      const triggers = vals.voice
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        keys = vals.keys
          .split(",")
          .map((k) => k.trim())
          .filter(Boolean);
      ctlr.learn(id, { label, fn: NOOP, logic: [], userCreated: true });
      if (triggers.length) (ctlr.settings.voice.commands as any)[id] = triggers.length > 1 ? triggers : triggers[0];
      if (keys.length) (ctlr.settings.keys.shortcuts as any)[id] = keys.length > 1 ? keys : keys[0];
      onAdd(), ctlr.plug("settings.panel")?.menu?.goBack(), requestAnimationFrame(() => ctlr.plug("settings.panel")?.menu?.goTo(`actions-detail-${id}`), ctlr.signal);
    },
  };
};

export const getActionsMenu = (ctlr: Controller): SettingsMenuItem => {
  const actionItems: SettingsMenuItem[] = [],
    rebuildActionItems = () => actionItems.splice(0, actionItems.length, addForm, ...ctlr.logicActions.map((a) => makeActionDetail(a, ctlr, rebuildActionItems))),
    addForm = makeActionForm(ctlr, rebuildActionItems);
  let lastSig = "";
  const getSig = () => ctlr.logicActions.map((a) => a.id + (a.label ?? "")).join(", ");
  rebuildActionItems(), (lastSig = getSig());
  return {
    id: "advanced",
    label: "Advanced",
    icon: "settings",
    widget: "group",
    items: [
      {
        id: "actions",
        label: "Actions",
        badge: (_visible = ctlr.logicActions, _badges: string[] = []) => {
          const off = _visible.filter((a) => a.disabled).length,
            user = _visible.filter((a) => a.userCreated).length,
            prv = _visible.filter((a) => a.system).length;
          off && _badges.push(`-${off}`), user && _badges.push(`${user} own`), prv && _badges.push(`${prv} sys`);
          return { label: "beta", value: _badges.length ? _badges.join(" • ") : undefined };
        },
        widget: "group",
        value: () => String(ctlr.logicActions.length),
        tipHTML: "Actions are player-wide commands. Use + to create; pair with keyboard and voice triggers.",
        onWire: (syncUI, signal) => {
          const watcher = () => {
            const sig = getSig();
            if (sig !== lastSig) (lastSig = sig), rebuildActionItems();
            syncUI(), ctlr.plug("settings.panel")?.menu?.syncUI("actions");
          };
          ctlr.config.on("actions" as any, watcher, { init: true, dedupe: true, signal }), ctlr.config.on("devMode" as any, watcher, { dedupe: true, signal });
        },
        actions: [{ id: "add", label: "Add", icon: "add", onClick: () => ctlr.plug("settings.panel")?.menu?.goTo("actions-add") }],
        items: actionItems,
      },
    ],
  };
};

declare module "@defs/registries" {
  interface MenuRegistryMap {
    actions: typeof getActionsMenu;
  }
}
