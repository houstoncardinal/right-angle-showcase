import { Link } from "@tanstack/react-router";
import { ArrowRight, FileText, Mail, Phone } from "lucide-react";

import { privacyPolicy, termsConditions, type LegalBlock } from "@/data/content";
import { CONTACT_EMAIL, OFFICE_PHONE, OFFICE_TEL } from "@/data/site";
import { LandingHero, PartnerBand } from "./Landing";

const slug = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

export function LegalPage({ type }: { type: "privacy" | "terms" }) {
  const doc = type === "privacy" ? privacyPolicy : termsConditions;
  const other =
    type === "privacy"
      ? { to: "/terms-conditions" as const, label: "Terms & Conditions" }
      : { to: "/privacy-policy" as const, label: "Privacy Policy" };

  return (
    <>
      <LandingHero
        crumbs={[{ label: doc.title }]}
        kicker={[doc.eyebrow, `Effective ${doc.effectiveDate}`]}
        title={doc.title}
        text="How Right Angle Solutions handles your information and the terms that govern use of this website."
        image="/images/ras/legal-hero.jpg"
        imageAlt=""
      />

      <section className="bg-background">
        <div className="site-container grid gap-10 py-16 lg:grid-cols-[18rem_minmax(0,1fr)] lg:gap-16 lg:py-20">
          <aside className="h-fit lg:sticky lg:top-40">
            <nav
              aria-label="On this page"
              className="rounded-sm border border-border border-t-4 border-t-brand bg-card p-6"
            >
              <p className="flex items-center gap-2 font-display text-sm font-semibold uppercase tracking-[0.16em] text-brand-ink">
                <FileText className="size-4 text-brand" aria-hidden="true" /> On this page
              </p>
              <ol className="mt-4 space-y-1 border-l border-border">
                {doc.sections.map((section) => (
                  <li key={section.title}>
                    <a
                      href={`#${slug(section.title)}`}
                      className="-ml-px block border-l-2 border-transparent py-1.5 pl-4 text-sm text-muted-foreground transition-colors hover:border-brand hover:text-brand"
                    >
                      {section.title}
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
            <div className="mt-4 rounded-sm border border-border bg-card p-6 text-sm">
              <p className="font-display font-semibold uppercase tracking-[0.12em] text-brand-ink">
                Questions?
              </p>
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="mt-3 flex items-center gap-2 break-all text-muted-foreground hover:text-brand"
              >
                <Mail className="size-4 shrink-0 text-brand" aria-hidden="true" /> {CONTACT_EMAIL}
              </a>
              <a
                href={OFFICE_TEL}
                className="mt-2 flex items-center gap-2 text-muted-foreground hover:text-brand"
              >
                <Phone className="size-4 shrink-0 text-brand" aria-hidden="true" /> {OFFICE_PHONE}
              </a>
            </div>
          </aside>

          <article className="min-w-0 rounded-sm border border-border bg-card p-7 sm:p-12">
            {doc.sections.map((section, index) => (
              <section
                key={section.title}
                id={slug(section.title)}
                className={
                  index ? "mt-12 scroll-mt-40 border-t border-border pt-12" : "scroll-mt-40"
                }
              >
                <h2 className="display-title text-3xl text-brand-ink sm:text-[2.2rem]">
                  {section.title}
                </h2>
                <div className="mt-5 space-y-4 text-[1.05rem] leading-relaxed text-foreground/80">
                  {section.blocks.map((block, blockIndex) => (
                    <Block key={blockIndex} block={block} />
                  ))}
                </div>
              </section>
            ))}
            <div className="mt-14 flex flex-col gap-4 border-t border-border pt-8 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-muted-foreground">Effective Date: {doc.effectiveDate}</p>
              <Link
                to={other.to}
                className="group inline-flex items-center gap-2 font-display text-sm font-semibold uppercase tracking-[0.14em] text-brand"
              >
                Read our {other.label}
                <ArrowRight
                  className="size-4 transition-transform group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </Link>
            </div>
          </article>
        </div>
      </section>
      <PartnerBand />
    </>
  );
}

function Block({ block }: { block: LegalBlock }) {
  if (block.type === "h") {
    return (
      <h3 className="pt-2 font-display text-xl font-semibold uppercase tracking-[0.04em] text-brand-ink">
        {block.text}
      </h3>
    );
  }
  if (block.type === "ul") {
    return (
      <ul className="space-y-2 pl-1">
        {block.items.map((item) => (
          <li key={item} className="flex gap-3">
            <span className="mt-2.5 size-1.5 shrink-0 rounded-full bg-brand" aria-hidden="true" />
            {item}
          </li>
        ))}
      </ul>
    );
  }
  if (block.href) {
    const external = block.href.startsWith("http");
    return (
      <p>
        <a
          href={block.href}
          {...(external ? { target: "_blank", rel: "noreferrer" } : {})}
          className="text-brand underline-offset-4 hover:underline"
        >
          {block.text}
        </a>
      </p>
    );
  }
  return <p>{block.text}</p>;
}
