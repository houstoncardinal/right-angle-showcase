/**
 * The client website review (/site-review): an unlisted page that walks a
 * client through every page of the site — live preview, verbatim text,
 * images, links, search and sharing details — with what to verify.
 *
 * Not linked from the site, not in the sitemap, and marked noindex.
 */
export const REVIEW_PATH = "/site-review";

export type ReviewGroup = {
  id: string;
  label: string;
  description: string;
  match: (path: string) => boolean;
};

export const REVIEW_GROUPS: ReviewGroup[] = [
  {
    id: "main",
    label: "Main pages",
    description: "Home, company story, why clients choose RAS, and contact.",
    match: (path) => ["/", "/about-us", "/why-choose-us", "/contact"].includes(path),
  },
  {
    id: "capabilities",
    label: "Capabilities (services)",
    description: "The services RAS offers, one page each, plus the capability statement.",
    match: (path) => path === "/capabilities" || path.startsWith("/capabilities/"),
  },
  {
    id: "divisions",
    label: "Divisions",
    description: "The six RAS divisions and the overview page.",
    match: (path) => path === "/divisions" || path.startsWith("/divisions/"),
  },
  {
    id: "markets",
    label: "Markets",
    description: "The four markets RAS serves and the overview page.",
    match: (path) => path === "/markets" || path.startsWith("/markets/"),
  },
  {
    id: "careers",
    label: "Careers",
    description: "Open positions and the application experience.",
    match: (path) => path === "/careers" || path.startsWith("/careers/"),
  },
  {
    id: "blog",
    label: "Blog (RAS Insights)",
    description: "Articles that answer what prospects search for. Linked from the footer.",
    match: (path) => path === "/blog" || path.startsWith("/blog/"),
  },
  {
    id: "legal",
    label: "Legal & utility pages",
    description: "Privacy, terms, accessibility, the site map and the “page not found” screen.",
    match: () => true,
  },
];

export const groupFor = (path: string) =>
  REVIEW_GROUPS.find((group) => group.match(path)) ?? REVIEW_GROUPS[REVIEW_GROUPS.length - 1]!;

/** Short names for pages whose main heading is a headline rather than a name. */
export const PAGE_LABELS: Record<string, string> = {
  "/": "Home",
  "/about-us": "About Us",
  "/why-choose-us": "Why Choose Us",
  "/contact": "Contact",
  "/capabilities": "Capabilities overview",
  "/divisions": "Divisions overview",
  "/markets": "Markets overview",
  "/careers": "Careers (open positions)",
  "/blog": "Blog home",
  "/privacy-policy": "Privacy Policy",
  "/terms-conditions": "Terms & Conditions",
  "/accessibility": "Accessibility",
  "/site-map": "Site Map",
};

/** An address that doesn't exist, to review the “page not found” screen. */
export const NOT_FOUND_SAMPLE = "/this-page-does-not-exist";

/** Things to confirm on a page, beyond the facts detected automatically. */
const PAGE_NOTES: Record<string, string[]> = {
  "/": [
    "The headline, intro and division summaries describe RAS the way you want to be introduced.",
    "Stats (17+ years, 24/7/365, nationwide, Fortune 50) are accurate and can be backed up if asked.",
    "The client and partner logos shown may be used on your website.",
  ],
  "/about-us": [
    "Founder name, title and biography are correct and approved by Duane.",
    "Mission, values and history statements read the way you want.",
    "Every person shown in photos is OK with appearing on the website.",
  ],
  "/why-choose-us": [
    "Each testimonial is real, quoted accurately, and you have the client’s permission to publish it.",
    "Registration numbers (CSLB, DOT, EPA ID, MC) match your records.",
    "“Licensed, bonded & insured” is current, and you can provide certificates if asked.",
    "Safety badges and memberships (NSC, ISNetworld, BCSP, TWIC) are current.",
    "Supplier partner logos may be used, and each links to the right website.",
  ],
  "/contact": [
    "Every phone number, email address and office address is correct and monitored.",
    "The form sends messages to the right inbox. Send one test message.",
    "Corporate offices (Anaheim, Gainesville) and satellite offices (Twin Falls, Dallas, Winter Haven) are current.",
    "The CSLB license number and classifications are correct.",
  ],
  "/capabilities": [
    "UEI, CAGE code, NAICS codes and registrations match SAM.gov.",
    "Past performance descriptions are accurate and don’t name clients you can’t name.",
    "The capability statement reflects your current certifications.",
  ],
  "/markets/federal-defense": [
    "SAM registration is active (it renews yearly), and the UEI and CAGE are correct.",
    "CMMC Level 1 self-assessment is current in SPRS (affirmed yearly).",
    "NMSDC MBE certification is current (it renews yearly).",
  ],
  "/careers": [
    "Open positions, pay ranges and locations are current.",
    "The equal-opportunity statement is approved by HR.",
    "Applications reach the right person. Submit one test application.",
  ],
  "/privacy-policy": [
    "Reviewed by your attorney before launch.",
    "Describes the forms, analytics and services you actually use.",
  ],
  "/terms-conditions": ["Reviewed by your attorney before launch."],
  "/accessibility": ["The contact method for accessibility help is monitored."],
  [NOT_FOUND_SAMPLE]: ["The message and links help a visitor who followed a broken link."],
};

const GROUP_NOTES: Record<string, string[]> = {
  capabilities: [
    "The scope list describes work RAS performs today.",
    "Credentials shown for this service are held by your crews.",
    "Past performance and stats are accurate and don’t reveal confidential client details.",
  ],
  divisions: [
    "Division name, tagline and description are worded the way you want.",
    "The services listed under this division are correct.",
  ],
  markets: [
    "The sectors and examples listed are markets you actively serve.",
    "The testimonial (if any) is approved by that client.",
  ],
  blog: [
    "Facts, figures and regulations mentioned are accurate and current.",
    "The article reflects RAS’s view and is approved for publication.",
  ],
  careers: ["Job details (duties, requirements, pay, location) are accurate."],
};

export function verifyNotesFor(path: string) {
  const group = groupFor(path).id;
  return [
    ...(PAGE_NOTES[path] ?? []),
    ...(path.includes("/", 1) ? (GROUP_NOTES[group] ?? []) : []),
  ];
}

/** Site-wide items to confirm before launch. */
export const REVIEW_CHECKLIST: {
  id: string;
  group: string;
  items: { id: string; text: string }[];
}[] = [
  {
    id: "company",
    group: "Company facts",
    items: [
      { id: "years", text: "“17+ years of proven performance” is accurate everywhere it appears." },
      {
        id: "longest-client",
        text: "Longest client relationship: the site says 13+ years, but Tom J.’s testimonial says “over 15 years.” Confirm which is right.",
      },
      {
        id: "trademark",
        text: "The ® after “Right Angle Solutions, Inc.” is used only if the name is a registered trademark (USPTO).",
      },
      { id: "fortune", text: "“Fortune 50 clients” can be backed up if asked." },
      { id: "leader", text: "Founder name, title and biography are correct." },
    ],
  },
  {
    id: "contact",
    group: "Contact details",
    items: [
      {
        id: "phones",
        text: "24/7 emergency line (855) 218-0440 and office line (833) 495-2622 are correct and answered.",
      },
      { id: "emails", text: "Every email address shown goes to a monitored inbox." },
      {
        id: "address",
        text: "Headquarters: 3818 E Coronado Street, Suite 100, Anaheim, CA 92807.",
      },
      {
        id: "offices",
        text: "Corporate offices: Anaheim CA, Gainesville GA. Satellite offices: Twin Falls ID, Dallas TX, Winter Haven FL.",
      },
    ],
  },
  {
    id: "credentials",
    group: "Licenses, registrations & certifications",
    items: [
      { id: "cslb", text: "CSLB license #946386, classifications A, B, C36, C42." },
      { id: "dot", text: "DOT 2810688, MC 78899 and EPA ID CAR000276337." },
      { id: "sam", text: "SAM active; UEI TZGZZKMX8T44; CAGE 6BTA7; PIEE and SPRS registered." },
      { id: "cmmc", text: "CMMC Level 1 self-assessment affirmed in SPRS this year." },
      { id: "mbe", text: "NMSDC MBE certification is current." },
      { id: "naics", text: "NAICS codes match your SAM registration." },
      {
        id: "crew-certs",
        text: "Crew credentials named (OSHA 10/30 training, HAZWOPER 40, confined space, CPR/First Aid/AED, TWIC) are held today. AWS/ASME/API welding and CWI claims were removed until confirmed.",
      },
      {
        id: "insurance",
        text: "Licensed, bonded and insured: certificates are available on request.",
      },
    ],
  },
  {
    id: "references",
    group: "Testimonials, clients & partners",
    items: [
      {
        id: "testimonials",
        text: "Each testimonial is genuine, quoted accurately, and published with permission.",
      },
      {
        id: "anonymized",
        text: "Past performance describes clients without naming any you can’t name.",
      },
      { id: "logos", text: "Partner, badge and membership logos may be displayed." },
    ],
  },
  {
    id: "media",
    group: "Photos & media",
    items: [
      {
        id: "photo-rights",
        text: "You own or have rights to every photo and the home page video.",
      },
      { id: "people", text: "People pictured are OK with appearing on the website." },
      {
        id: "sites",
        text: "No photo shows confidential site details (badges, plans, secure areas).",
      },
    ],
  },
  {
    id: "forms",
    group: "Forms & integrations",
    items: [
      { id: "contact-form", text: "Contact form messages arrive in the right inbox." },
      {
        id: "jobber",
        text: "“Request Service” opens your Jobber request form and requests arrive in Jobber.",
      },
      { id: "applications", text: "Job applications and resumes arrive and are handled securely." },
    ],
  },
  {
    id: "legal",
    group: "Legal",
    items: [
      { id: "privacy", text: "Privacy Policy reviewed by your attorney." },
      { id: "terms", text: "Terms & Conditions reviewed by your attorney." },
      {
        id: "warranty",
        text: "“Done right the first time, every time… we make it right” is a promise you’re comfortable making.",
      },
    ],
  },
  {
    id: "search",
    group: "Search & sharing",
    items: [
      { id: "titles", text: "Page titles and descriptions (shown in Google) read well." },
      {
        id: "cards",
        text: "Share images (shown when a link is posted on LinkedIn, Facebook, X or in a text) look right.",
      },
    ],
  },
];

/* ------------------------------------------------------ Shared review -- */
/*
 * The review is shared: every reviewer's decisions and feedback are saved on
 * the server (see @/lib/review-api) and collected in /admin › Launch readiness.
 */

export type PageDecision = "approved" | "changes";
export type FactDecision = "confirmed" | "flagged";

export type Mark<S extends string> = { status: S; by: string; at: string };

export type ReviewDecisions = {
  /** Page path → approved / needs changes. */
  pages: Record<string, Mark<PageDecision>>;
  /** Fact key (see factKey) → confirmed / flagged, with the value for the dashboard. */
  facts: Record<string, Mark<FactDecision> & { category: string; value: string; pages?: number }>;
  /** Page-specific “please confirm” items (see itemKey). */
  items: Record<string, Mark<FactDecision> & { path: string; text: string }>;
  /** Launch checklist: "<group>.<item>". */
  checklist: Record<string, Mark<"done">>;
};

export const emptyDecisions = (): ReviewDecisions => ({
  pages: {},
  facts: {},
  items: {},
  checklist: {},
});

export type FeedbackKind = "change" | "fact" | "remove" | "add" | "question";
export type FeedbackStatus = "open" | "in_progress" | "resolved" | "dismissed";
export const FEEDBACK_STATUS_IDS = ["open", "in_progress", "resolved", "dismissed"] as const;

/** Still waiting on the team: new, or being worked on. */
export const isPending = (item: { status: FeedbackStatus }) =>
  item.status === "open" || item.status === "in_progress";

/** How each status reads to the person who asked. */
export const FEEDBACK_STATUS_LABEL: Record<FeedbackStatus, string> = {
  open: "Open",
  in_progress: "In progress",
  resolved: "Done",
  dismissed: "Closed",
};
export const FEEDBACK_KIND_IDS = ["change", "fact", "remove", "add", "question"] as const;

/** What a reviewer can ask for, in the order the composer offers them. */
export const FEEDBACK_KINDS: {
  id: FeedbackKind;
  label: string;
  /** Label for the note field. */
  prompt: string;
  placeholder: string;
}[] = [
  {
    id: "change",
    label: "Change this",
    prompt: "What should change?",
    placeholder: "e.g. Change this headline to “…”, or use the new crew photo here.",
  },
  {
    id: "fact",
    label: "Incorrect info",
    prompt: "What’s incorrect, and what’s correct?",
    placeholder: "e.g. The phone number should be (555) 123-4567.",
  },
  {
    id: "remove",
    label: "Remove this",
    prompt: "Why should it go? (optional detail)",
    placeholder: "e.g. We no longer offer this service.",
  },
  {
    id: "add",
    label: "Add a section",
    prompt: "What should be added here?",
    placeholder: "e.g. Add a section about our new Phoenix office with a photo and short intro.",
  },
  {
    id: "question",
    label: "Question",
    prompt: "Your question",
    placeholder: "Ask anything about this part of the page…",
  },
];

export const feedbackKind = (id: FeedbackKind) =>
  FEEDBACK_KINDS.find((kind) => kind.id === id) ?? FEEDBACK_KINDS[0]!;

export type ReviewFeedback = {
  id: string;
  number: number;
  /** Page path, or "site" for site-wide items (header, footer, checklist). */
  path: string;
  kind: FeedbackKind;
  /** The exact text, image or fact the feedback is about. */
  quote: string;
  body: string;
  /** Fact or item key when the feedback flags a specific detail. */
  ref: string;
  by: string;
  at: string;
  status: FeedbackStatus;
  /** The RAS team's reply, shown to the reviewer. */
  response: string;
  resolvedBy: string;
  resolvedAt: string;
  /** Every status change, oldest first (added later — absent on older items). */
  log?: { status: FeedbackStatus; by: string; at: string }[];
  /** Private developer note, never shown to reviewers. */
  note?: string;
  /** Screenshot of the area the reviewer boxed on the live page (/media/review/…). */
  shot?: string;
  /** Where that box sits on the page, so the team can find it again. */
  spot?: ReviewSpot;
  /** "site" when marked from the live website (review mode) instead of /site-review. */
  source?: "site";
  /** What was under the box when it was drawn, read from the page itself. */
  context?: ReviewContext;
};

/**
 * Read from the live page when an area is marked: exactly where the edit is
 * and what it covers, so the team can act on it without hunting.
 */
export type ReviewContext = {
  /** Page address without the query string. */
  url: string;
  pageTitle: string;
  /** The page section the box sits in, e.g. "Hero" or "Site footer". */
  section: string;
  /** That section's element id, when it has one (for a direct link). */
  sectionId: string;
  /** The closest heading to the box. */
  heading: string;
  /** What was boxed: heading, text, image, button, link, list, form, table, video, map, area. */
  element: string;
  /** The visible text inside the box. */
  text: string;
  images: { src: string; alt: string }[];
  links: { text: string; href: string }[];
  /** A CSS path to the boxed element, for whoever makes the change. */
  selector: string;
  /** Browser window size, e.g. "1440×900". */
  viewport: string;
  browser: string;
  /** Breadcrumb: page › section › element. */
  where: string;
  /** One-line task, e.g. "Change the heading “…” in the Hero section of the Capabilities page." */
  summary: string;
};

const clip = (value: string, max: number) =>
  value.length > max ? `${value.slice(0, max - 1).trimEnd()}…` : value;

/** The page's short name from its title ("Capabilities | Right Angle…" → "Capabilities"). */
export function pageNameFrom(title: string, path: string) {
  const first = title.split(/\s+[|–—]\s+|\s+-\s+/)[0]?.trim() ?? "";
  if (path === "/") return "Home";
  return first && !/right angle/i.test(first) ? first : path;
}

const SITE_WIDE = /^site (header|footer|navigation)$/i;

/** Breadcrumb and one-line task for an edit, from what the page showed. */
export function describeEdit(
  kind: FeedbackKind,
  context: Pick<ReviewContext, "pageTitle" | "section" | "element" | "text" | "images" | "heading">,
  path: string,
) {
  const page = pageNameFrom(context.pageTitle, path);
  const noun = context.element || "area";
  const sample =
    noun === "image" ? context.images[0]?.alt || "" : context.text || context.heading || "";
  const quote = sample ? ` “${clip(sample.replace(/\s+/g, " "), 70)}”` : "";
  const siteWide = SITE_WIDE.test(context.section);
  const same = (a: string, b: string) =>
    a
      .trim()
      .toLowerCase()
      .replace(/[.…]+$/, "") ===
    b
      .trim()
      .toLowerCase()
      .replace(/[.…]+$/, "");
  const section =
    context.section &&
    !same(context.section, page) &&
    !same(context.section, sample.replace(/\s+/g, " "))
      ? context.section
      : "";
  const place = siteWide
    ? ` in the ${section.toLowerCase()} (every page)`
    : `${section ? ` in the “${clip(section, 50)}” section` : ""} of the ${page} page`;
  const summary =
    kind === "change"
      ? `Change the ${noun}${quote}${place}.`
      : kind === "fact"
        ? `Correct the ${noun}${quote}${place}.`
        : kind === "remove"
          ? `Remove the ${noun}${quote}${place}.`
          : kind === "add"
            ? `Add new content next to the ${noun}${quote}${place}.`
            : `Answer a question about the ${noun}${quote}${place}.`;
  const where = [siteWide ? "Every page" : page, section, noun !== "area" ? noun : ""]
    .filter(Boolean)
    .map((part, index) => (index === 0 ? part : part.charAt(0).toUpperCase() + part.slice(1)))
    .join(" › ");
  return { summary, where };
}

/** A box drawn on the live page: page coordinates at the previewed screen width. */
export type ReviewSpot = {
  /** "desktop", "laptop", "tablet" or "phone". */
  device: string;
  /** Screen width the page was shown at (px). */
  width: number;
  x: number;
  y: number;
  w: number;
  h: number;
};

/** What the review page found when it last read the site (for dashboard totals). */
export type ReviewInventory = {
  at: string;
  pages: { path: string; title: string; facts: number; items: number }[];
  facts: number;
  items: number;
};

export const feedbackRef = (number: number) => `#${number}`;

/** One key per page-specific confirm item: stable as long as the wording stays. */
export const itemKey = (path: string, text: string) => {
  let hash = 0;
  for (const char of `${path}|${text}`) hash = (hash * 31 + char.charCodeAt(0)) | 0;
  return `${path}#${(hash >>> 0).toString(36)}`;
};

/** Every page-specific confirm item, with its key. */
export const verifyItemsFor = (path: string) =>
  verifyNotesFor(path).map((text) => ({ key: itemKey(path, text), text }));

export const REVIEW_CHECKLIST_TOTAL = REVIEW_CHECKLIST.reduce(
  (sum, group) => sum + group.items.length,
  0,
);

export const LIMITS = {
  /** Screenshot of a marked area (bytes). */
  shot: 3 * 1024 * 1024,
  name: 80,
  body: 4000,
  quote: 600,
  key: 240,
  feedback: 1500,
  batch: 400,
} as const;

/** Opens the page with review mode on and that edit highlighted. */
export const editLink = (item: Pick<ReviewFeedback, "path" | "number">) =>
  `${item.path === "site" ? "/" : item.path}?review&edit=${item.number}`;
