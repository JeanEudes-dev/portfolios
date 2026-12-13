import "@/app/globals.css";
import { content, type Lang } from "@/lib/content";
import { fontVariables } from "@/lib/fonts";

/** Root <html> shared by both languages, so each page is served with the right lang attribute. */
export default function Document({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  return (
    <html lang={lang} className={fontVariables}>
      <body>
        <a className="skip" href="#main">
          {content[lang].nav.skip}
        </a>
        {children}
      </body>
    </html>
  );
}
