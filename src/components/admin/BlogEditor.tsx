/**
 * The article editor in /admin › Blog — a full-screen writing workspace:
 * RAS Markdown with a formatting toolbar and shortcuts, Auto-format and Smart
 * fill (src/lib/blog-format.ts), a live quality score, search and social
 * previews, calls to action, related services, FAQs, scheduling and a true
 * preview that renders the real article page. Work in progress is kept in
 * this browser until it's saved, so nothing is lost if the tab closes.
 */
import {
  AlertTriangle,
  ArrowLeft,
  BadgeCheck,
  BarChart3,
  Bold,
  Check,
  ChevronDown,
  CircleHelp,
  ClipboardList,
  Columns2,
  Copy,
  ExternalLink,
  Eye,
  Heading2,
  Heading3,
  ImageIcon,
  Info,
  Italic,
  Lightbulb,
  Link2,
  List,
  ListChecks,
  ListOrdered,
  Loader2,
  Megaphone,
  Minus,
  PenLine,
  Plus,
  Quote,
  RotateCcw,
  Settings2,
  Sparkles,
  Star,
  Table2,
  Trash2,
  Wand2,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import {
  BLOG_CATEGORIES,
  CTA_VARIANTS,
  IMAGE_LIBRARY,
  SERVICE_LINKS,
  emptyPost,
  isScheduled,
  postPath,
  slugify,
  type BlogPost,
  type PostInput,
} from "@/data/blog";
import {
  analyzePost,
  autoFormat,
  suggestCategory,
  suggestExcerpt,
  suggestKeyword,
  suggestMetaDescription,
  suggestRelated,
  suggestSeoTitle,
  suggestTags,
  type Analysis,
  type QualityCheck,
} from "@/lib/blog-format";
import type { MediaItem } from "@/lib/blog-store";
import { cn } from "@/lib/utils";
import { ArticleBody } from "../site/blog/ArticleBody";
import { useCredentials } from "../site/credentials/context";
import { BlogArticle } from "../site/blog/BlogArticle";
import { hasRichStructure, htmlToMarkdown } from "@/lib/blog-paste";
import {
  prepareImage,
  useDeletePost,
  useDuplicatePost,
  useSavePost,
  useUploadImage,
} from "./blog-data";
import { Button, Pill, inputClass, timeAgo } from "./kit";
import { MediaPicker } from "./MediaPicker";

type Form = PostInput & { id?: string };
type View = "write" | "split" | "preview" | "settings";

const toForm = (post?: BlogPost | null): Form => {
  if (!post) return emptyPost();
  const { createdAt: _c, updatedAt: _u, previousSlugs: _p, ...rest } = post;
  return rest;
};

const localInput = (iso: string) => {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

const draftKey = (id?: string) => `ras-blog-draft:${id ?? "new"}`;

/* ------------------------------------------------------------ Pieces -- */

function Section({
  title,
  id,
  children,
  defaultOpen = true,
  badge,
}: {
  title: string;
  id?: string;
  children: ReactNode;
  defaultOpen?: boolean;
  badge?: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section id={id} className="scroll-mt-24 border-b border-slate-100 last:border-0">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left"
      >
        <span className="flex items-center gap-2 text-[0.84rem] font-semibold uppercase tracking-[0.08em] text-brand-ink">
          {title} {badge}
        </span>
        <ChevronDown
          className={cn("size-4 text-slate-400 transition-transform", open && "rotate-180")}
        />
      </button>
      {open ? <div className="space-y-3.5 px-4 pb-5">{children}</div> : null}
    </section>
  );
}

function Label({
  children,
  hint,
  action,
  htmlFor,
}: {
  children: ReactNode;
  hint?: ReactNode;
  action?: ReactNode;
  htmlFor?: string;
}) {
  return (
    <div className="mb-1.5 flex items-end justify-between gap-2">
      <label htmlFor={htmlFor} className="text-[0.8rem] font-medium text-slate-700">
        {children}
        {hint ? <span className="ml-1.5 font-normal text-slate-400">{hint}</span> : null}
      </label>
      {action}
    </div>
  );
}

function Suggest({ onClick, label = "Suggest" }: { onClick: () => void; label?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[0.74rem] font-medium text-brand hover:bg-mist-soft"
    >
      <Sparkles className="size-3" /> {label}
    </button>
  );
}

function Counter({ value, min, max }: { value: number; min: number; max: number }) {
  const tone =
    value === 0
      ? "text-slate-400"
      : value < min || value > max
        ? "text-amber-600"
        : "text-emerald-600";
  return (
    <span className={cn("text-[0.72rem] font-medium tabular-nums", tone)}>
      {value} / {min}–{max}
    </span>
  );
}

function ScoreRing({ score, size = 56 }: { score: number; size?: number }) {
  const radius = size / 2 - 5;
  const circumference = 2 * Math.PI * radius;
  const color =
    score >= 90 ? "#059669" : score >= 75 ? "#334a76" : score >= 50 ? "#d97706" : "#dc2626";
  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      className="shrink-0"
      aria-hidden="true"
    >
      <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="#e2e8f0" strokeWidth={5} />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke={color}
        strokeWidth={5}
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={circumference * (1 - score / 100)}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
        className="transition-[stroke-dashoffset] duration-500"
      />
      <text
        x="50%"
        y="53%"
        textAnchor="middle"
        dominantBaseline="middle"
        fontSize={size * 0.3}
        fontWeight={700}
        fill="#1b2540"
      >
        {score}
      </text>
    </svg>
  );
}

const CHECK_TARGET: Record<string, string> = {
  title: "field-seo-title",
  description: "field-seo-description",
  keyword: "field-keyword",
  "kw-title": "field-title",
  "kw-desc": "field-seo-description",
  "kw-intro": "field-body",
  "kw-heading": "field-body",
  "kw-slug": "field-slug",
  length: "field-body",
  sections: "field-body",
  sentences: "field-body",
  paragraphs: "field-body",
  takeaways: "field-body",
  dek: "field-dek",
  excerpt: "field-excerpt",
  internal: "field-body",
  cta: "field-body",
  related: "section-related",
  faqs: "section-faqs",
  cover: "section-cover",
  images: "field-body",
};

function QualityPanel({ analysis }: { analysis: Analysis }) {
  const groups = ["SEO", "Content", "Conversion", "Media"] as const;
  const [open, setOpen] = useState(false);
  const failing = analysis.checks.filter((check) => check.status !== "pass");
  const icon = (check: QualityCheck) =>
    check.status === "pass" ? (
      <span className="grid size-4 place-items-center rounded-full bg-emerald-500 text-white">
        <Check className="size-2.5" strokeWidth={4} />
      </span>
    ) : check.status === "warn" ? (
      <span className="grid size-4 place-items-center rounded-full bg-amber-400 text-white">
        <Minus className="size-2.5" strokeWidth={4} />
      </span>
    ) : (
      <span className="grid size-4 place-items-center rounded-full bg-rose-500 text-white">
        <X className="size-2.5" strokeWidth={4} />
      </span>
    );
  const jump = (check: QualityCheck) => {
    const node = document.getElementById(CHECK_TARGET[check.id] ?? "");
    node?.scrollIntoView({ behavior: "smooth", block: "center" });
    if (node instanceof HTMLInputElement || node instanceof HTMLTextAreaElement)
      node.focus({ preventScroll: true });
  };
  return (
    <div className="border-b border-slate-100 bg-[linear-gradient(180deg,#f8fafc,#fff)] px-4 py-4">
      <div className="flex items-center gap-3.5">
        <ScoreRing score={analysis.score} />
        <div className="min-w-0 flex-1">
          <p className="text-[0.72rem] font-semibold uppercase tracking-[0.14em] text-slate-500">
            Article quality
          </p>
          <p className="text-lg font-semibold leading-tight text-brand-ink">{analysis.grade}</p>
          <p className="mt-0.5 text-xs text-slate-500">
            {analysis.stats.words.toLocaleString()} words · {analysis.stats.minutes} min read ·{" "}
            {analysis.stats.readingLabel} reading level
          </p>
        </div>
      </div>
      {failing.length ? (
        <ul className="mt-3 space-y-1">
          {failing.slice(0, open ? failing.length : 4).map((check) => (
            <li key={check.id}>
              <button
                type="button"
                onClick={() => jump(check)}
                className="flex w-full items-start gap-2 rounded-md px-1.5 py-1 text-left text-[0.8rem] hover:bg-slate-100"
              >
                <span className="mt-0.5">{icon(check)}</span>
                <span className="min-w-0">
                  <span className="font-medium text-slate-800">{check.label}</span>
                  <span className="block text-[0.74rem] leading-snug text-slate-500">
                    {check.tip}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-[0.8rem] font-medium text-emerald-800">
          <Check className="size-4" /> Every check passes. This article is ready to win clients.
        </p>
      )}
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="mt-2 text-[0.76rem] font-medium text-brand hover:underline"
      >
        {open ? "Hide full checklist" : `Show all ${analysis.checks.length} checks`}
      </button>
      {open ? (
        <div className="mt-2 space-y-2.5">
          {groups.map((group) => (
            <div key={group}>
              <p className="text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-slate-400">
                {group}
              </p>
              <ul className="mt-1 space-y-0.5">
                {analysis.checks
                  .filter((check) => check.group === group)
                  .map((check) => (
                    <li
                      key={check.id}
                      className="flex items-center gap-2 text-[0.78rem] text-slate-700"
                    >
                      {icon(check)} {check.label}
                    </li>
                  ))}
              </ul>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

const FORMAT_GUIDE: [string, string][] = [
  ["## Heading", "Section (appears in the table of contents)"],
  ["### Sub-heading", "Smaller heading inside a section"],
  ["**bold**  *italic*", "Emphasis"],
  ["[text](/contact)", "Link (site pages start with /)"],
  ["- item  /  1. item", "Bulleted / numbered list"],
  ["1. **Step** — text", "Numbered steps (bold lead = step style)"],
  ["- [ ] item  /  - [x] item", "Checklist"],
  ["> Quote\n> — Name", "Pull quote with attribution"],
  [":::takeaways … :::", "Key takeaways box"],
  [":::tip Title … :::", "Callout (also :::note and :::warning)"],
  [":::stats\nValue | Label\n:::", "Big numbers (up to 4)"],
  ["| A | B |\n|---|---|", "Table (cards on phones)"],
  ['![Alt](/images/… "Caption")', "Image (add {wide} to widen)"],
  ["[[cta]]", "Call to action (or [[cta:emergency]])"],
  ["{{cslb}}", "Live credential fact: always current, hidden if the credential is off"],
  ["---", "Divider"],
];

/* ------------------------------------------------------------ Editor -- */

export function BlogEditor({
  post,
  template,
  media,
  onClose,
  onSaved,
}: {
  post: BlogPost | null;
  /** Starting values for a new article (e.g. from a suggested topic). */
  template?: Partial<PostInput> | null;
  media: MediaItem[];
  onClose: () => void;
  onSaved: (post: BlogPost) => void;
}) {
  const initial = useMemo(
    () => (post ? toForm(post) : { ...emptyPost(), ...template }),
    [post, template],
  );
  const [form, setForm] = useState<Form>(initial);
  const [baseline, setBaseline] = useState(() => JSON.stringify(initial));
  const [view, setView] = useState<View>("write");
  const [picker, setPicker] = useState<null | "cover" | "body">(null);
  const [notice, setNotice] = useState<{
    text: string;
    items?: string[];
    undo?: () => void;
  } | null>(null);
  const [restore, setRestore] = useState<Form | null>(null);
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), notice.undo ? 12_000 : 5_000);
    return () => window.clearTimeout(timer);
  }, [notice]);
  const [error, setError] = useState("");
  const [linkOpen, setLinkOpen] = useState(false);
  const [factsOpen, setFactsOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(post?.updatedAt ?? null);
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const [uploading, setUploading] = useState(0);
  const [dropping, setDropping] = useState(false);
  const uploadImage = useUploadImage();
  const save = useSavePost();
  const duplicate = useDuplicatePost();
  const remove = useDeletePost();

  const dirty = JSON.stringify(form) !== baseline;
  const analysis = useMemo(() => analyzePost(form), [form]);
  const update = useCallback(
    (patch: Partial<Form>) => setForm((current) => ({ ...current, ...patch })),
    [],
  );

  /* Local safety net: unsaved work survives a closed tab. */
  useEffect(() => {
    try {
      const raw = localStorage.getItem(draftKey(post?.id));
      if (!raw) return;
      const saved = JSON.parse(raw) as { form: Form; at: string };
      if (
        JSON.stringify(saved.form) !== JSON.stringify(initial) &&
        (!post || saved.at > post.updatedAt)
      )
        setRestore(saved.form);
    } catch {
      /* ignore */
    }
  }, [post, initial]);
  useEffect(() => {
    if (!dirty) return;
    const timer = window.setTimeout(() => {
      try {
        localStorage.setItem(
          draftKey(form.id ?? post?.id),
          JSON.stringify({ form, at: new Date().toISOString() }),
        );
      } catch {
        /* storage full or blocked */
      }
    }, 800);
    return () => window.clearTimeout(timer);
  }, [form, dirty, post?.id]);
  useEffect(() => {
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (dirty) event.preventDefault();
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);
  useEffect(() => {
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
    };
  }, []);

  const close = useCallback(() => {
    if (
      dirty &&
      !window.confirm(
        "You have unsaved changes. Close without saving? (A copy stays in this browser.)",
      )
    )
      return;
    onClose();
  }, [dirty, onClose]);

  /* ------------------------------------------------------- Saving -- */

  const persist = async (overrides: Partial<Form> = {}, message?: string) => {
    setError("");
    const next: Form = { ...form, ...overrides };
    if (next.title.trim().length < 3) {
      setError("Add a title first.");
      document.getElementById("field-title")?.focus();
      return;
    }
    try {
      const saved = await save.mutateAsync(next);
      const fresh = toForm(saved);
      setForm(fresh);
      setBaseline(JSON.stringify(fresh));
      setSavedAt(saved.updatedAt);
      try {
        localStorage.removeItem(draftKey(post?.id));
        localStorage.removeItem(draftKey(saved.id));
      } catch {
        /* ignore */
      }
      onSaved(saved);
      if (message) setNotice({ text: message });
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Couldn’t save. Check your connection and try again.",
      );
    }
  };

  const scheduledFuture = Date.parse(form.publishAt) > Date.now() + 60_000;
  const publish = () =>
    void persist(
      {
        status: "published",
        ...(scheduledFuture
          ? {}
          : { publishAt: form.status === "published" ? form.publishAt : new Date().toISOString() }),
      },
      scheduledFuture
        ? "Scheduled. It goes live automatically at the publish time."
        : "Published. It’s live on the blog now.",
    );

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        void persist({}, "Saved.");
      }
      if (event.key === "Escape" && !picker && !linkOpen && !guideOpen) close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  /* -------------------------------------------------- Text tools -- */

  const setBody = (body: string, start?: number, end?: number) => {
    update({ body });
    if (start !== undefined)
      requestAnimationFrame(() => {
        const area = bodyRef.current;
        if (!area) return;
        area.focus();
        area.setSelectionRange(start, end ?? start);
      });
  };

  const selection = () => {
    const area = bodyRef.current;
    const value = form.body;
    return {
      start: area?.selectionStart ?? value.length,
      end: area?.selectionEnd ?? value.length,
      value,
    };
  };

  const wrap = (before: string, after: string, placeholder: string) => {
    const { start, end, value } = selection();
    const selected = value.slice(start, end) || placeholder;
    setBody(
      value.slice(0, start) + before + selected + after + value.slice(end),
      start + before.length,
      start + before.length + selected.length,
    );
  };

  const prefixLines = (kind: "h2" | "h3" | "ul" | "ol" | "check" | "quote") => {
    const { start, end, value } = selection();
    const lineStart = value.lastIndexOf("\n", start - 1) + 1;
    const lineEndIndex = value.indexOf("\n", end);
    const lineEnd = lineEndIndex === -1 ? value.length : lineEndIndex;
    const strip = (line: string) =>
      line.replace(/^(#{1,4}\s+|[-*+]\s+(\[[ xX]\]\s+)?|\d{1,3}[.)]\s+|>\s?)/, "");
    const prefixes = {
      h2: "## ",
      h3: "### ",
      ul: "- ",
      ol: "",
      check: "- [ ] ",
      quote: "> ",
    } as const;
    const lines = value.slice(lineStart, lineEnd).split("\n");
    const has = (line: string) =>
      kind === "ol"
        ? /^\d{1,3}\.\s/.test(line)
        : kind === "ul"
          ? /^[-*+]\s(?!\[)/.test(line)
          : line.startsWith(prefixes[kind]);
    const removing = lines.every((line) => !line.trim() || has(line));
    const next = lines
      .map((line, index) => {
        if (!line.trim()) return line;
        const bare = strip(line);
        if (removing) return bare;
        return kind === "ol"
          ? `${index + 1}. ${bare}`
          : `${prefixes[kind]}${bare || (kind.startsWith("h") ? "Heading" : "")}`;
      })
      .join("\n");
    setBody(
      value.slice(0, lineStart) + next + value.slice(lineEnd),
      lineStart,
      lineStart + next.length,
    );
  };

  const insertBlock = (text: string, selectFrom?: number, selectTo?: number) => {
    const { start, end, value } = selection();
    const before = value.slice(0, start);
    const after = value.slice(end);
    const pre = !before || before.endsWith("\n\n") ? "" : before.endsWith("\n") ? "\n" : "\n\n";
    const post = !after || after.startsWith("\n\n") ? "" : after.startsWith("\n") ? "\n" : "\n\n";
    const at = before.length + pre.length;
    setBody(
      before + pre + text + post + after,
      at + (selectFrom ?? text.length),
      at + (selectTo ?? selectFrom ?? text.length),
    );
  };

  const tools: {
    label: string;
    icon: typeof Bold;
    run: () => void;
    key?: string;
    divider?: boolean;
  }[] = [
    { label: "Section heading", icon: Heading2, run: () => prefixLines("h2") },
    { label: "Sub-heading", icon: Heading3, run: () => prefixLines("h3") },
    { label: "Bold (⌘B)", icon: Bold, run: () => wrap("**", "**", "bold text"), divider: true },
    { label: "Italic (⌘I)", icon: Italic, run: () => wrap("*", "*", "italic text") },
    { label: "Link (⌘K)", icon: Link2, run: () => setLinkOpen(true) },
    {
      label: "Insert a live credential fact",
      icon: BadgeCheck,
      run: () => {
        setLinkOpen(false);
        setFactsOpen((open) => !open);
      },
    },
    { label: "Bulleted list", icon: List, run: () => prefixLines("ul"), divider: true },
    { label: "Numbered list", icon: ListOrdered, run: () => prefixLines("ol") },
    { label: "Checklist", icon: ListChecks, run: () => prefixLines("check") },
    { label: "Pull quote", icon: Quote, run: () => prefixLines("quote") },
    {
      label: "Key takeaways",
      icon: ClipboardList,
      run: () =>
        insertBlock(
          ":::takeaways Key takeaways\n- First point\n- Second point\n- Third point\n:::",
          27,
          38,
        ),
      divider: true,
    },
    {
      label: "Tip callout",
      icon: Lightbulb,
      run: () => insertBlock(":::tip Pro tip\nWrite the tip here.\n:::", 15, 34),
    },
    {
      label: "Note callout",
      icon: Info,
      run: () => insertBlock(":::note Good to know\nWrite the note here.\n:::", 21, 41),
    },
    {
      label: "Warning callout",
      icon: AlertTriangle,
      run: () => insertBlock(":::warning Safety first\nWrite the warning here.\n:::", 24, 47),
    },
    {
      label: "Stats",
      icon: BarChart3,
      run: () =>
        insertBlock(
          ":::stats\n24/7/365 | Emergency response & support\n{{license_state_count}} | States licensed or registered\n{{training_count}} | Safety training programs\nNationwide | Deployment capability\n:::",
        ),
    },
    {
      label: "Table",
      icon: Table2,
      run: () =>
        insertBlock(
          "| Item | Why it matters |\n|---|---|\n| First | Detail |\n| Second | Detail |",
        ),
    },
    { label: "Image", icon: ImageIcon, run: () => setPicker("body"), divider: true },
    { label: "Call to action", icon: Megaphone, run: () => insertBlock("[[cta]]") },
    { label: "Divider", icon: Minus, run: () => insertBlock("---") },
  ];

  /** Upload dropped or pasted photos and place them where the cursor is. */
  const addImages = async (files: File[]) => {
    const images = files.filter(
      (file) => file.type.startsWith("image/") || /\.(heic|heif)$/i.test(file.name),
    );
    if (!images.length) return false;
    for (const file of images.slice(0, 6)) {
      setUploading((count) => count + 1);
      try {
        const ready = await prepareImage(file);
        const upload = new FormData();
        upload.set("file", ready.file);
        upload.set("width", String(ready.width));
        upload.set("height", String(ready.height));
        const item = await uploadImage.mutateAsync(upload);
        const alt = "Describe the photo";
        insertBlock(`![${alt}](${item.src} "Caption")`, 2, 2 + alt.length);
        setNotice({ text: "Photo added. Describe it in the highlighted text for search engines." });
      } catch (caught) {
        setNotice({
          text:
            caught instanceof Error
              ? caught.message
              : "That image couldn’t be uploaded. Try saving it as a JPG first.",
        });
      } finally {
        setUploading((count) => count - 1);
      }
    }
    return true;
  };

  /** Paste from Word / Google Docs / a web page keeps its structure as markdown. */
  const onBodyPaste = (event: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const files = Array.from(event.clipboardData.files);
    if (files.some((file) => file.type.startsWith("image/"))) {
      event.preventDefault();
      void addImages(files);
      return;
    }
    const html = event.clipboardData.getData("text/html");
    if (!html || !hasRichStructure(html)) return;
    const markdown = htmlToMarkdown(html, { origin: window.location.origin });
    if (!markdown) return;
    event.preventDefault();
    const { start, end, value } = selection();
    const previous = value;
    setBody(value.slice(0, start) + markdown + value.slice(end), start + markdown.length);
    setNotice({
      text: "Pasted with formatting kept: headings, bold, links and lists.",
      undo: () => {
        update({ body: previous });
        setNotice(null);
      },
    });
  };

  const onBodyKey = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (!(event.metaKey || event.ctrlKey)) return;
    const key = event.key.toLowerCase();
    if (key === "b") {
      event.preventDefault();
      wrap("**", "**", "bold text");
    } else if (key === "i") {
      event.preventDefault();
      wrap("*", "*", "italic text");
    } else if (key === "k") {
      event.preventDefault();
      setLinkOpen(true);
    }
  };

  /* --------------------------------------------------- Intelligence -- */

  const runAutoFormat = () => {
    const previous = form.body;
    const result = autoFormat(previous);
    if (result.text.trim() === previous.trim()) {
      setNotice({ text: "Already well formatted. Nothing to change." });
      return;
    }
    update({ body: result.text });
    setNotice({
      text: "Auto-format applied",
      items: result.changes,
      undo: () => {
        update({ body: previous });
        setNotice(null);
      },
    });
  };

  const smartFill = () => {
    const filled: string[] = [];
    const patch: Partial<Form> = {};
    const source = { ...form };
    if (!form.excerpt.trim() && (form.dek || form.body)) {
      patch.excerpt = suggestExcerpt(source);
      filled.push("Card summary");
    }
    const withExcerpt = { ...source, ...patch };
    const seo = { ...form.seo };
    if (!seo.title.trim() && form.title) {
      seo.title = suggestSeoTitle(form.title);
      filled.push("Search title");
    }
    if (!seo.description.trim() && (withExcerpt.excerpt || form.dek || form.body)) {
      seo.description = suggestMetaDescription(withExcerpt);
      filled.push("Meta description");
    }
    if (!seo.keyword.trim() && form.title) {
      const keyword = suggestKeyword(form);
      if (keyword) {
        seo.keyword = keyword;
        filled.push("Focus keyword");
      }
    }
    patch.seo = seo;
    if (!form.tags.length && form.body) {
      patch.tags = suggestTags(form);
      if (patch.tags.length) filled.push("Tags");
    }
    if (!form.related.length && form.body) {
      patch.related = suggestRelated(form);
      if (patch.related.length) filled.push("Related services");
    }
    if (!form.id && form.body.length > 400) {
      patch.category = suggestCategory(form);
      filled.push("Category");
    }
    if (!form.slug.trim() && form.title) {
      patch.slug = slugify(form.title);
      filled.push("URL");
    }
    if (!form.cover.alt.trim()) {
      const known = IMAGE_LIBRARY.find((image) => image.src === form.cover.src);
      if (known) {
        patch.cover = { ...form.cover, alt: known.alt };
        filled.push("Cover alt text");
      }
    }
    update(patch);
    setNotice(
      filled.length
        ? {
            text: "Smart fill completed",
            items: filled.map((item) => `Filled ${item.toLowerCase()}`),
          }
        : {
            text: "Everything Smart fill can help with is already filled in. Use Suggest beside a field to rewrite it.",
          },
    );
  };

  const insertLink = (href: string, label?: string) => {
    setLinkOpen(false);
    const { start, end, value } = selection();
    const text = value.slice(start, end) || label || "link text";
    const snippet = `[${text}](${href})`;
    setBody(value.slice(0, start) + snippet + value.slice(end), start + 1, start + 1 + text.length);
  };

  /* -------------------------------------------------------- Views -- */

  const slug = form.slug || slugify(form.title);
  const liveUrl = form.id && post?.status === "published" ? postPath({ slug: post.slug }) : null;
  const statusPill =
    form.status === "draft" ? (
      <Pill tone="slate" dot>
        Draft
      </Pill>
    ) : isScheduled(form) ? (
      <Pill tone="amber" dot>
        Scheduled
      </Pill>
    ) : (
      <Pill tone="green" dot>
        Published
      </Pill>
    );

  const writing = (
    <div className={cn("mx-auto w-full", view === "split" ? "max-w-none" : "max-w-3xl")}>
      {restore ? (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <span>Unsaved changes from an earlier session were found in this browser.</span>
          <span className="flex gap-2">
            <Button size="sm" onClick={() => (setForm(restore), setRestore(null))}>
              <RotateCcw className="size-3.5" /> Restore
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setRestore(null);
                localStorage.removeItem(draftKey(post?.id));
              }}
            >
              Discard
            </Button>
          </span>
        </div>
      ) : null}

      <textarea
        id="field-title"
        value={form.title}
        onChange={(event) => update({ title: event.target.value.replace(/\n/g, " ") })}
        placeholder="Article title"
        rows={2}
        className="w-full resize-none border-0 bg-transparent p-0 font-display text-[2rem] font-bold leading-[1.05] text-brand-ink outline-none placeholder:text-slate-300 sm:text-[2.5rem]"
      />
      <textarea
        id="field-dek"
        value={form.dek}
        onChange={(event) => update({ dek: event.target.value.replace(/\n/g, " ") })}
        placeholder="Standfirst: one sentence that tells a busy decision-maker why this is worth reading."
        rows={2}
        className="mt-2 w-full resize-none border-0 bg-transparent p-0 font-serif text-[1.15rem] leading-relaxed text-slate-600 outline-none placeholder:text-slate-300"
      />

      {/* Toolbar */}
      <div className="sticky top-0 z-10 -mx-1 mt-4 flex flex-wrap items-center gap-0.5 rounded-xl border border-slate-200 bg-white/95 p-1 shadow-sm backdrop-blur">
        {tools.map((tool) => (
          <span key={tool.label} className="flex items-center">
            {tool.divider ? (
              <span className="mx-0.5 h-5 w-px bg-slate-200" aria-hidden="true" />
            ) : null}
            <button
              type="button"
              onClick={tool.run}
              title={tool.label}
              aria-label={tool.label}
              className="grid size-7 place-items-center rounded-md text-slate-600 transition-colors hover:bg-slate-100 hover:text-brand-ink"
            >
              <tool.icon className="size-4" />
            </button>
          </span>
        ))}
        <span className="ml-auto flex items-center gap-1">
          <button
            type="button"
            onClick={() => setGuideOpen((value) => !value)}
            className="grid size-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"
            title="Formatting guide"
            aria-label="Formatting guide"
          >
            <CircleHelp className="size-4" />
          </button>
          <button
            type="button"
            onClick={runAutoFormat}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[linear-gradient(135deg,#334a76,#4a62a0)] px-3 text-[0.8rem] font-semibold text-white shadow-sm hover:brightness-110"
            title="Structure and polish the article automatically"
          >
            <Wand2 className="size-3.5" /> Auto-format
          </button>
        </span>
      </div>

      {linkOpen ? <LinkPicker onPick={insertLink} onClose={() => setLinkOpen(false)} /> : null}
      {factsOpen ? (
        <FactPicker
          onPick={(token) => {
            const { start, end, value } = selection();
            setBody(
              value.slice(0, start) + token + value.slice(end),
              start + token.length,
              start + token.length,
            );
            setFactsOpen(false);
          }}
          onClose={() => setFactsOpen(false)}
        />
      ) : null}
      {guideOpen ? (
        <div className="mt-2 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-brand-ink">Formatting guide</p>
            <button
              type="button"
              onClick={() => setGuideOpen(false)}
              className="rounded p-1 text-slate-400 hover:bg-slate-200"
              aria-label="Close guide"
            >
              <X className="size-4" />
            </button>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Or just paste your text and press <strong>Auto-format</strong>—headings, lists, tips,
            quotes, takeaways, service links and a call to action are added for you.
          </p>
          <dl className="mt-3 grid gap-x-6 gap-y-1.5 sm:grid-cols-2">
            {FORMAT_GUIDE.map(([syntax, meaning]) => (
              <div key={syntax} className="flex items-start gap-3 text-xs">
                <dt className="min-w-[9.5rem] whitespace-pre rounded bg-white px-1.5 py-0.5 font-mono text-[0.7rem] text-brand-ink ring-1 ring-slate-200">
                  {syntax}
                </dt>
                <dd className="pt-0.5 text-slate-600">{meaning}</dd>
              </div>
            ))}
          </dl>
        </div>
      ) : null}

      <textarea
        id="field-body"
        ref={bodyRef}
        value={form.body}
        onChange={(event) => update({ body: event.target.value })}
        onKeyDown={onBodyKey}
        onPaste={onBodyPaste}
        onDragOver={(event) => {
          if (Array.from(event.dataTransfer.items).some((item) => item.kind === "file")) {
            event.preventDefault();
            setDropping(true);
          }
        }}
        onDragLeave={() => setDropping(false)}
        onDrop={(event) => {
          setDropping(false);
          const files = Array.from(event.dataTransfer.files);
          if (!files.length) return;
          event.preventDefault();
          void addImages(files);
        }}
        spellCheck
        placeholder={
          "Start writing, or paste an article from Word or Google Docs (formatting is kept).\n\nDrag photos in, or paste a screenshot.\n\n## A section heading\n\nYour paragraph…"
        }
        className={cn(
          "mt-3 min-h-[60vh] w-full resize-y rounded-xl border bg-white px-4 py-4 font-mono text-[0.86rem] leading-[1.75] text-slate-800 shadow-[inset_0_1px_2px_rgb(15_23_42/0.04)] outline-none transition focus:border-brand focus:ring-4 focus:ring-brand/10 sm:px-5",
          dropping ? "border-brand ring-4 ring-brand/15" : "border-slate-200",
        )}
      />
      <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
        {uploading ? (
          <span className="inline-flex items-center gap-1.5 font-medium text-brand">
            <Loader2 className="size-3.5 animate-spin" /> Uploading photo…
          </span>
        ) : null}
        <span>{analysis.stats.words.toLocaleString()} words</span>
        <span>{analysis.stats.minutes} min read</span>
        <span>{analysis.stats.sections} sections</span>
        <span>{analysis.stats.internalLinks} service links</span>
        <span>{analysis.stats.images} images</span>
        <span>Avg. sentence {analysis.stats.avgSentence} words</span>
      </p>
    </div>
  );

  const settings = (
    <div className="divide-y divide-slate-100">
      <QualityPanel analysis={analysis} />

      <Section title="Publishing">
        <div>
          <Label htmlFor="field-slug" hint="(the article’s web address)">
            URL
          </Label>
          <div className="flex items-center rounded-lg border border-slate-200 bg-slate-50 pl-3 text-sm focus-within:border-brand focus-within:ring-4 focus-within:ring-brand/10">
            <span className="shrink-0 text-slate-400">/blog/</span>
            <input
              id="field-slug"
              value={form.slug}
              onChange={(event) =>
                update({ slug: event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-") })
              }
              placeholder={slugify(form.title) || "article-url"}
              className="min-w-0 flex-1 bg-transparent px-1 py-2 outline-none"
            />
          </div>
          {post?.status === "published" && form.slug && form.slug !== post.slug ? (
            <p className="mt-1 text-xs text-amber-700">
              The old address will redirect here automatically.
            </p>
          ) : null}
        </div>
        <div>
          <Label htmlFor="field-date" hint={scheduledFuture ? "(future = scheduled)" : undefined}>
            Publish date
          </Label>
          <input
            id="field-date"
            type="datetime-local"
            value={localInput(form.publishAt)}
            onChange={(event) => {
              const date = new Date(event.target.value);
              if (!Number.isNaN(date.getTime())) update({ publishAt: date.toISOString() });
            }}
            className={inputClass}
          />
        </div>
        <label className="flex items-start gap-3 rounded-lg border border-slate-200 p-3">
          <input
            type="checkbox"
            checked={form.featured}
            onChange={(event) => update({ featured: event.target.checked })}
            className="mt-0.5 size-4 accent-[#334a76]"
          />
          <span className="text-sm">
            <span className="flex items-center gap-1.5 font-medium text-slate-800">
              <Star className="size-3.5 text-amber-500" fill="currentColor" /> Feature on the blog
              page
            </span>
            <span className="block text-xs text-slate-500">
              The lead story at the top of /blog. Only one at a time.
            </span>
          </span>
        </label>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <Label htmlFor="field-author">Author</Label>
            <input
              id="field-author"
              value={form.author.name}
              onChange={(event) => update({ author: { ...form.author, name: event.target.value } })}
              className={inputClass}
            />
          </div>
          <div>
            <Label htmlFor="field-role">Role</Label>
            <input
              id="field-role"
              value={form.author.role}
              onChange={(event) => update({ author: { ...form.author, role: event.target.value } })}
              className={inputClass}
            />
          </div>
        </div>
      </Section>

      <Section title="Topic">
        <div>
          <Label
            htmlFor="field-category"
            action={
              form.body ? (
                <Suggest onClick={() => update({ category: suggestCategory(form) })} />
              ) : null
            }
          >
            Category
          </Label>
          <select
            id="field-category"
            value={form.category}
            onChange={(event) => update({ category: event.target.value as Form["category"] })}
            className={inputClass}
          >
            {BLOG_CATEGORIES.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
        </div>
        <TagInput
          tags={form.tags}
          onChange={(tags) => update({ tags })}
          onSuggest={form.body ? () => update({ tags: suggestTags(form) }) : undefined}
        />
        <div>
          <Label
            htmlFor="field-excerpt"
            hint="(blog cards & sharing)"
            action={<Suggest onClick={() => update({ excerpt: suggestExcerpt(form) })} />}
          >
            Card summary
          </Label>
          <textarea
            id="field-excerpt"
            value={form.excerpt}
            onChange={(event) => update({ excerpt: event.target.value })}
            rows={3}
            className={inputClass}
          />
          <div className="mt-1 text-right">
            <Counter value={form.excerpt.length} min={80} max={220} />
          </div>
        </div>
      </Section>

      <Section title="Cover image" id="section-cover">
        <div className="overflow-hidden rounded-xl border border-slate-200">
          <button
            type="button"
            className="relative block w-full cursor-crosshair"
            title="Click the most important part of the photo to keep it in frame"
            onClick={(event) => {
              const rect = event.currentTarget.getBoundingClientRect();
              const x = Math.round(((event.clientX - rect.left) / rect.width) * 100);
              const y = Math.round(((event.clientY - rect.top) / rect.height) * 100);
              update({ cover: { ...form.cover, focus: `${x}% ${y}%` } });
            }}
          >
            <img
              src={form.cover.src}
              alt=""
              className="aspect-[16/10] w-full bg-slate-100 object-cover"
            />
            <span
              className="pointer-events-none absolute size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-brand/70 shadow"
              style={{ left: form.cover.focus.split(" ")[0], top: form.cover.focus.split(" ")[1] }}
              aria-hidden="true"
            />
          </button>
          <div className="flex items-center justify-between gap-2 bg-slate-50 px-3 py-2">
            <span className="text-[0.72rem] text-slate-500">
              Click the photo to set its focal point
            </span>
            <Button size="sm" variant="secondary" onClick={() => setPicker("cover")}>
              <ImageIcon className="size-3.5" /> Change
            </Button>
          </div>
        </div>
        <div>
          <Label htmlFor="field-alt" hint="(describe the photo)">
            Alt text
          </Label>
          <input
            id="field-alt"
            value={form.cover.alt}
            onChange={(event) => update({ cover: { ...form.cover, alt: event.target.value } })}
            placeholder="e.g. RAS crew installing a pump at a treatment plant"
            className={inputClass}
          />
        </div>
        <div>
          <Label htmlFor="field-caption">Caption</Label>
          <input
            id="field-caption"
            value={form.cover.caption}
            onChange={(event) => update({ cover: { ...form.cover, caption: event.target.value } })}
            className={inputClass}
          />
        </div>
      </Section>

      <Section title="Search & sharing">
        <div>
          <Label
            htmlFor="field-keyword"
            hint="(what a prospect would search)"
            action={
              form.title ? (
                <Suggest
                  onClick={() => {
                    const keyword = suggestKeyword(form);
                    if (keyword) update({ seo: { ...form.seo, keyword } });
                    else
                      setNotice({
                        text: "No topic phrase found in the title. Type the phrase a prospect would search.",
                      });
                  }}
                />
              ) : null
            }
          >
            Focus keyword
          </Label>
          <input
            id="field-keyword"
            value={form.seo.keyword}
            onChange={(event) => update({ seo: { ...form.seo, keyword: event.target.value } })}
            placeholder="e.g. emergency pump station repair"
            className={inputClass}
          />
        </div>
        <div>
          <Label
            htmlFor="field-seo-title"
            action={
              <Suggest
                onClick={() => update({ seo: { ...form.seo, title: suggestSeoTitle(form.title) } })}
              />
            }
          >
            Search title
          </Label>
          <input
            id="field-seo-title"
            value={form.seo.title}
            onChange={(event) => update({ seo: { ...form.seo, title: event.target.value } })}
            placeholder={suggestSeoTitle(form.title) || "Shown in Google results"}
            className={inputClass}
          />
          <div className="mt-1 text-right">
            <Counter value={(form.seo.title || form.title).length} min={30} max={60} />
          </div>
        </div>
        <div>
          <Label
            htmlFor="field-seo-description"
            action={
              <Suggest
                onClick={() =>
                  update({ seo: { ...form.seo, description: suggestMetaDescription(form) } })
                }
              />
            }
          >
            Meta description
          </Label>
          <textarea
            id="field-seo-description"
            value={form.seo.description}
            onChange={(event) => update({ seo: { ...form.seo, description: event.target.value } })}
            rows={3}
            className={inputClass}
          />
          <div className="mt-1 text-right">
            <Counter value={form.seo.description.length} min={120} max={160} />
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-3.5">
          <p className="text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-slate-400">
            Google preview
          </p>
          <p className="mt-2 truncate text-[0.78rem] text-slate-600">
            rightanglesolutionsinc.com › blog › {slug || "…"}
          </p>
          <p className="mt-0.5 line-clamp-1 text-[1.05rem] leading-snug text-[#1a0dab]">
            {form.seo.title || suggestSeoTitle(form.title) || "Article title"}
          </p>
          <p className="mt-0.5 line-clamp-2 text-[0.8rem] leading-snug text-slate-600">
            {form.seo.description ||
              form.excerpt ||
              "Add a meta description to control what appears here."}
          </p>
        </div>
        <div className="overflow-hidden rounded-xl border border-slate-200">
          <p className="bg-slate-50 px-3.5 py-2 text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-slate-400">
            LinkedIn & social preview
          </p>
          <img
            src={form.cover.src}
            alt=""
            className="aspect-[1.91/1] w-full object-cover"
            style={{ objectPosition: form.cover.focus }}
          />
          <div className="border-t border-slate-200 px-3.5 py-2.5">
            <p className="line-clamp-2 text-[0.88rem] font-semibold leading-snug text-slate-900">
              {form.seo.title || form.title || "Article title"}
            </p>
            <p className="mt-0.5 text-[0.72rem] text-slate-500">rightanglesolutionsinc.com</p>
          </div>
        </div>
      </Section>

      <Section title="Call to action">
        <div className="grid grid-cols-2 gap-2">
          {CTA_VARIANTS.map((variant) => (
            <button
              key={variant.id}
              type="button"
              onClick={() => update({ cta: { ...form.cta, variant: variant.id } })}
              className={cn(
                "rounded-lg border p-2.5 text-left transition",
                form.cta.variant === variant.id
                  ? "border-brand bg-mist-soft/50 ring-2 ring-brand/15"
                  : "border-slate-200 hover:border-slate-300",
              )}
            >
              <span className="block text-[0.82rem] font-semibold text-brand-ink">
                {variant.label}
              </span>
              <span className="block text-[0.7rem] leading-snug text-slate-500">
                {variant.hint}
              </span>
            </button>
          ))}
        </div>
        <div>
          <Label htmlFor="field-cta-headline" hint="(optional)">
            Headline
          </Label>
          <input
            id="field-cta-headline"
            value={form.cta.headline}
            onChange={(event) => update({ cta: { ...form.cta, headline: event.target.value } })}
            placeholder={CTA_VARIANTS.find((item) => item.id === form.cta.variant)?.headline}
            className={inputClass}
          />
        </div>
        <div>
          <Label htmlFor="field-cta-text" hint="(optional)">
            Message
          </Label>
          <textarea
            id="field-cta-text"
            value={form.cta.text}
            onChange={(event) => update({ cta: { ...form.cta, text: event.target.value } })}
            placeholder={CTA_VARIANTS.find((item) => item.id === form.cta.variant)?.text}
            rows={3}
            className={inputClass}
          />
        </div>
        <p className="text-xs text-slate-500">
          Shown mid-article wherever <code className="rounded bg-slate-100 px-1">[[cta]]</code>{" "}
          appears, in the sidebar, and as the closing band.
        </p>
      </Section>

      <Section
        title="Related services"
        id="section-related"
        badge={
          <span className="rounded-full bg-slate-100 px-1.5 text-[0.68rem] text-slate-500">
            {form.related.length}
          </span>
        }
      >
        <div className="flex justify-end">
          {form.body ? (
            <Suggest
              onClick={() => update({ related: suggestRelated(form) })}
              label="Suggest from article"
            />
          ) : null}
        </div>
        {(["Capability", "Market", "Division"] as const).map((kind) => (
          <div key={kind}>
            <p className="mb-1 text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-slate-400">
              {kind === "Capability" ? "Capabilities" : `${kind}s`}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {SERVICE_LINKS.filter((item) => item.kind === kind).map((item) => {
                const on = form.related.includes(item.path);
                return (
                  <button
                    key={item.path}
                    type="button"
                    aria-pressed={on}
                    onClick={() =>
                      update({
                        related: on
                          ? form.related.filter((path) => path !== item.path)
                          : [...form.related, item.path].slice(0, 6),
                      })
                    }
                    className={cn(
                      "rounded-full border px-2.5 py-1 text-[0.76rem] font-medium transition",
                      on
                        ? "border-brand bg-brand text-white"
                        : "border-slate-200 text-slate-600 hover:border-slate-300",
                    )}
                  >
                    {item.title}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </Section>

      <Section
        title="FAQs"
        id="section-faqs"
        badge={
          <span className="rounded-full bg-slate-100 px-1.5 text-[0.68rem] text-slate-500">
            {form.faqs.length}
          </span>
        }
      >
        <p className="text-xs text-slate-500">
          Answer the questions a prospect would ask before calling. They appear under the article
          and can show in Google results.
        </p>
        {form.faqs.map((faq, index) => (
          <div key={index} className="space-y-2 rounded-xl border border-slate-200 p-3">
            <div className="flex items-center justify-between">
              <span className="text-[0.72rem] font-semibold uppercase tracking-[0.12em] text-slate-400">
                Question {index + 1}
              </span>
              <button
                type="button"
                onClick={() => update({ faqs: form.faqs.filter((_, i) => i !== index) })}
                className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                aria-label={`Remove question ${index + 1}`}
              >
                <Trash2 className="size-3.5" />
              </button>
            </div>
            <input
              value={faq.question}
              onChange={(event) =>
                update({
                  faqs: form.faqs.map((item, i) =>
                    i === index ? { ...item, question: event.target.value } : item,
                  ),
                })
              }
              placeholder="Question"
              className={inputClass}
            />
            <textarea
              value={faq.answer}
              onChange={(event) =>
                update({
                  faqs: form.faqs.map((item, i) =>
                    i === index ? { ...item, answer: event.target.value } : item,
                  ),
                })
              }
              placeholder="A clear, direct answer (2–3 sentences)."
              rows={3}
              className={inputClass}
            />
          </div>
        ))}
        <Button
          size="sm"
          variant="secondary"
          onClick={() => update({ faqs: [...form.faqs, { question: "", answer: "" }] })}
          disabled={form.faqs.length >= 12}
        >
          <Plus className="size-3.5" /> Add a question
        </Button>
      </Section>

      {form.id ? (
        <Section title="More" defaultOpen={false}>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="secondary"
              onClick={async () => {
                const copy = await duplicate.mutateAsync(form.id!);
                setNotice({ text: `Copy saved as a draft: “${copy.title}”.` });
              }}
            >
              <Copy className="size-3.5" /> Duplicate
            </Button>
            <Button
              size="sm"
              variant="danger"
              onClick={async () => {
                if (!window.confirm(`Delete “${form.title}”? This can’t be undone.`)) return;
                await remove.mutateAsync(form.id!);
                localStorage.removeItem(draftKey(form.id));
                onClose();
              }}
            >
              <Trash2 className="size-3.5" /> Delete article
            </Button>
          </div>
        </Section>
      ) : null}
    </div>
  );

  const preview = (
    <div className="mx-auto w-full max-w-[44rem] py-2">
      <ArticleBody body={form.body || "*Start writing to see the preview.*"} cta={form.cta} />
    </div>
  );

  return (
    <div
      className="fixed inset-0 z-[60] flex flex-col bg-[#f3f5f9]"
      role="dialog"
      aria-modal="true"
      aria-label="Article editor"
    >
      {/* Top bar */}
      <header className="flex h-14 shrink-0 items-center gap-2 border-b border-slate-200 bg-white px-3 sm:gap-3 sm:px-4">
        <button
          type="button"
          onClick={close}
          className="grid size-9 place-items-center rounded-lg text-slate-600 hover:bg-slate-100"
          aria-label="Back to articles"
        >
          <ArrowLeft className="size-5" />
        </button>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-brand-ink">
            {form.title || "New article"}
          </p>
          <p className="flex items-center gap-2 text-[0.72rem] text-slate-500">
            {statusPill}
            <span className="hidden sm:inline">
              {save.isPending
                ? "Saving…"
                : dirty
                  ? "Unsaved changes"
                  : savedAt
                    ? `Saved ${timeAgo(savedAt)}`
                    : "Not saved yet"}
            </span>
          </p>
        </div>

        <div
          className="hidden items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5 md:flex"
          role="radiogroup"
          aria-label="View"
        >
          {(
            [
              ["write", PenLine, "Write"],
              ["split", Columns2, "Split"],
              ["preview", Eye, "Preview"],
            ] as const
          ).map(([id, Icon, label]) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={view === id}
              onClick={() => setView(id)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[0.8rem] font-medium",
                view === id
                  ? "bg-white text-brand-ink shadow-sm"
                  : "text-slate-500 hover:text-brand-ink",
              )}
            >
              <Icon className="size-3.5" /> {label}
            </button>
          ))}
        </div>

        <Button variant="secondary" size="sm" onClick={smartFill} className="hidden lg:inline-flex">
          <Sparkles className="size-3.5 text-brand" /> Smart fill
        </Button>
        {liveUrl ? (
          <a
            href={liveUrl}
            target="_blank"
            rel="noreferrer"
            className="hidden items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[0.8rem] font-medium text-slate-600 hover:bg-slate-100 sm:inline-flex"
          >
            <ExternalLink className="size-3.5" /> View
          </a>
        ) : null}
        {form.status === "published" ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={() =>
              window.confirm(
                "Unpublish this article? It will be removed from the blog until you publish it again.",
              ) && void persist({ status: "draft" }, "Moved to drafts. It’s no longer on the blog.")
            }
            className="hidden sm:inline-flex"
          >
            Unpublish
          </Button>
        ) : (
          <Button
            variant="secondary"
            size="sm"
            onClick={() => void persist({ status: "draft" }, "Draft saved.")}
            disabled={save.isPending}
          >
            Save draft
          </Button>
        )}
        <Button
          size="sm"
          onClick={
            form.status === "published" ? () => void persist({}, "Changes are live.") : publish
          }
          disabled={save.isPending}
        >
          {save.isPending ? <Loader2 className="size-3.5 animate-spin" /> : null}
          {form.status === "published" ? "Update" : scheduledFuture ? "Schedule" : "Publish"}
        </Button>
      </header>

      {/* Phone tabs */}
      <div className="grid shrink-0 grid-cols-3 border-b border-slate-200 bg-white md:hidden">
        {(
          [
            ["write", PenLine, "Write"],
            ["settings", Settings2, `Settings · ${analysis.score}`],
            ["preview", Eye, "Preview"],
          ] as const
        ).map(([id, Icon, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setView(id)}
            className={cn(
              "flex items-center justify-center gap-1.5 border-b-2 py-2.5 text-[0.8rem] font-medium",
              view === id ? "border-brand text-brand-ink" : "border-transparent text-slate-500",
            )}
          >
            <Icon className="size-3.5" /> {label}
          </button>
        ))}
      </div>

      {error ? (
        <p className="flex items-center gap-2 border-b border-rose-200 bg-rose-50 px-4 py-2 text-sm text-rose-700">
          <AlertTriangle className="size-4" /> {error}
        </p>
      ) : null}

      {notice ? (
        <div className="pointer-events-none fixed bottom-4 left-1/2 z-[65] w-[min(30rem,calc(100%-2rem))] -translate-x-1/2">
          <div className="pointer-events-auto rounded-xl bg-white/95 px-4 py-3 text-sm text-[var(--lux-ink)] shadow-[0_0_0_1px_rgb(13_24_48/0.08),0_24px_48px_-18px_rgb(13_24_48/0.35)] backdrop-blur animate-in fade-in slide-in-from-bottom-2">
            <div className="flex items-start gap-3">
              <Sparkles className="mt-0.5 size-4 shrink-0 text-[var(--lux-accent-bright)]" />
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{notice.text}</p>
                {notice.items?.length ? (
                  <ul className="mt-1 space-y-0.5 text-[0.8rem] text-slate-600">
                    {notice.items.map((item) => (
                      <li key={item}>• {item}</li>
                    ))}
                  </ul>
                ) : null}
              </div>
              {notice.undo ? (
                <button
                  type="button"
                  onClick={notice.undo}
                  className="lux-key rounded-md px-2 py-1 text-xs font-semibold text-[var(--lux-accent)]"
                >
                  Undo
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => setNotice(null)}
                className="rounded p-0.5 text-slate-400 hover:text-slate-700"
                aria-label="Dismiss"
              >
                <X className="size-4" />
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Workspace */}
      {view === "preview" ? (
        <div className="flex-1 overflow-y-auto">
          <div className="mx-auto max-w-[90rem] bg-white shadow-sm">
            <BlogArticle
              post={{ ...form, slug, updatedAt: savedAt ?? new Date().toISOString() }}
              preview
            />
          </div>
        </div>
      ) : (
        <div className="flex min-h-0 flex-1">
          <div
            className={cn(
              "min-w-0 flex-1 overflow-y-auto px-4 py-6 sm:px-8",
              view === "settings" && "hidden md:block",
              view === "split" && "md:grid md:grid-cols-2 md:gap-8",
            )}
          >
            {writing}
            {view === "split" ? (
              <div className="hidden rounded-2xl border border-slate-200 bg-white px-6 py-8 md:block">
                <p className="mb-5 text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-slate-400">
                  Live preview
                </p>
                {preview}
              </div>
            ) : null}
          </div>
          <aside
            className={cn(
              "w-full shrink-0 overflow-y-auto border-l border-slate-200 bg-white md:w-[22rem] xl:w-[24rem]",
              view === "settings" ? "block" : "hidden md:block",
            )}
          >
            {settings}
          </aside>
        </div>
      )}

      {picker ? (
        <MediaPicker
          media={media}
          current={picker === "cover" ? form.cover.src : undefined}
          title={picker === "cover" ? "Choose a cover image" : "Insert an image"}
          onClose={() => setPicker(null)}
          onPick={(image) => {
            if (picker === "cover")
              update({
                cover: {
                  ...form.cover,
                  src: image.src,
                  alt: image.alt || form.cover.alt,
                  focus: "50% 50%",
                },
              });
            else {
              const alt = image.alt || "Describe the photo";
              const snippet = `![${alt}](${image.src} "Caption")`;
              insertBlock(snippet, 2, 2 + alt.length);
            }
            setPicker(null);
          }}
        />
      ) : null}
    </div>
  );
}

/* --------------------------------------------------------------- Tags -- */

function TagInput({
  tags,
  onChange,
  onSuggest,
}: {
  tags: string[];
  onChange: (tags: string[]) => void;
  onSuggest?: (() => void) | undefined;
}) {
  const [value, setValue] = useState("");
  const add = () => {
    const tag = value.trim().replace(/,$/, "");
    if (tag && !tags.some((item) => item.toLowerCase() === tag.toLowerCase()))
      onChange([...tags, tag].slice(0, 12));
    setValue("");
  };
  return (
    <div>
      <Label htmlFor="field-tags" action={onSuggest ? <Suggest onClick={onSuggest} /> : null}>
        Tags
      </Label>
      <div className="flex flex-wrap gap-1.5 rounded-lg border border-slate-200 bg-white p-1.5 focus-within:border-brand focus-within:ring-4 focus-within:ring-brand/10">
        {tags.map((tag) => (
          <span
            key={tag}
            className="inline-flex items-center gap-1 rounded-md bg-mist-soft px-2 py-0.5 text-[0.78rem] font-medium text-brand-ink"
          >
            {tag}
            <button
              type="button"
              onClick={() => onChange(tags.filter((item) => item !== tag))}
              aria-label={`Remove ${tag}`}
              className="text-slate-500 hover:text-rose-600"
            >
              <X className="size-3" />
            </button>
          </span>
        ))}
        <input
          id="field-tags"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === ",") {
              event.preventDefault();
              add();
            } else if (event.key === "Backspace" && !value && tags.length)
              onChange(tags.slice(0, -1));
          }}
          onBlur={add}
          placeholder={tags.length ? "" : "Add a tag and press Enter"}
          className="min-w-[8rem] flex-1 bg-transparent px-1 py-0.5 text-sm outline-none"
        />
      </div>
    </div>
  );
}

/* --------------------------------------------------------------- Links -- */

/** Credential facts a writer can drop into an article. Each one is filled from
 * the live credentials list when the page is shown, so it never goes stale; a
 * sentence whose credential is hidden or expired is left out automatically. */
const FACTS: { token: string; label: string }[] = [
  { token: "sam_ids", label: "SAM.gov registration with UEI and CAGE" },
  { token: "uei", label: "UEI number" },
  { token: "cage", label: "CAGE code" },
  { token: "cslb", label: "California license (CSLB #)" },
  { token: "cslb_classes", label: "California license classes" },
  { token: "licensed_since", label: "Year first licensed" },
  { token: "license_states", label: "States licensed or registered" },
  { token: "license_state_count", label: "Number of licensed states" },
  { token: "training", label: "Safety training programs" },
  { token: "training_count", label: "Number of training programs" },
  { token: "mbe_name", label: "Minority Business Enterprise (MBE)" },
  { token: "epa", label: "EPA ID" },
  { token: "usdot", label: "USDOT number" },
  { token: "naics_primary", label: "Primary NAICS code" },
  { token: "naics_count", label: "Number of NAICS codes" },
  { token: "memberships", label: "Memberships" },
];

function FactPicker({ onPick, onClose }: { onPick: (token: string) => void; onClose: () => void }) {
  const { phrases } = useCredentials();
  const facts = FACTS.filter((fact) => phrases[fact.token]);
  return (
    <div className="mt-2 rounded-xl border border-slate-200 bg-white p-3 shadow-lg">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[0.8rem] text-slate-600">
          Insert a fact from your credentials. It updates on its own when a number or date changes,
          and the sentence is left out if that credential is hidden.
        </p>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
          aria-label="Close"
        >
          <X className="size-4" />
        </button>
      </div>
      <ul className="mt-2 grid max-h-64 gap-1 overflow-y-auto sm:grid-cols-2">
        {facts.map((fact) => (
          <li key={fact.token}>
            <button
              type="button"
              onClick={() => onPick(`{{${fact.token}}}`)}
              className="w-full rounded-lg border border-slate-200 px-2.5 py-2 text-left hover:border-brand"
            >
              <span className="block text-[0.78rem] font-medium text-slate-800">{fact.label}</span>
              <span className="mt-0.5 block truncate text-[0.74rem] text-slate-500">
                {phrases[fact.token]}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function LinkPicker({
  onPick,
  onClose,
}: {
  onPick: (href: string, label?: string) => void;
  onClose: () => void;
}) {
  const [url, setUrl] = useState("");
  const [query, setQuery] = useState("");
  const pages = [
    { path: "/contact", title: "Contact" },
    { path: "/why-choose-us", title: "Why Choose Us" },
    { path: "/about-us", title: "About" },
    { path: "/careers", title: "Careers" },
    ...SERVICE_LINKS,
  ].filter((page) => page.title.toLowerCase().includes(query.toLowerCase()));
  const valid = /^(https?:\/\/\S+|\/\S*|mailto:\S+|tel:\S+)$/.test(url.trim());
  return (
    <div className="mt-2 rounded-xl border border-slate-200 bg-white p-3 shadow-lg">
      <div className="flex gap-2">
        <input
          autoFocus
          value={url}
          onChange={(event) => setUrl(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && valid) onPick(url.trim());
            if (event.key === "Escape") onClose();
          }}
          placeholder="Paste a link (https://…) or pick an RAS page below"
          className={inputClass}
        />
        <Button size="sm" disabled={!valid} onClick={() => onPick(url.trim())}>
          Insert
        </Button>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg px-2 text-slate-400 hover:bg-slate-100"
          aria-label="Cancel"
        >
          <X className="size-4" />
        </button>
      </div>
      <input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Filter RAS pages…"
        className="mt-2 w-full border-b border-slate-100 px-1 pb-1.5 text-xs outline-none"
      />
      <div className="mt-1.5 flex max-h-40 flex-wrap gap-1.5 overflow-y-auto">
        {pages.map((page) => (
          <button
            key={page.path}
            type="button"
            onClick={() => onPick(page.path, page.title.toLowerCase())}
            className="rounded-full border border-slate-200 px-2.5 py-1 text-[0.76rem] text-slate-600 hover:border-brand hover:text-brand"
          >
            {page.title}
          </button>
        ))}
      </div>
    </div>
  );
}
