import type { StaticImageData } from "next/image";
import academia from "@/assets/work/academia.webp";
import ahidaho from "@/assets/work/ahidaho.webp";
import aveem from "@/assets/work/aveem.webp";
import ayihalabs from "@/assets/work/ayihalabs.webp";
import ayihalabsEn from "@/assets/work/ayihalabs-en.webp";
import brollyhub from "@/assets/work/brollyhub.webp";
import ciel from "@/assets/work/ciel.webp";
import renosmarter from "@/assets/work/renosmarter.webp";

/** Captures of the live public pages, keyed by the `image` field in the locale files. */
export const pictures: Record<string, StaticImageData | undefined> = {
  academia, ahidaho, aveem, ayihalabs, "ayihalabs-en": ayihalabsEn, brollyhub, ciel, renosmarter,
};
