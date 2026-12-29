import * as Common from "chrome-devtools-frontend/front_end/core/common/common.ts";
import * as i18n from "chrome-devtools-frontend/front_end/core/i18n/i18n.ts";

export const L = {
  app: { main: "Main", networkTitle: "Scripts", showNode: "Show Scripts" },
  settings: { settings: "Settings" },
  engine262: {
    panelTitle: "engine262",
    showPanel: "Show engine262",
    title: ": A JavaScript engine written in JavaScript for development and exploration",
    featureSwitch: "Feature: {name}",
    includeTest262Env: "Include test262 harness",
    evaluateAs: "Evaluate as ",
    console: "Console",
    script: "Script",
    module: "Module",
    reload: "Reload the engine262 worker",
    share: "Share as URL",
    copyToShare: "Copy the following URL to share",
    selectFile: "Select File",
    specTitle: "Specification",
    specFilter: "Filter sections and examples",
    specPlay: "Run",
    specPlayHint: "Run in a fresh realm and show output in the console",
    specThrows: "Expected error {error}",
    specCopy: "Copy code",
    specLink: "Open in the specification",
    specShowAll: "Show all {n} lines",
    specCollapse: "Collapse",
  },
};

const LA = {
  app: i18n.i18n.registerUIStrings("entrypoints/js_app/js_app.ts", L.app),
  settings: i18n.i18n.registerUIStrings("panels/settings/SettingsScreen.ts", L.settings),
  engine262: i18n.i18n.registerUIStrings("engine262", L.engine262),
};

export const S: Record<
  "app" | "settings" | "engine262",
  (id: string, values?: Record<string, string | number | boolean>) => Common.UIString.LocalizedString
> = {
  app: i18n.i18n.getLocalizedString.bind(undefined, LA.app),
  settings: i18n.i18n.getLocalizedString.bind(undefined, LA.settings),
  engine262: i18n.i18n.getLocalizedString.bind(undefined, LA.engine262),
};

export const SL: Record<
  "app" | "settings" | "engine262",
  (id: string, values?: Record<string, string | number | boolean>) => () => Common.UIString.LocalizedString
> = {
  app: i18n.i18n.getLazilyComputedLocalizedString.bind(undefined, LA.app),
  settings: i18n.i18n.getLazilyComputedLocalizedString.bind(undefined, LA.settings),
  engine262: i18n.i18n.getLazilyComputedLocalizedString.bind(undefined, LA.engine262),
};
