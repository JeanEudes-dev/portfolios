import Image from "next/image";
import Link from "next/link";
import JsonLd from "./JsonLd";
import Motion from "./Motion";
import { Emphasis, Words } from "./RichText";
import { content, type Content, type Lang } from "@/lib/content";
import { pictures } from "@/lib/pictures";
import { CONTACT } from "@/lib/site";

const two = (n: number) => String(n).padStart(2, "0");

function Tag({ n, children }: { n: number; children: string }) {
  return (
    <p className="tag mono">
      <b>({two(n)})</b>
      <span>{children}</span>
    </p>
  );
}

function Head({ n, label, heading }: { n: number; label: string; heading: string }) {
  return (
    <div className="head">
      <Tag n={n}>{label}</Tag>
      <h2 className="serif">{heading}</h2>
    </div>
  );
}

function WorkRow({ work, index }: { work: Content["work"]; index: number }) {
  const item = work.items[index], picture = pictures[item.image];
  const body = (
    <>
      <span className="ix mono">{two(index + 1)}</span>
      <h3 className="nm anton">{item.name}</h3>
      <span className="kd mono">{item.kind}</span>
      <span className="ar" aria-hidden="true">↗</span>
      <div className="more">
        <div className="txt">
          <p><Emphasis text={item.text} /></p>
          <span className="url mono">{item.note}</span>
        </div>
        {picture && (
          <div className="pic">
            <Image src={picture} alt={`${work.picture} ${item.name}`} sizes="(max-width: 900px) 100vw, 46vw" />
          </div>
        )}
      </div>
    </>
  );
  return (
    <li>
      <a className="row" href={item.url} target="_blank" rel="noopener">{body}</a>
    </li>
  );
}

export default function Portfolio({ lang }: { lang: Lang }) {
  const { nav, hero, now, work, path, stack, research, contact } = content[lang];

  return (
    <>
      <JsonLd lang={lang} />
      <Motion />

      <header className="chrome mono">
        <a className="brand" href="#top" aria-label="Jean-Eudes Assogba"><span>Jean-Eudes Assogba</span><b aria-hidden="true">{"{ }"}</b></a>
        <nav aria-label={nav.label}>
          <a href="#work">{nav.work}</a>
          <a className="h" href="#path">{nav.path}</a>
          <a href="#contact">{nav.contact}</a>
          <span className="lang" role="group" aria-label={nav.language}>
            {lang === "en" ? <b aria-current="true">EN</b> : <Link href="/" prefetch={false} hrefLang="en" lang="en" aria-label="English">EN</Link>}
            <span aria-hidden="true">/</span>
            {lang === "fr" ? <b aria-current="true">FR</b> : <Link href="/fr/" prefetch={false} hrefLang="fr" lang="fr" aria-label="Français">FR</Link>}
          </span>
        </nav>
      </header>

      <main id="main">
        <section className="pin hero-pin" id="top">
          <div className="stick hero">
            <h1 className="name anton" aria-label="Jean-Eudes Assogba">
              <span className="n1" aria-hidden="true"><i>Jean-Eudes</i></span>
              <span className="n2" aria-hidden="true"><i>Assogba</i></span>
            </h1>
            <div className="poster" aria-hidden="true" />
            <p className="cap who"><b>{hero.role}</b><br />{hero.title}</p>
            <p className="cap since serif">{hero.since}</p>
            <p className="cap mr mono" aria-hidden="true">{hero.scroll}</p>
          </div>
        </section>

        <section className="pin say-pin" aria-label={now.label}>
          <div className="stick">
            <div className="say-wrap">
              <Tag n={1}>{now.label}</Tag>
              <p className="say"><Words text={now.statement} /></p>
            </div>
          </div>
        </section>

        <section className="work" id="work">
          <Head n={2} label={work.label} heading={work.heading} />
          <ol className="rows">
            {work.items.map((item, i) => <WorkRow key={item.name} work={work} index={i} />)}
          </ol>
        </section>

        <section className="pin path-pin" id="path">
          <div className="stick path">
            <Head n={3} label={path.label} heading={path.heading} />
            <ol className="track">
              {path.items.map((stop) => (
                <li className="pan" key={stop.mark}>
                  <div className="yr anton" aria-hidden="true">{stop.mark}</div>
                  <div className="ents">
                    {stop.entries.map((entry) => (
                      <div className="ent" key={entry.title}>
                        <span className="wh mono">{entry.when}</span>
                        <h3>{entry.title}</h3>
                        <p>{entry.text}</p>
                      </div>
                    ))}
                  </div>
                </li>
              ))}
            </ol>
            <div className="prog" aria-hidden="true"><i /></div>
          </div>
        </section>

        <section className="stack" id="stack">
          <Head n={4} label={stack.label} heading={stack.heading} />
          {stack.groups.map((group) => (
            <div className="grp" key={group.label}>
              <h3 className="lab mono">{group.label}</h3>
              <ul className="set anton">
                {group.items.map((item) => <li key={item}>{item}</li>)}
              </ul>
            </div>
          ))}
        </section>

        <section className="research" id="research">
          <Head n={5} label={research.label} heading={research.heading} />
          <ol className="pubs">
            {research.items.map((paper, i) => (
              <li key={paper.doi}>
                <a className="pub" href={`https://doi.org/${paper.doi}`} target="_blank" rel="noopener">
                  <div className="pside">
                    <span className="pn anton" aria-hidden="true">{two(i + 1)}</span>
                    <span className="pw mono">{paper.when}</span>
                  </div>
                  <div className="pb">
                    <p className="pj mono">{paper.journal} <span>{paper.volume}</span></p>
                    <h3 className="pt serif">{paper.title}</h3>
                    <div className="pf">
                      <p className="pa">
                        {paper.authors.map((name, k) => (
                          <span key={name}>{k > 0 && <i aria-hidden="true"> · </i>}<span className="an">{name === research.me ? <b>{name}</b> : name}</span></span>
                        ))}
                      </p>
                      <span className="pr mono">{research.read} <em aria-hidden="true">↗</em><small>DOI {paper.doi}</small></span>
                    </div>
                  </div>
                </a>
              </li>
            ))}
          </ol>
        </section>

        <section className="contact" id="contact">
          <Head n={6} label={contact.label} heading="Jean-Eudes Assogba" />
          <div className="links">
            <a className="lk" href={CONTACT.linkedin.href} target="_blank" rel="noopener">
              <span className="k mono">LinkedIn</span>
              <span className="v">{CONTACT.linkedin.text}</span>
            </a>
            <a className="lk" href={`mailto:${CONTACT.email}`}>
              <span className="k mono">{contact.email}</span>
              <span className="v">{CONTACT.email}</span>
            </a>
            <a className="lk" href={CONTACT.whatsapp.href} target="_blank" rel="noopener">
              <span className="k mono">WhatsApp</span>
              <span className="v">{CONTACT.whatsapp.text}</span>
            </a>
            <a className="lk" href={contact.cv.href} target="_blank" rel="noopener">
              <span className="k mono">{contact.cv.label}</span>
              <span className="v">{contact.cv.text}</span>
            </a>
          </div>
          <div className="pslot" aria-hidden="true" />
          <footer className="foot mono">
            <span>© 2026 Jean-Eudes Assogba</span>
          </footer>
        </section>
      </main>
    </>
  );
}
