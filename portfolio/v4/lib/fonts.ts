import { Anton, Geist, Geist_Mono, Instrument_Serif } from "next/font/google";

const anton = Anton({ weight: "400", subsets: ["latin", "latin-ext"], variable: "--font-anton" });
const geist = Geist({ subsets: ["latin", "latin-ext"], variable: "--font-geist" });
const geistMono = Geist_Mono({ subsets: ["latin", "latin-ext"], variable: "--font-geist-mono" });
const serif = Instrument_Serif({ weight: "400", style: "italic", subsets: ["latin", "latin-ext"], variable: "--font-serif" });

export const fontVariables = [anton, geist, geistMono, serif].map((f) => f.variable).join(" ");
