/**
 * Shared review state for /site-review: decisions and feedback are saved on
 * the server (and collected in /admin › Launch readiness), updated instantly on
 * screen, and refreshed every few seconds so several reviewers stay in sync.
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import {
  LIMITS,
  emptyDecisions,
  type FeedbackKind,
  type ReviewContext as EditContext,
  type ReviewDecisions,
  type ReviewFeedback,
  type ReviewSpot,
  feedbackKind,
  feedbackRef,
} from "@/data/site-review";
import { notifyByEmail } from "@/lib/notify";
import {
  addReviewFeedback,
  addReviewMarkup,
  getReview,
  saveReviewDecisions,
  withdrawReviewFeedback,
  type ReviewChange,
} from "@/lib/review-api";

export type ReviewData = Awaited<ReturnType<typeof getReview>>;
const KEY = ["site-review"] as const;
export const NAME_KEY = "ras-review-name";

/** Applies decisions locally, exactly as the server will. */
function apply(decisions: ReviewDecisions, changes: ReviewChange[], by: string) {
  const next: ReviewDecisions = {
    pages: { ...decisions.pages },
    facts: { ...decisions.facts },
    items: { ...decisions.items },
    checklist: { ...decisions.checklist },
  };
  const at = new Date().toISOString();
  for (const change of changes) {
    if (change.type === "page") {
      if (change.status) next.pages[change.key] = { status: change.status, by, at };
      else delete next.pages[change.key];
    } else if (change.type === "fact") {
      if (change.status)
        next.facts[change.key] = {
          status: change.status,
          by,
          at,
          category: change.category ?? "",
          value: change.value ?? "",
        };
      else delete next.facts[change.key];
    } else if (change.type === "item") {
      if (change.status)
        next.items[change.key] = {
          status: change.status,
          by,
          at,
          path: change.path ?? "",
          text: change.text ?? "",
        };
      else delete next.items[change.key];
    } else if (change.status) next.checklist[change.key] = { status: "done", by, at };
    else delete next.checklist[change.key];
  }
  return next;
}

export type NewFeedback = {
  path: string;
  kind: FeedbackKind;
  quote?: string;
  body: string;
  ref?: string;
};

export type MarkupInput = {
  path: string;
  kind: FeedbackKind;
  body: string;
  spot: ReviewSpot;
  shot: Blob | null;
  context?: Omit<EditContext, "where" | "summary"> | null;
};

type ReviewContextValue = {
  data: ReviewData | undefined;
  /** When the shared review was last fetched (ms). */
  syncedAt: number;
  decisions: ReviewDecisions;
  feedback: ReviewFeedback[];
  loading: boolean;
  error: string | null;
  saving: boolean;
  reviewer: string;
  setReviewer: (name: string) => void;
  /** Asks for the reviewer's name first if we don't have it yet. */
  withName: (run: (name: string) => void, cancel?: () => void) => void;
  decide: (changes: ReviewChange[]) => void;
  /** `name` saves the reviewer's name at the same time (asked for in the composer). */
  addFeedback: (input: NewFeedback, name?: string) => Promise<ReviewFeedback | null>;
  /** An edit marked on the live page: a note, where it is, and a screenshot when we have one. */
  addMarkup: (input: MarkupInput, name?: string) => Promise<ReviewFeedback | null>;
  withdraw: (id: string) => void;
  namePrompt: boolean;
  changeName: () => void;
  closeNamePrompt: (name: string | null) => void;
};

const ReviewContext = createContext<ReviewContextValue | null>(null);

export function useReview() {
  const value = useContext(ReviewContext);
  if (!value) throw new Error("useReview must be used inside <ReviewProvider>");
  return value;
}

const message = (error: unknown) =>
  (error instanceof Error ? error.message : String(error)).replace(/^RAS: /, "");

export function ReviewProvider({ children }: { children: ReactNode }) {
  const client = useQueryClient();
  const query = useQuery({
    queryKey: KEY,
    queryFn: () => getReview(),
    // Near-live: every open review sees new edits and approvals within seconds.
    refetchInterval: 4_000,
    refetchOnWindowFocus: true,
  });
  const [reviewer, setReviewerState] = useState("");
  // Read through a ref so callbacks created before the name was set still see it.
  const reviewerRef = useRef("");
  const [namePrompt, setNamePrompt] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pending = useRef<{ run: (name: string) => void; cancel?: (() => void) | undefined } | null>(
    null,
  );

  useEffect(() => {
    try {
      const saved = localStorage.getItem(NAME_KEY) ?? "";
      reviewerRef.current = saved;
      setReviewerState(saved);
    } catch {
      /* storage blocked */
    }
  }, []);

  const setReviewer = useCallback((name: string) => {
    const clean = name.trim().slice(0, LIMITS.name);
    reviewerRef.current = clean;
    setReviewerState(clean);
    try {
      localStorage.setItem(NAME_KEY, clean);
    } catch {
      /* storage blocked */
    }
  }, []);

  const withName = useCallback((run: (name: string) => void, cancel?: () => void) => {
    if (reviewerRef.current) return run(reviewerRef.current);
    pending.current?.cancel?.();
    pending.current = { run, cancel };
    setNamePrompt(true);
  }, []);

  const closeNamePrompt = useCallback(
    (name: string | null) => {
      setNamePrompt(false);
      const next = pending.current;
      pending.current = null;
      if (name?.trim()) {
        setReviewer(name);
        next?.run(name.trim().slice(0, LIMITS.name));
      } else next?.cancel?.();
    },
    [setReviewer],
  );

  const changeName = useCallback(() => {
    pending.current = null;
    setNamePrompt(true);
  }, []);

  const decisionsMutation = useMutation({
    mutationFn: (vars: { reviewer: string; changes: ReviewChange[] }) =>
      saveReviewDecisions({ data: vars }),
    onMutate: async (vars) => {
      setError(null);
      await client.cancelQueries({ queryKey: KEY });
      const previous = client.getQueryData<ReviewData>(KEY);
      if (previous)
        client.setQueryData<ReviewData>(KEY, {
          ...previous,
          decisions: apply(previous.decisions, vars.changes, vars.reviewer),
        });
      return { previous };
    },
    onError: (err, _vars, context) => {
      if (context?.previous) client.setQueryData(KEY, context.previous);
      setError(message(err));
    },
    onSuccess: (decisions) => {
      const current = client.getQueryData<ReviewData>(KEY);
      if (current) client.setQueryData<ReviewData>(KEY, { ...current, decisions });
    },
  });

  const feedbackMutation = useMutation({
    mutationFn: (vars: NewFeedback & { reviewer: string }) =>
      addReviewFeedback({
        data: {
          reviewer: vars.reviewer,
          path: vars.path,
          kind: vars.kind,
          quote: vars.quote ?? "",
          body: vars.body,
          ref: vars.ref ?? "",
        },
      }),
    onSuccess: (item) => {
      const current = client.getQueryData<ReviewData>(KEY);
      if (current)
        client.setQueryData<ReviewData>(KEY, { ...current, feedback: [item, ...current.feedback] });
    },
    onError: (err) => setError(message(err)),
  });

  const markupMutation = useMutation({
    mutationFn: (vars: MarkupInput & { reviewer: string }) => {
      const form = new FormData();
      form.set("reviewer", vars.reviewer);
      form.set("path", vars.path);
      form.set("body", vars.body);
      form.set("spot", JSON.stringify(vars.spot));
      form.set("kind", vars.kind);
      form.set("source", "review");
      if (vars.context) form.set("context", JSON.stringify(vars.context));
      if (vars.shot) form.set("shot", vars.shot, "edit.jpg");
      return addReviewMarkup({ data: form });
    },
    onSuccess: (item) => {
      const current = client.getQueryData<ReviewData>(KEY);
      if (current)
        client.setQueryData<ReviewData>(KEY, { ...current, feedback: [item, ...current.feedback] });
    },
    onError: (err) => setError(message(err)),
  });

  const withdrawMutation = useMutation({
    mutationFn: (vars: { id: string; reviewer: string }) => withdrawReviewFeedback({ data: vars }),
    onMutate: async (vars) => {
      const previous = client.getQueryData<ReviewData>(KEY);
      if (previous)
        client.setQueryData<ReviewData>(KEY, {
          ...previous,
          feedback: previous.feedback.filter((item) => item.id !== vars.id),
        });
      return { previous };
    },
    onError: (err, _vars, context) => {
      if (context?.previous) client.setQueryData(KEY, context.previous);
      setError(message(err));
    },
  });

  const decide = useCallback(
    (changes: ReviewChange[]) =>
      withName((name) => {
        for (let start = 0; start < changes.length; start += LIMITS.batch)
          decisionsMutation.mutate({
            reviewer: name,
            changes: changes.slice(start, start + LIMITS.batch),
          });
      }),
    [withName, decisionsMutation],
  );

  /** Emails each new edit to the web developer (Netlify Forms); the record is already saved. */
  const emailEdit = useCallback((item: ReviewFeedback | null) => {
    if (!item) return;
    const origin = window.location.origin;
    const where = item.context
      ? [item.context.section, item.context.heading].filter(Boolean).join(" › ")
      : "";
    void notifyByEmail("site-review-edit", {
      reference: feedbackRef(item.number),
      type: feedbackKind(item.kind).label,
      page: item.path === "site" ? "Site-wide" : `${origin}${item.path}`,
      where,
      marked: (item.context?.text || item.quote || "").slice(0, 600),
      note: item.body,
      by: item.by,
      screenshot: item.shot ? `${origin}${item.shot}` : "",
      dashboard: `${origin}/admin/launch-review`,
    });
  }, []);

  const addFeedback = useCallback(
    (input: NewFeedback, name?: string) =>
      new Promise<ReviewFeedback | null>((resolve) => {
        const send = (reviewerName: string) =>
          feedbackMutation.mutate(
            { ...input, reviewer: reviewerName },
            {
              onSuccess: (item) => {
                emailEdit(item);
                resolve(item);
              },
              onError: () => resolve(null),
            },
          );
        if (name?.trim()) {
          setReviewer(name);
          send(name.trim().slice(0, LIMITS.name));
        } else withName(send, () => resolve(null));
      }),
    [withName, feedbackMutation, setReviewer, emailEdit],
  );

  const addMarkup = useCallback(
    (input: MarkupInput, name?: string) =>
      new Promise<ReviewFeedback | null>((resolve) => {
        const send = (reviewerName: string) =>
          markupMutation.mutate(
            { ...input, reviewer: reviewerName },
            {
              onSuccess: (item) => {
                emailEdit(item);
                resolve(item);
              },
              onError: () => resolve(null),
            },
          );
        if (name?.trim()) {
          setReviewer(name);
          send(name.trim().slice(0, LIMITS.name));
        } else withName(send, () => resolve(null));
      }),
    [withName, markupMutation, setReviewer, emailEdit],
  );

  const withdraw = useCallback(
    (id: string) => withName((name) => withdrawMutation.mutate({ id, reviewer: name })),
    [withName, withdrawMutation],
  );

  const value = useMemo<ReviewContextValue>(
    () => ({
      data: query.data,
      syncedAt: query.dataUpdatedAt,
      decisions: query.data?.decisions ?? emptyDecisions(),
      feedback: query.data?.feedback ?? [],
      loading: query.isLoading,
      error: error ?? (query.error ? message(query.error) : null),
      saving:
        decisionsMutation.isPending ||
        feedbackMutation.isPending ||
        markupMutation.isPending ||
        withdrawMutation.isPending,
      reviewer,
      setReviewer,
      withName,
      decide,
      addFeedback,
      addMarkup,
      withdraw,
      namePrompt,
      changeName,
      closeNamePrompt,
    }),
    [
      query.data,
      query.dataUpdatedAt,
      query.isLoading,
      query.error,
      error,
      decisionsMutation.isPending,
      feedbackMutation.isPending,
      withdrawMutation.isPending,
      markupMutation.isPending,
      reviewer,
      setReviewer,
      withName,
      decide,
      addFeedback,
      addMarkup,
      withdraw,
      namePrompt,
      changeName,
      closeNamePrompt,
    ],
  );

  return <ReviewContext.Provider value={value}>{children}</ReviewContext.Provider>;
}
