# Portfolio v4

Personal site of Jean-Eudes Assogba. Next.js static export, React, TypeScript, three.js. English at `/`, French at `/fr/`. Live at https://jeaneudes.ayihalabs.com/

```bash
npm install
npm run dev        # http://localhost:3000/
npm run typecheck
npm run lint
npm run build      # static site in out/
npm run deploy     # builds, then publishes out/ to Cloudflare (live site)
```

## Where things are

- `locales/en.json`, `locales/fr.json`: all visible text. The French file is typed against the English one, so a missing key fails the build. `*asterisks*` mark emphasis.
- `components/Portfolio.tsx`: the page. Server-rendered, no client JavaScript needed to read it.
- `lib/motion.ts`: every scroll animation, in one frame loop.
- `lib/brackets.ts`: the copper curly brackets. Material and studio lights are set here.
- `assets/work/`: captures of the live product pages (1600x1000 WebP), listed in `lib/pictures.ts`.
- `lib/site.ts`: site URL and contact details. `wrangler.jsonc`: Cloudflare hosting and the domain.
- `public/`: `llms.txt`, `sitemap.xml`, `robots.txt` and `og.jpg` (social preview). Update `llms.txt` when the locale files change.

Motion respects the visitor's reduced-motion setting, and the page works without WebGL.
