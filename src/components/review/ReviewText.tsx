/**
 * A page's words as a proofreading document: headings, paragraphs and lists
 * typeset like the page, buttons and links grouped as chips, form labels
 * folded into one box. Select any words (or use a line's Comment button) to
 * suggest an edit; "Check writing" underlines likely typos.
 */
import {
  Check,
  ClipboardCopy,
  Image as ImageIcon,
  MessageSquarePlus,
  Search,
  SpellCheck,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { feedbackRef, type ReviewFeedback, isPending } from "@/data/site-review";
import { cn } from "@/lib/utils";
import { FLAG_TONE, flagLabel, sectionsToText } from "./ReviewParts";
import { highlightParts, type Block, type FlagCategory, type Section } from "./review-extract";
import { KindPill } from "./review-kinds";

/* ------------------------------------------------------------ Proofing -- */

type Issue = { start: number; end: number; message: string };

const SMALL_WORDS = new Set(["that", "had", "is", "do", "very", "really"]);

/** Likely writing mistakes in one block of text. Deliberately conservative. */
export function proofIssues(text: string, type?: Block["type"]): Issue[] {
  const issues: Issue[] = [];
  const add = (start: number, end: number, message: string) => {
    if (!issues.some((issue) => start < issue.end && end > issue.start))
      issues.push({ start, end, message });
  };
  for (const match of text.matchAll(/\b([A-Za-z]{2,})\s+\1\b/gi)) {
    if (SMALL_WORDS.has(match[1]!.toLowerCase()) && match[0].includes("that that")) continue;
    add(match.index!, match.index! + match[0].length, `Repeated word: “${match[1]}”`);
  }
  for (const match of text.matchAll(/[a-z]{2,}[.!?;,][A-Z][a-z]/g))
    add(match.index!, match.index! + match[0].length, "Missing space after punctuation");
  for (const match of text.matchAll(/\s+[,.;:!?](?=\s|$)/g))
    add(match.index!, match.index! + match[0].length, "Space before punctuation");
  for (const match of text.matchAll(/([,;:!?])\1+|(?<!\.)\.\.(?!\.)/g))
    add(match.index!, match.index! + match[0].length, "Doubled punctuation");
  for (const match of text.matchAll(
    /\b(teh|recieve|seperate|occured|accomodate|untill|wich|thier|enviroment|maintainance|goverment|managment|reccomend|definately|existance|independant|occurence|responsability|garantee|calender|neccessary|sucess|refered|commited|begining|beleive|truely|publically|wierd|acheive|adress)\b/gi,
  ))
    add(match.index!, match.index! + match[0].length, `Possible misspelling: “${match[0]}”`);
  const open = (text.match(/\(/g) ?? []).length;
  const close = (text.match(/\)/g) ?? []).length;
  if (open !== close) {
    const at = text.lastIndexOf(open > close ? "(" : ")");
    add(at, at + 1, "Unmatched bracket");
  }
  if (
    (type === "p" || type === "li") &&
    /^[a-z]/.test(text) &&
    !/^(e\.g\.|i\.e\.|www\.|ras\b)/i.test(text)
  )
    add(0, Math.min(text.length, text.search(/\s|$/)), "Starts with a lowercase letter");
  return issues.sort((a, b) => a.start - b.start);
}

/* --------------------------------------------------------- Inline marks -- */

type Range = { start: number; end: number; className: string; title?: string; rank: number };

function MarkedText({
  text,
  query,
  details,
  proof,
  type,
}: {
  text: string;
  query: string;
  details: boolean;
  proof: boolean;
  type: Block["type"];
}) {
  const ranges: Range[] = [];
  if (query) {
    const lower = text.toLowerCase();
    const needle = query.toLowerCase();
    for (let at = lower.indexOf(needle); at >= 0; at = lower.indexOf(needle, at + needle.length))
      ranges.push({
        start: at,
        end: at + needle.length,
        className: "rounded-sm bg-yellow-200 text-slate-900",
        rank: 3,
      });
  }
  if (proof)
    for (const issue of proofIssues(text, type))
      ranges.push({
        start: issue.start,
        end: issue.end,
        className:
          "underline decoration-safety-red decoration-wavy decoration-[1.5px] underline-offset-4 bg-rose-50",
        title: issue.message,
        rank: 2,
      });
  if (details) {
    let at = 0;
    for (const part of highlightParts(text)) {
      if (part.category)
        ranges.push({
          start: at,
          end: at + part.text.length,
          className: cn(
            "rounded px-0.5 ring-1 ring-inset",
            FLAG_TONE[part.category as FlagCategory],
          ),
          title: `Double-check: ${flagLabel(part.category as FlagCategory)}`,
          rank: 1,
        });
      at += part.text.length;
    }
  }
  if (!ranges.length) return <>{text}</>;
  const cuts = [
    ...new Set([0, text.length, ...ranges.flatMap((range) => [range.start, range.end])]),
  ]
    .filter((cut) => cut >= 0 && cut <= text.length)
    .sort((a, b) => a - b);
  const out: ReactNode[] = [];
  for (let index = 0; index < cuts.length - 1; index += 1) {
    const start = cuts[index]!;
    const end = cuts[index + 1]!;
    const piece = text.slice(start, end);
    const top = ranges
      .filter((range) => range.start <= start && range.end >= end)
      .sort((a, b) => b.rank - a.rank)[0];
    out.push(
      top ? (
        <mark
          key={start}
          title={top.title}
          data-proof={top.rank === 2 ? "" : undefined}
          className={cn("text-inherit", top.className)}
        >
          {piece}
        </mark>
      ) : (
        <span key={start}>{piece}</span>
      ),
    );
  }
  return <>{out}</>;
}

/* -------------------------------------------------------------- Groups -- */

type Run =
  | { kind: "single"; block: Block; index: number }
  | { kind: "list"; blocks: { block: Block; index: number }[] }
  | { kind: "actions"; blocks: { block: Block; index: number }[] }
  | { kind: "form"; blocks: { block: Block; index: number }[] }
  | { kind: "table"; blocks: { block: Block; index: number }[] };

const RUN_OF: Partial<Record<Block["type"], Exclude<Run["kind"], "single">>> = {
  li: "list",
  button: "actions",
  link: "actions",
  label: "form",
  field: "form",
  options: "form",
  cell: "table",
};

function toRuns(blocks: Block[]): Run[] {
  const runs: Run[] = [];
  blocks.forEach((block, index) => {
    const kind = RUN_OF[block.type];
    const last = runs.at(-1);
    if (!kind) runs.push({ kind: "single", block, index });
    else if (last && last.kind === kind) last.blocks.push({ block, index });
    else runs.push({ kind, blocks: [{ block, index }] } as Run);
  });
  return runs;
}

const SINGLE_STYLE: Partial<Record<Block["type"], string>> = {
  h1: "font-display text-[2rem] font-bold uppercase leading-[1.05] text-brand-ink sm:text-[2.3rem]",
  h2: "mt-2 font-display text-[1.45rem] font-bold uppercase leading-tight text-brand-ink",
  h3: "font-display text-[1.15rem] font-semibold uppercase leading-snug text-brand-ink",
  h4: "font-semibold text-brand-ink",
  p: "text-[1rem] leading-[1.75] text-slate-700",
  text: "text-[1rem] leading-[1.7] text-slate-700",
  quote: "border-l-4 border-mist pl-4 text-[1.02rem] italic leading-relaxed text-slate-700",
  caption: "text-sm italic text-slate-500",
};

/* ------------------------------------------------------------ Document -- */

export function TextDocument({
  sections,
  feedback,
  onComment,
  query: outsideQuery,
  toolbar = true,
}: {
  sections: Section[];
  feedback: ReviewFeedback[];
  onComment: (quote: string) => void;
  /** A search coming from the sidebar. */
  query?: string | undefined;
  toolbar?: boolean;
}) {
  const [find, setFind] = useState(outsideQuery ?? "");
  const [details, setDetails] = useState(false);
  const [proof, setProof] = useState(true);
  const [copied, setCopied] = useState(false);
  const paper = useRef<HTMLDivElement>(null);
  const [selection, setSelection] = useState<{ text: string; x: number; y: number } | null>(null);
  useEffect(() => setFind(outsideQuery ?? ""), [outsideQuery]);
  const query = find.trim();

  const stats = useMemo(() => {
    let matches = 0;
    let issues = 0;
    for (const section of sections)
      for (const block of section.blocks) {
        if (block.type === "image") continue;
        if (query) matches += block.text.toLowerCase().split(query.toLowerCase()).length - 1;
        issues += proofIssues(block.text, block.type).length;
      }
    return { matches, issues };
  }, [sections, query]);

  // Select words → "Suggest an edit" appears next to them.
  useEffect(() => {
    const clear = () => setSelection(null);
    window.addEventListener("scroll", clear, { passive: true });
    return () => window.removeEventListener("scroll", clear);
  }, []);
  const onMouseUp = () => {
    const picked = window.getSelection();
    const text = picked?.toString().replace(/\s+/g, " ").trim() ?? "";
    if (!picked || text.length < 2 || !paper.current?.contains(picked.anchorNode)) {
      setSelection(null);
      return;
    }
    const rect = picked.getRangeAt(0).getBoundingClientRect();
    setSelection({ text: text.slice(0, 600), x: rect.left + rect.width / 2, y: rect.top });
  };

  const jumpToIssue = () => {
    const marks = Array.from(paper.current?.querySelectorAll("[data-proof]") ?? []);
    const next =
      marks.find((mark) => mark.getBoundingClientRect().top > 140) ??
      (marks[0] as Element | undefined);
    next?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  return (
    <div className="space-y-4">
      {toolbar ? (
        <div className="sticky top-[4.25rem] z-20 flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white/95 px-3 py-2.5 shadow-[0_8px_24px_-18px_rgb(15_23_42/0.35)] backdrop-blur">
          <label className="relative min-w-0 flex-1 basis-56">
            <span className="sr-only">Find on this page</span>
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <input
              value={find}
              onChange={(event) => setFind(event.target.value)}
              placeholder="Find a word or phrase…"
              className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-20 text-sm outline-none focus:border-brand focus:bg-white focus:ring-4 focus:ring-brand/10"
            />
            {query ? (
              <span className="absolute right-2 top-1/2 flex -translate-y-1/2 items-center gap-1 text-xs text-slate-500">
                {stats.matches} found
                <button
                  type="button"
                  onClick={() => setFind("")}
                  className="grid size-6 place-items-center rounded text-slate-400 hover:bg-slate-100"
                  aria-label="Clear"
                >
                  <X className="size-3.5" />
                </button>
              </span>
            ) : null}
          </label>
          <ToggleChip on={proof} onClick={() => setProof(!proof)}>
            <SpellCheck className="size-4" /> Check writing
            {proof ? (
              <span
                className={cn(
                  "rounded-full px-1.5 text-[0.7rem] font-bold",
                  stats.issues ? "bg-safety-red text-white" : "bg-emerald-500 text-white",
                )}
              >
                {stats.issues || <Check className="inline size-3" strokeWidth={3} />}
              </span>
            ) : null}
          </ToggleChip>
          {proof && stats.issues ? (
            <button
              type="button"
              onClick={jumpToIssue}
              className="rounded-lg px-2 py-1.5 text-sm font-semibold text-safety-red hover:bg-rose-50"
            >
              Next issue
            </button>
          ) : null}
          <ToggleChip on={details} onClick={() => setDetails(!details)}>
            Highlight numbers &amp; facts
          </ToggleChip>
          <button
            type="button"
            onClick={() => {
              void navigator.clipboard.writeText(sectionsToText(sections));
              setCopied(true);
              setTimeout(() => setCopied(false), 1600);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-semibold text-slate-600 hover:bg-slate-100"
          >
            <ClipboardCopy className="size-4" /> {copied ? "Copied" : "Copy all"}
          </button>
        </div>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[12.5rem_minmax(0,1fr)]">
        {/* Outline */}
        <nav aria-label="Sections" className="hidden xl:block">
          <div className="sticky top-[8.5rem] space-y-0.5">
            <p className="px-2 pb-1 text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-slate-400">
              Sections
            </p>
            {sections.map((section, index) => {
              const notes = feedback.filter(
                (item) =>
                  isPending(item) && section.blocks.some((block) => block.text === item.quote),
              ).length;
              return (
                <a
                  key={index}
                  href={`#text-section-${index}`}
                  className="flex items-center gap-2 rounded-md px-2 py-1.5 text-[0.82rem] text-slate-600 hover:bg-white hover:text-brand-ink"
                >
                  <span className="truncate">{section.label}</span>
                  {notes ? (
                    <span className="ml-auto rounded-full bg-safety-red px-1.5 text-[0.68rem] font-bold text-white">
                      {notes}
                    </span>
                  ) : null}
                </a>
              );
            })}
          </div>
        </nav>

        {/* Paper */}
        <div
          ref={paper}
          onMouseUp={onMouseUp}
          className="min-w-0 rounded-2xl bg-white px-5 py-8 shadow-[0_1px_2px_rgb(15_23_42/0.05),0_24px_48px_-36px_rgb(15_23_42/0.35)] ring-1 ring-slate-200 sm:px-10 sm:py-10 lg:px-14"
        >
          <div className="mx-auto max-w-[46rem] space-y-10">
            {sections.map((section, index) => (
              <section key={index} id={`text-section-${index}`} className="scroll-mt-40">
                <div className="mb-4 flex items-center gap-3">
                  <span className="text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-slate-400">
                    {section.label}
                  </span>
                  <span className="h-px flex-1 bg-slate-100" />
                </div>
                <div className="space-y-3.5">
                  {toRuns(section.blocks).map((run, runIndex) => (
                    <RunView
                      key={runIndex}
                      run={run}
                      feedback={feedback}
                      onComment={onComment}
                      marks={{ query, details, proof }}
                    />
                  ))}
                </div>
              </section>
            ))}
          </div>
        </div>
      </div>

      {selection ? (
        <button
          type="button"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => {
            onComment(selection.text);
            setSelection(null);
            window.getSelection()?.removeAllRanges();
          }}
          className="fixed z-[80] inline-flex -translate-x-1/2 -translate-y-full items-center gap-1.5 rounded-lg bg-navy-deep px-3 py-2 text-[0.8rem] font-semibold text-white shadow-xl animate-in fade-in zoom-in-95"
          style={{ left: selection.x, top: selection.y - 8 }}
        >
          <MessageSquarePlus className="size-4" /> Suggest an edit
        </button>
      ) : null}
    </div>
  );
}

function ToggleChip({
  on,
  onClick,
  children,
}: {
  on: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-sm font-semibold transition-colors",
        on
          ? "border-brand/30 bg-mist-soft text-brand-ink"
          : "border-slate-200 text-slate-500 hover:text-brand-ink",
      )}
    >
      {children}
    </button>
  );
}

/* ------------------------------------------------------------- Runs -- */

type Marks = { query: string; details: boolean; proof: boolean };

function RunView({
  run,
  feedback,
  onComment,
  marks,
}: {
  run: Run;
  feedback: ReviewFeedback[];
  onComment: (quote: string) => void;
  marks: Marks;
}) {
  if (run.kind === "single") {
    const { block } = run;
    if (block.type === "image")
      return (
        <Line block={block} feedback={feedback} onComment={onComment}>
          <span className="inline-flex items-center gap-2 rounded-lg bg-slate-50 px-2.5 py-1.5 text-sm text-slate-500 ring-1 ring-inset ring-slate-200">
            <ImageIcon className="size-4 shrink-0" />
            <span className="italic">{block.text || "Image"}</span>
          </span>
        </Line>
      );
    return (
      <Line block={block} feedback={feedback} onComment={onComment}>
        <div
          className={cn(SINGLE_STYLE[block.type] ?? SINGLE_STYLE.p, block.srOnly && "opacity-60")}
        >
          <MarkedText text={block.text} type={block.type} {...marks} />
          {block.srOnly ? <SrTag /> : null}
        </div>
      </Line>
    );
  }
  if (run.kind === "list")
    return (
      <ul className="space-y-1.5 pl-1">
        {run.blocks.map(({ block, index }) => (
          <Line key={index} block={block} feedback={feedback} onComment={onComment}>
            <div className="flex gap-3 text-[1rem] leading-[1.65] text-slate-700">
              <span className="mt-[0.7em] size-1.5 shrink-0 rounded-full bg-brand/50" />
              <span className="min-w-0">
                <MarkedText text={block.text} type={block.type} {...marks} />
              </span>
            </div>
          </Line>
        ))}
      </ul>
    );
  if (run.kind === "actions")
    return (
      <div className="flex flex-wrap gap-2 py-1">
        {run.blocks.map(({ block, index }) => (
          <Chip key={index} block={block} feedback={feedback} onComment={onComment}>
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[0.8rem]",
                block.type === "button"
                  ? "bg-brand font-display font-semibold uppercase tracking-[0.08em] text-white"
                  : "bg-mist-soft font-medium text-brand underline decoration-brand/30 underline-offset-2",
              )}
              title={block.href ? `Goes to ${block.href}` : undefined}
            >
              <MarkedText text={block.text} type={block.type} {...marks} />
            </span>
          </Chip>
        ))}
      </div>
    );
  if (run.kind === "table")
    return (
      <div className="flex flex-wrap gap-1.5 rounded-lg bg-slate-50 p-2.5 ring-1 ring-inset ring-slate-200">
        {run.blocks.map(({ block, index }) => (
          <Chip key={index} block={block} feedback={feedback} onComment={onComment}>
            <span className="rounded bg-white px-2 py-1 text-sm text-slate-700 ring-1 ring-inset ring-slate-200">
              <MarkedText text={block.text} type={block.type} {...marks} />
            </span>
          </Chip>
        ))}
      </div>
    );
  // Form labels, fields and choices: one compact box.
  return (
    <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-3.5">
      <p className="mb-2 text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-slate-400">
        Form
      </p>
      <div className="flex flex-wrap gap-x-4 gap-y-1.5">
        {run.blocks.map(({ block, index }) => (
          <Chip key={index} block={block} feedback={feedback} onComment={onComment}>
            <span
              className={cn(
                "text-sm",
                block.type === "label" ? "font-semibold text-slate-800" : "text-slate-500",
              )}
            >
              <MarkedText text={block.text} type={block.type} {...marks} />
            </span>
          </Chip>
        ))}
      </div>
    </div>
  );
}

const SrTag = () => (
  <span className="ml-2 rounded bg-slate-100 px-1.5 py-0.5 align-middle font-sans text-[0.65rem] font-semibold normal-case tracking-normal text-slate-500 not-italic">
    screen readers only
  </span>
);

/** A block with a hover Comment button and its notes underneath. */
function Line({
  block,
  feedback,
  onComment,
  children,
}: {
  block: Block;
  feedback: ReviewFeedback[];
  onComment: (quote: string) => void;
  children: ReactNode;
}) {
  const notes = feedback.filter((item) => item.quote === block.text);
  return (
    <div className="group/line relative -mx-3 rounded-lg px-3 py-0.5 transition-colors hover:bg-slate-50/80">
      {children}
      <button
        type="button"
        onClick={() => onComment(block.text)}
        className="absolute -right-1 top-0.5 inline-flex items-center gap-1 rounded-md bg-white px-2 py-1 text-[0.72rem] font-semibold text-brand opacity-0 shadow-sm ring-1 ring-slate-200 transition hover:bg-mist-soft focus:opacity-100 group-hover/line:opacity-100 max-sm:static max-sm:mt-1 max-sm:opacity-100 max-sm:shadow-none max-sm:ring-0 max-sm:px-0"
        aria-label={`Suggest an edit to: ${block.text.slice(0, 60)}`}
      >
        <MessageSquarePlus className="size-3.5" /> Comment
      </button>
      <Notes notes={notes} />
    </div>
  );
}

/** Compact version of Line for chips (buttons, links, form labels). */
function Chip({
  block,
  feedback,
  onComment,
  children,
}: {
  block: Block;
  feedback: ReviewFeedback[];
  onComment: (quote: string) => void;
  children: ReactNode;
}) {
  const notes = feedback.filter((item) => item.quote === block.text);
  return (
    <span className="group/chip relative inline-flex flex-col">
      <button
        type="button"
        onClick={() => onComment(block.text)}
        className={cn(
          "rounded-md text-left outline-offset-2 transition hover:ring-2 hover:ring-brand/25",
          notes.some((item) => isPending(item)) && "ring-2 ring-safety-red/60",
        )}
        title="Suggest an edit"
      >
        {children}
      </button>
      {notes.length ? (
        <span className="mt-1 text-[0.7rem] font-semibold text-safety-red">
          {notes.map((item) => feedbackRef(item.number)).join(" ")}
        </span>
      ) : null}
    </span>
  );
}

function Notes({ notes }: { notes: ReviewFeedback[] }) {
  if (!notes.length) return null;
  return (
    <div className="mt-2 space-y-1.5 font-sans text-[0.85rem] normal-case not-italic tracking-normal">
      {notes.map((item) => (
        <div
          key={item.id}
          className={cn(
            "flex flex-wrap items-start gap-2 rounded-lg px-3 py-2",
            isPending(item) ? "bg-rose-50/70 ring-1 ring-inset ring-rose-100" : "bg-emerald-50",
          )}
        >
          <span className="font-semibold text-slate-500">{feedbackRef(item.number)}</span>
          <KindPill kind={item.kind} />
          <span className="min-w-0 flex-1 text-slate-800">
            <span className="font-semibold">{item.by}:</span> {item.body}
            {!isPending(item) ? (
              <span className="block text-[0.8rem] text-emerald-800">
                ✓ {item.status === "resolved" ? "Resolved" : "Closed"} by RAS
                {item.response ? `: ${item.response}` : ""}
              </span>
            ) : null}
          </span>
        </div>
      ))}
    </div>
  );
}
