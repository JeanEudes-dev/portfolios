import en from "@/locales/en.json";
import frJson from "@/locales/fr.json";

export type Lang = "en" | "fr";
export type Content = typeof en;

// Typed against English: a key missing from fr.json fails the build.
const fr: Content = frJson;

export const content: Record<Lang, Content> = { en, fr };
