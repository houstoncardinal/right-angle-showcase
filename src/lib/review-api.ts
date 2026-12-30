/**
 * Server functions behind the client website review (/site-review) and
 * /admin › Launch readiness.
 *
 *   review/decisions        ReviewDecisions (one record, safe concurrent updates)
 *   review/feedback/<id>    ReviewFeedback (one record each)
 *   review/inventory        ReviewInventory (what the review page last found)
 *   review/shots/<id>       screenshot of a marked area (file), served at /media/review/<id>.jpg
 *   review-counter          feedback numbers (#1, #2…)
 *
 * The review page is reachable by link only and has no sign-in, so every
 * write is validated, size-limited, cleaned and rate-limited like the public
 * forms, and only accepted from this website.
 */
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import {
  FEEDBACK_KIND_IDS,
  FEEDBACK_STATUS_IDS,
  LIMITS,
  describeEdit,
  emptyDecisions,
  isPending,
  type ReviewContext,
  type ReviewDecisions,
  type ReviewFeedback,
  type ReviewInventory,
} from "@/data/site-review";
import { uid, unsafeKey } from "@/data/admin";
import { cleanLine, cleanText, guardSubmission, visibleError } from "./form-security";
import { scanUpload } from "./upload-security";
import { all, kv, nextNumber } from "./store";

const DECISIONS = "review/decisions";
const INVENTORY = "review/inventory";
const FEEDBACK = "review/feedback/";
const SHOTS = "review/shots/";
const SHOT_TYPES = new Set(["jpg", "png", "webp"]);

/** The stored file behind a feedback item's screenshot URL. */
const shotKey = (item: Pick<ReviewFeedback, "shot">) => {
  const id = item.shot?.match(/\/media\/review\/([a-z0-9]{6,40})\./)?.[1];
  return id ? `${SHOTS}${id}` : null;
};

/** Public writes: from this website only, and a generous hourly cap per visitor. */
async function guard(limit: number) {
  const store = await kv();
  const { getRequestHeader, getRequestIP } = await import("@tanstack/react-start/server");
  const blocked = await guardSubmission({
    store,
    header: (name) => getRequestHeader(name) ?? undefined,
    ip:
      getRequestHeader("x-nf-client-connection-ip") ?? getRequestIP({ xForwardedFor: true }) ?? "",
    form: "site-review",
    limit,
  });
  if (blocked) throw visibleError("Too many changes in the last hour. Please try again shortly.");
  return store;
}

const reviewer = z.string().trim().min(1).max(LIMITS.name);
const key = z
  .string()
  .min(1)
  .max(LIMITS.key)
  .refine((value) => !unsafeKey(value.trim()), "Invalid key");

/* ------------------------------------------------------- Page status -- */

/** An edit that asks for a change (questions don't) and isn't finished yet. */
const asksForChange = (item: ReviewFeedback) => item.kind !== "question" && isPending(item);

/**
 * Keeps a page's "Needs changes" in step with its edits. Once its last open
 * change is done, closed, withdrawn or deleted, the page goes back to "To
 * review" so the reviewer can approve it. Reopening an edit (`reopened`)
 * flags the page again. An approval is never overridden.
 */
async function syncPageStatus(path: string, by: string, reopened = false) {
  if (!path.startsWith("/")) return;
  const store = await kv();
  const [decisions, feedback] = await Promise.all([
    store.get<ReviewDecisions>(DECISIONS),
    all<ReviewFeedback>(FEEDBACK),
  ]);
  const open = feedback.some((item) => item.path === path && asksForChange(item));
  const mark = decisions?.pages?.[path];
  const clear = !open && mark?.status === "changes";
  const flag = open && reopened && !mark;
  if (!clear && !flag) return;
  await store.update<ReviewDecisions>(DECISIONS, (stored) => {
    const next = { ...emptyDecisions(), ...stored };
    if (clear && next.pages[path]?.status === "changes") delete next.pages[path];
    if (flag && !next.pages[path])
      next.pages[path] = { status: "changes", by, at: new Date().toISOString() };
    return next;
  });
}

/* --------------------------------------------------------------- Read -- */

/** An edit as reviewers see it: without the developer's private note. */
const forReviewers = ({ note: _note, ...item }: ReviewFeedback): ReviewFeedback => item;

async function readReview(withNotes: boolean) {
  const store = await kv();
  const [decisions, feedback, inventory] = await Promise.all([
    store.get<ReviewDecisions>(DECISIONS),
    all<ReviewFeedback>(FEEDBACK),
    store.get<ReviewInventory>(INVENTORY),
  ]);
  return {
    decisions: { ...emptyDecisions(), ...decisions },
    feedback: feedback
      .map((item) => (withNotes ? item : forReviewers(item)))
      .sort((a, b) => b.number - a.number),
    inventory,
    storage: store.mode,
  };
}

/** For the review page and review mode on the site. */
export const getReview = createServerFn({ method: "GET" }).handler(() => readReview(false));

/** For /admin › Launch readiness: includes the developer's private notes. */
export const getReviewAdmin = createServerFn({ method: "GET" }).handler(() => readReview(true));

/* ---------------------------------------------------------- Decisions -- */

const change = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("page"),
    key,
    status: z.enum(["approved", "changes"]).nullable(),
  }),
  z.object({
    type: z.literal("fact"),
    key,
    status: z.enum(["confirmed", "flagged"]).nullable(),
    category: z.string().max(40).default(""),
    value: z.string().max(LIMITS.quote).default(""),
    pages: z.number().int().min(0).max(1000).optional(),
  }),
  z.object({
    type: z.literal("item"),
    key,
    status: z.enum(["confirmed", "flagged"]).nullable(),
    path: z.string().max(LIMITS.key).default(""),
    text: z.string().max(LIMITS.quote).default(""),
  }),
  z.object({ type: z.literal("check"), key, status: z.enum(["done"]).nullable() }),
]);
export type ReviewChange = z.input<typeof change>;

/** Applies a batch of decisions (approve a page, confirm facts, tick checklist items). */
export const saveReviewDecisions = createServerFn({ method: "POST" })
  .validator(z.object({ reviewer, changes: z.array(change).min(1).max(LIMITS.batch) }))
  .handler(async ({ data }) => {
    const store = await guard(400);
    const by = cleanLine(data.reviewer, LIMITS.name);
    const at = new Date().toISOString();
    return store.update<ReviewDecisions>(DECISIONS, (stored) => {
      const next = { ...emptyDecisions(), ...stored };
      for (const item of data.changes) {
        const id = cleanLine(item.key, LIMITS.key);
        if (item.type === "page") {
          if (!id.startsWith("/")) continue;
          if (item.status) next.pages[id] = { status: item.status, by, at };
          else delete next.pages[id];
        } else if (item.type === "fact") {
          if (item.status)
            next.facts[id] = {
              status: item.status,
              by,
              at,
              category: cleanLine(item.category, 40),
              value: cleanLine(item.value, LIMITS.quote),
              ...(item.pages !== undefined ? { pages: item.pages } : {}),
            };
          else delete next.facts[id];
        } else if (item.type === "item") {
          if (item.status)
            next.items[id] = {
              status: item.status,
              by,
              at,
              path: cleanLine(item.path, LIMITS.key),
              text: cleanLine(item.text, LIMITS.quote),
            };
          else delete next.items[id];
        } else {
          if (item.status) next.checklist[id] = { status: "done", by, at };
          else delete next.checklist[id];
        }
      }
      // A ceiling so the record can't be inflated with junk keys.
      const size =
        Object.keys(next.pages).length +
        Object.keys(next.facts).length +
        Object.keys(next.items).length +
        Object.keys(next.checklist).length;
      if (size > 5000) throw visibleError("The review has reached its size limit.");
      return next;
    });
  });

/* ----------------------------------------------------------- Feedback -- */

export const addReviewFeedback = createServerFn({ method: "POST" })
  .validator(
    z.object({
      reviewer,
      path: z.string().min(1).max(LIMITS.key),
      kind: z.enum(FEEDBACK_KIND_IDS),
      quote: z.string().max(LIMITS.quote).default(""),
      body: z.string().trim().min(1).max(LIMITS.body),
      ref: z.string().max(LIMITS.key).default(""),
    }),
  )
  .handler(async ({ data }) => {
    const store = await guard(400);
    const count = (await store.keys(FEEDBACK)).length;
    if (count >= LIMITS.feedback) throw visibleError("The review has reached its feedback limit.");
    const path = cleanLine(data.path, LIMITS.key);
    const body = cleanText(data.body, LIMITS.body);
    if (!body) throw visibleError("Please describe the change or question.");
    const item: ReviewFeedback = {
      id: uid(),
      number: await nextNumber("review-counter", 0),
      path: path === "site" || path.startsWith("/") ? path : "site",
      kind: data.kind,
      quote: cleanText(data.quote, LIMITS.quote),
      body,
      ref: cleanLine(data.ref, LIMITS.key),
      by: cleanLine(data.reviewer, LIMITS.name),
      at: new Date().toISOString(),
      status: "open",
      response: "",
      resolvedBy: "",
      resolvedAt: "",
    };
    await store.set(`${FEEDBACK}${item.id}`, item);
    return item;
  });

const spot = z.object({
  device: z.enum(["desktop", "laptop", "tablet", "phone"]),
  width: z.number().int().min(200).max(4000),
  x: z.number().min(0).max(4000),
  y: z.number().min(0).max(200_000),
  w: z.number().min(1).max(4000),
  h: z.number().min(1).max(20_000),
});

const line = (max: number) =>
  z
    .string()
    .max(max * 4)
    .catch("")
    .transform((value) => cleanLine(value, max));
const context = z.object({
  url: line(400),
  pageTitle: line(160),
  section: line(80),
  sectionId: line(80),
  heading: line(160),
  element: z
    .enum([
      "heading",
      "text",
      "image",
      "button",
      "link",
      "list",
      "form",
      "table",
      "video",
      "map",
      "area",
    ])
    .catch("area"),
  text: z
    .string()
    .max(4000)
    .catch("")
    .transform((value) => cleanText(value, LIMITS.quote)),
  images: z
    .array(z.object({ src: line(300), alt: line(160) }))
    .max(4)
    .catch([]),
  links: z
    .array(z.object({ text: line(80), href: line(300) }))
    .max(6)
    .catch([]),
  selector: line(240),
  viewport: line(20),
  browser: line(60),
});

/** Checks the page context sent with an edit and adds its breadcrumb and summary. */
function readContext(raw: unknown, kind: ReviewFeedback["kind"], path: string) {
  if (typeof raw !== "string" || !raw || raw.length > 12_000) return undefined;
  try {
    const parsed = context.safeParse(JSON.parse(raw));
    if (!parsed.success) return undefined;
    const value = parsed.data;
    // Image previews are only kept for this site's own files (shown in admin).
    const ownFile = (src: string) => (/^\/(?!\/)/.test(src) ? src : "");
    const read: Omit<ReviewContext, "where" | "summary"> = {
      ...value,
      url: /^https?:\/\//.test(value.url) ? value.url : "",
      images: value.images.map((image) => ({ ...image, src: ownFile(image.src) })),
    };
    return { ...read, ...describeEdit(kind, read, path) } satisfies ReviewContext;
  } catch {
    return undefined;
  }
}

/**
 * An edit marked on the live page: the reviewer boxed an area, we captured
 * it, and they added a note. Sent as form data with the screenshot (when the
 * browser could capture one), which is scanned like any other upload.
 */
export const addReviewMarkup = createServerFn({ method: "POST" })
  .validator((input: unknown) => {
    if (!(input instanceof FormData)) throw new Error("Expected form data");
    return input;
  })
  .handler(async ({ data: form }) => {
    const fields = z
      .object({
        reviewer,
        path: z.string().min(1).max(LIMITS.key),
        body: z.string().trim().min(1).max(LIMITS.body),
        spot: z.string().max(400),
        kind: z.enum(FEEDBACK_KIND_IDS).catch("change"),
        source: z.enum(["review", "site"]).catch("review"),
      })
      .safeParse({
        reviewer: form.get("reviewer"),
        path: form.get("path"),
        body: form.get("body"),
        spot: form.get("spot"),
        kind: form.get("kind"),
        source: form.get("source"),
      });
    if (!fields.success) throw visibleError("Please add a note about this area.");
    let where: z.infer<typeof spot> | undefined;
    try {
      const parsed = spot.safeParse(JSON.parse(fields.data.spot));
      if (parsed.success) where = parsed.data;
    } catch {
      /* the note still goes through without a location */
    }

    const store = await guard(400);
    const count = (await store.keys(FEEDBACK)).length;
    if (count >= LIMITS.feedback) throw visibleError("The review has reached its feedback limit.");
    const path = cleanLine(fields.data.path, LIMITS.key);
    const body = cleanText(fields.data.body, LIMITS.body);
    if (!body) throw visibleError("Please add a note about this area.");

    const pageContext = readContext(form.get("context"), fields.data.kind, path);

    const id = uid();
    let shot: string | undefined;
    const file = form.get("shot");
    if (file instanceof File && file.size > 0) {
      const bytes = await file.arrayBuffer();
      const scan = await scanUpload(
        { name: "edit.jpg", size: file.size, data: bytes },
        { min: 100, max: LIMITS.shot },
      );
      if (scan.ok && SHOT_TYPES.has(scan.type)) {
        await store.setFile(`${SHOTS}${id}`, bytes, { type: scan.mime });
        shot = `/media/review/${id}.${scan.type}`;
      }
    }

    const item: ReviewFeedback = {
      id,
      number: await nextNumber("review-counter", 0),
      path: path === "site" || path.startsWith("/") ? path : "site",
      kind: fields.data.kind,
      quote: pageContext?.text ?? "",
      body,
      ref: "",
      by: cleanLine(fields.data.reviewer, LIMITS.name),
      at: new Date().toISOString(),
      status: "open",
      response: "",
      resolvedBy: "",
      resolvedAt: "",
      ...(shot ? { shot } : {}),
      ...(where ? { spot: where } : {}),
      ...(fields.data.source === "site" ? { source: "site" as const } : {}),
      ...(pageContext ? { context: pageContext } : {}),
    };
    await store.set(`${FEEDBACK}${item.id}`, item);
    return item;
  });

/** Reviewers can withdraw their own open feedback. */
export const withdrawReviewFeedback = createServerFn({ method: "POST" })
  .validator(z.object({ id: z.string().min(1).max(64), reviewer }))
  .handler(async ({ data }) => {
    const store = await guard(400);
    const item = await store.get<ReviewFeedback>(`${FEEDBACK}${data.id}`);
    if (!item) return { ok: true };
    if (item.status !== "open" || item.by !== cleanLine(data.reviewer, LIMITS.name))
      throw visibleError("Only open feedback you added can be withdrawn.");
    const file = shotKey(item);
    await Promise.all([store.remove(`${FEEDBACK}${data.id}`), file ? store.remove(file) : null]);
    await syncPageStatus(item.path, item.by);
    return { ok: true };
  });

/** Reviewers can rewrite their own open edit (the note and what kind it is). */
export const editReviewFeedback = createServerFn({ method: "POST" })
  .validator(
    z.object({
      id: z.string().min(1).max(64),
      reviewer,
      kind: z.enum(FEEDBACK_KIND_IDS),
      body: z.string().trim().min(1).max(LIMITS.body),
    }),
  )
  .handler(async ({ data }) => {
    const store = await guard(400);
    const id = `${FEEDBACK}${data.id}`;
    const body = cleanText(data.body, LIMITS.body);
    if (!body) throw visibleError("Please add a note.");
    const by = cleanLine(data.reviewer, LIMITS.name);
    const next = await store.update<ReviewFeedback>(id, (item) => {
      if (!item) throw visibleError("That edit was removed.");
      if (item.status !== "open" || item.by !== by)
        throw visibleError("Only open edits you added can be changed.");
      const context = item.context
        ? { ...item.context, ...describeEdit(data.kind, item.context, item.path) }
        : undefined;
      return { ...item, kind: data.kind, body, ...(context ? { context } : {}) };
    });
    await syncPageStatus(next.path, by);
    return forReviewers(next);
  });

/**
 * Marks an edit done, or reopens it, from review mode on the site (anyone
 * reviewing can; the name is recorded). The team does the same from /admin.
 */
export const setReviewFeedbackStatus = createServerFn({ method: "POST" })
  .validator(
    z.object({ id: z.string().min(1).max(64), reviewer, status: z.enum(["open", "resolved"]) }),
  )
  .handler(async ({ data }) => {
    const store = await guard(400);
    const by = cleanLine(data.reviewer, LIMITS.name);
    let reopened = false;
    const next = await store.update<ReviewFeedback>(`${FEEDBACK}${data.id}`, (item) => {
      if (!item) throw visibleError("That edit was removed.");
      reopened = !isPending(item) && data.status === "open";
      const at = new Date().toISOString();
      return {
        ...item,
        status: data.status,
        resolvedBy: data.status === "open" ? "" : by,
        resolvedAt: data.status === "open" ? "" : at,
        log: [...(item.log ?? []), { status: data.status, by, at }].slice(-50),
      };
    });
    await syncPageStatus(next.path, by, reopened);
    return forReviewers(next);
  });

/* ---------------------------------------------------------- Inventory -- */

export const saveReviewInventory = createServerFn({ method: "POST" })
  .validator(
    z.object({
      pages: z
        .array(
          z.object({
            path: z.string().max(LIMITS.key),
            title: z.string().max(200),
            facts: z.number().int().min(0).max(5000),
            items: z.number().int().min(0).max(500),
          }),
        )
        .max(500),
      facts: z.number().int().min(0).max(20000),
      items: z.number().int().min(0).max(5000),
    }),
  )
  .handler(async ({ data }) => {
    const store = await guard(120);
    const inventory: ReviewInventory = {
      at: new Date().toISOString(),
      pages: data.pages
        .filter((page) => page.path.startsWith("/"))
        .map((page) => ({ ...page, title: cleanLine(page.title, 200) })),
      facts: data.facts,
      items: data.items,
    };
    await store.set(INVENTORY, inventory);
    return { ok: true };
  });

/* -------------------------------------------------------------- Admin -- */

/**
 * The developer sets an edit's status (open, in progress, done, closed),
 * with an optional reply to the reviewer and a private note. Each change is
 * logged with who made it and when.
 */
export const updateReviewFeedback = createServerFn({ method: "POST" })
  .validator(
    z.object({
      id: z.string().min(1).max(64),
      status: z.enum(FEEDBACK_STATUS_IDS).optional(),
      response: z.string().max(LIMITS.body).optional(),
      note: z.string().max(LIMITS.body).optional(),
      by: z.string().max(LIMITS.name).default("RAS team"),
    }),
  )
  .handler(async ({ data }) => {
    const store = await kv();
    const by = cleanLine(data.by, LIMITS.name) || "RAS team";
    const now = new Date().toISOString();
    let reopened = false;
    const next = await store.update<ReviewFeedback>(`${FEEDBACK}${data.id}`, (item) => {
      if (!item) throw visibleError("That edit was removed.");
      const status = data.status ?? item.status;
      reopened = !isPending(item) && isPending({ status });
      const changed = status !== item.status;
      const done = status === "resolved" || status === "dismissed";
      return {
        ...item,
        status,
        response:
          data.response !== undefined ? cleanText(data.response, LIMITS.body) : item.response,
        ...(data.note !== undefined ? { note: cleanText(data.note, LIMITS.body) } : {}),
        resolvedBy: done ? (changed ? by : item.resolvedBy || by) : "",
        resolvedAt: done ? (changed ? now : item.resolvedAt || now) : "",
        log: changed ? [...(item.log ?? []), { status, by, at: now }].slice(-50) : (item.log ?? []),
      };
    });
    await syncPageStatus(next.path, by, reopened);
    return next;
  });

export const deleteReviewFeedback = createServerFn({ method: "POST" })
  .validator(z.object({ id: z.string().min(1).max(64) }))
  .handler(async ({ data }) => {
    const store = await kv();
    const item = await store.get<ReviewFeedback>(`${FEEDBACK}${data.id}`);
    const file = item ? shotKey(item) : null;
    await Promise.all([store.remove(`${FEEDBACK}${data.id}`), file ? store.remove(file) : null]);
    if (item) await syncPageStatus(item.path, "RAS team");
    return { ok: true };
  });

/**
 * The team sets a page's review status directly: approved, needs changes,
 * or back to "to review" (null).
 */
export const setReviewPageStatus = createServerFn({ method: "POST" })
  .validator(
    z.object({
      paths: z.array(key).min(1).max(500),
      status: z.enum(["approved", "changes"]).nullable(),
      by: z.string().max(LIMITS.name).default("RAS team"),
    }),
  )
  .handler(async ({ data }) => {
    const store = await kv();
    const by = cleanLine(data.by, LIMITS.name) || "RAS team";
    const at = new Date().toISOString();
    const next = await store.update<ReviewDecisions>(DECISIONS, (stored) => {
      const decisions = { ...emptyDecisions(), ...stored };
      for (const raw of data.paths) {
        const path = cleanLine(raw, LIMITS.key);
        if (!path.startsWith("/")) continue;
        if (data.status) decisions.pages[path] = { status: data.status, by, at };
        else delete decisions.pages[path];
      }
      return decisions;
    });
    return next;
  });

/** Starts the review over: clears every decision, all feedback and screenshots. */
export const resetReview = createServerFn({ method: "POST" })
  .validator(z.object({ confirm: z.literal("RESET") }))
  .handler(async () => {
    const store = await kv();
    const keys = [...(await store.keys(FEEDBACK)), ...(await store.keys(SHOTS))];
    await Promise.all([
      ...keys.map((item) => store.remove(item)),
      store.remove(DECISIONS),
      store.remove("review-counter"),
    ]);
    return { ok: true };
  });
