import { content, type Lang } from "@/lib/content";
import { CONTACT, FR_URL, SITE_URL } from "@/lib/site";

export default function JsonLd({ lang }: { lang: Lang }) {
  const { meta } = content[lang];
  const data = {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    url: lang === "fr" ? FR_URL : SITE_URL,
    name: meta.title,
    inLanguage: lang,
    dateModified: "2026-12-17T16:55:00+02:00",
    mainEntity: {
      "@type": "Person",
      name: "Jean-Eudes Assogba",
      url: SITE_URL,
      description: meta.description,
      jobTitle: ["Founder, AYIHALABS", "Software Expert, Cyprus International University", "Co-founder and Founding Backend Engineer, BrollyHub"],
      email: `mailto:${CONTACT.email}`,
      sameAs: [CONTACT.linkedin.href, "https://github.com/JeanEudes-dev"],
      worksFor: [
        { "@type": "Organization", name: "AYIHALABS", url: "https://ayihalabs.com" },
        { "@type": "Organization", name: "BrollyHub", url: "https://brollyhub.com" },
        { "@type": "CollegeOrUniversity", name: "Cyprus International University" },
      ],
      alumniOf: { "@type": "CollegeOrUniversity", name: "Rauf Denktaş University" },
      knowsAbout: [
        "Backend engineering", "Scalability", "AI integration", "Python", "Django", "PHP", "Laravel", "Node",
        "TypeScript", "React", "Rust", "Google Cloud", "AWS", "Cloudflare", "Stripe", "Mobile money payments",
      ],
    },
  };

  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}
