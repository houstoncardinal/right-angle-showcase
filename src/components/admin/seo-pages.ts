/**
 * The site's main pages with their Google title and description (from the
 * page data), and the keyword checks shared by the dashboard, support form
 * and the live SEO audit.
 */
import { capabilities } from "@/data/capabilities";
import { PAGE_KEYWORDS, SBA_KEYWORDS } from "@/data/keywords";
import { markets } from "@/data/markets";
import { serviceLineDescription, serviceLines, serviceLineTitle } from "@/data/service-lines";
import { divisions } from "@/data/site";

export type PageRow = {
  group: string;
  title: string;
  path: string;
  metaTitle?: string;
  description?: string;
};

export const sitePages: PageRow[] = [
  { group: "Core", title: "Home", path: "/" },
  { group: "Core", title: "About — Who We Are", path: "/about-us" },
  { group: "Core", title: "Why Choose Us", path: "/why-choose-us" },
  { group: "Core", title: "Contact", path: "/contact" },
  { group: "Core", title: "Divisions", path: "/divisions" },
  { group: "Core", title: "Capabilities", path: "/capabilities" },
  { group: "Core", title: "Markets", path: "/markets" },
  ...divisions.map((d) => ({
    group: "Divisions",
    title: d.title,
    path: d.path,
    metaTitle: d.metaTitle,
    description: d.metaDescription,
  })),
  ...serviceLines.map((line) => ({
    group: "Service lines",
    title: `${line.capability.title} (${line.division.title})`,
    path: line.path,
    metaTitle: serviceLineTitle(line),
    description: serviceLineDescription(line),
  })),
  ...capabilities.map((c) => ({
    group: "Capabilities",
    title: c.title,
    path: c.path,
    metaTitle: c.metaTitle,
    description: c.metaDescription,
  })),
  ...markets.map((m) => ({
    group: "Markets",
    title: m.title,
    path: m.path,
    metaTitle: m.metaTitle,
    description: m.metaDescription,
  })),
];

const normalize = (text: string) =>
  ` ${text.toLowerCase().replace(/&/g, " and ").replace(/\s+/g, " ")} `;

/**
 * The search keywords a page targets (from the RAS SBA profile, see
 * src/data/keywords.ts) and whether its Google title or description uses each.
 */
export const keywordCoverage = (row: PageRow) => {
  const text = normalize(`${row.metaTitle ?? ""} ${row.description ?? ""}`);
  return (PAGE_KEYWORDS[row.path as keyof typeof PAGE_KEYWORDS] ?? []).map((phrase) => {
    const keyword = SBA_KEYWORDS.find((item) => item.phrase === phrase);
    const words = [phrase, ...(keyword?.also ?? [])];
    return {
      phrase,
      name: keyword?.name ?? phrase,
      found: words.some((word) => text.includes(normalize(word).trim())),
    };
  });
};

/** Google typically shows ~60 title and ~160 description characters. */
export const seoIssues = (row: PageRow) => {
  const issues: string[] = [];
  const main = keywordCoverage(row)[0];
  if (row.metaTitle && main && !main.found)
    issues.push(`Main keyword “${main.phrase}” isn’t in the title or description`);
  if (row.metaTitle && row.metaTitle.length > 65)
    issues.push(`Title is ${row.metaTitle.length} characters (aim for 60)`);
  if (row.description && row.description.length > 165)
    issues.push(`Description is ${row.description.length} characters (aim for 160)`);
  if (row.description && row.description.length < 70) issues.push("Description is short");
  return issues;
};
