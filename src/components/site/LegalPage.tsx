import { Link } from "@tanstack/react-router";
import { Accessibility, FileText } from "lucide-react";
import { ArrowRight, Mail, Phone } from "@/components/site/icons";

import {
  accessibilityStatement,
  privacyPolicy,
  termsConditions,
  type LegalBlock,
} from "@/data/content";
import { CONTACT_EMAIL, INFO_EMAIL, OFFICE_PHONE, OFFICE_TEL } from "@/data/site";
import { openAccessibilityPanel } from "./AccessibilityButton";
import { LandingHero, PartnerBand } from "./Landing";
import { Email } from "./Shared";

const slug = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

export function LegalPage({ type }: { type: "privacy" | "terms" | "accessibility" }) {
  const doc =
    type === "privacy"
      ? privacyPolicy
      : type === "terms"
        ? termsConditions
        : accessibilityStatement;
  const other =
    type === "terms"
      ? { to: "/privacy-policy" as const, label: "Privacy Policy" }
      : { to: "/terms-conditions" as const, label: "Terms & Conditions" };

  return (
    <>
      <LandingHero
        crumbs={[{ label: doc.title }]}
        kicker={[doc.eyebrow, `Effective ${doc.effectiveDate}`]}
        title={doc.title}
        text={
          type === "accessibility"
            ? "This website is built so everyone can use it—and you can tailor it to how you see, read and move."
            : type === "terms"
              ? "The terms that govern your use of the Right Angle Solutions website and its content."
              : "How Right Angle Solutions collects, uses and protects the information you share through this website."
        }
        actions={
          type === "accessibility" ? (
            <button
              type="button"
              onClick={openAccessibilityPanel}
              className="inline-flex min-h-12 items-center gap-3 rounded-sm bg-on-dark px-7 font-display font-semibold uppercase tracking-[0.1em] text-navy-deep transition-colors hover:bg-mist"
            >
              <Accessibility className="size-5" aria-hidden="true" /> Open accessibility options
            </button>
          ) : undefined
        }
        compact
      />

      <section className="bg-background">
        <div className="site-container grid gap-8 py-11 sm:py-12 lg:grid-cols-[18rem_minmax(0,1fr)] lg:gap-16 lg:py-16">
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
                className="mt-3 flex items-center gap-2 text-muted-foreground hover:text-brand"
              >
                <Mail className="size-4 shrink-0 text-brand" aria-hidden="true" />{" "}
                <Email address={CONTACT_EMAIL} />
              </a>
              <a
                href={`mailto:${INFO_EMAIL}`}
                className="mt-2 flex items-center gap-2 text-muted-foreground hover:text-brand"
              >
                <Mail className="size-4 shrink-0 text-brand" aria-hidden="true" />{" "}
                <Email address={INFO_EMAIL} />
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
                <h2 className="display-title text-[2.05rem] text-brand-ink sm:text-[2.4rem]">
                  {section.title}
                </h2>
                <div className="mt-5 space-y-4 text-[1.05rem] leading-relaxed text-foreground">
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
