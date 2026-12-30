/**
 * /admin › Website & SEO › Site banner: the message shown above the header on
 * every page (holiday hours, a new service, hiring, a weather alert). Saved to
 * the database; open pages and the page cache update within seconds.
 */
import { CheckCircle2, Loader2, Megaphone } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { SiteSettings } from "@/data/admin";
import { EMERGENCY_PHONE } from "@/data/contact";
import { cn } from "@/lib/utils";
import {
  Button,
  Field,
  Loading,
  Panel,
  Pill,
  Segmented,
  SwitchRow,
  inputClass,
  useAdminData,
  useSaveSettings,
} from "./kit";

type Banner = SiteSettings["announcement"];

/** A page on this site or a web address (the server checks the same rule). */
const safeBannerLink = (url: string) => /^(\/(?!\/)|https?:\/\/)/i.test(url);

export function AnnouncementPanel() {
  const { data, isLoading } = useAdminData();
  const save = useSaveSettings();
  const [draft, setDraft] = useState<Banner | null>(null);
  const [problem, setProblem] = useState("");
  const stored = data?.settings.announcement;

  // Start from what's saved, and pick up changes saved elsewhere unless you're mid-edit.
  const base = useRef<Banner | null>(null);
  useEffect(() => {
    if (!stored) return;
    setDraft((current) =>
      !current || !base.current || !dirtyOf(current, base.current) ? stored : current,
    );
    base.current = stored;
  }, [stored]);

  if (isLoading || !data || !draft || !stored) return <Loading label="Loading the site banner…" />;

  const dirty = dirtyOf(draft, stored);
  const set = (patch: Partial<Banner>) => {
    setProblem("");
    setDraft({ ...draft, ...patch });
  };
  const linkBad = Boolean(draft.linkUrl) && !safeBannerLink(draft.linkUrl);
  const check =
    !draft.text.trim() && draft.enabled
      ? "Write the message first."
      : linkBad
        ? "Use a page path like /contact or a full https:// address."
        : draft.linkUrl && !draft.linkLabel.trim()
          ? "Add the button text, or clear the link."
          : "";

  const publish = () => {
    if (check) return setProblem(check);
    save.mutate(
      {
        ...data.settings,
        announcement: {
          ...draft,
          text: draft.text.trim(),
          linkLabel: draft.linkLabel.trim(),
          linkUrl: draft.linkUrl.trim(),
        },
      },
      {
        onError: (error) =>
          setProblem(
            error instanceof Error ? error.message.replace(/^.*RAS: /s, "") : "Couldn’t save.",
          ),
      },
    );
  };

  return (
    <Panel
      title={
        <span className="flex items-center gap-2">
          <Megaphone className="size-4 text-brand" aria-hidden="true" /> Site banner
        </span>
      }
      subtitle="A short message above the header on every page: holiday hours, a new service, hiring, a weather alert."
      action={
        <div className="flex items-center gap-3">
          <Pill tone={stored.enabled && stored.text ? "green" : "slate"} dot>
            {stored.enabled && stored.text ? "Live on the website" : "Off"}
          </Pill>
          <Button disabled={!dirty || save.isPending} onClick={publish}>
            {save.isPending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : dirty ? null : (
              <CheckCircle2 className="size-4" />
            )}
            {save.isPending ? "Saving…" : dirty ? (draft.enabled ? "Publish" : "Save") : "Saved"}
          </Button>
        </div>
      }
    >
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="grid content-start gap-4">
          <SwitchRow
            label="Show the banner on the website"
            hint="Visitors can close it; it comes back when you change the message."
            checked={draft.enabled}
            onChange={(enabled) => set({ enabled })}
          />
          <Field label="Message" hint={`${draft.text.length}/240 characters`} required>
            <input
              className={inputClass}
              maxLength={240}
              value={draft.text}
              placeholder="e.g. Our office is closed Jan 1. The 24/7 emergency line stays open."
              onChange={(event) => set({ text: event.target.value })}
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Button text (optional)">
              <input
                className={inputClass}
                maxLength={60}
                value={draft.linkLabel}
                placeholder="e.g. Contact us"
                onChange={(event) => set({ linkLabel: event.target.value })}
              />
            </Field>
            <Field label="Button link" error={linkBad ? "Use /page or https://…" : undefined}>
              <input
                className={inputClass}
                maxLength={300}
                value={draft.linkUrl}
                placeholder="/contact or https://…"
                onChange={(event) => set({ linkUrl: event.target.value })}
              />
            </Field>
          </div>
          <Field label="Style">
            <Segmented
              label="Banner style"
              value={draft.tone}
              onChange={(tone) => set({ tone })}
              options={[
                { value: "info", label: "Information" },
                { value: "alert", label: "Urgent alert" },
              ]}
            />
          </Field>
          {problem ? (
            <p role="alert" className="text-[0.84rem] text-rose-700">
              {problem}
            </p>
          ) : null}
        </div>

        <div>
          <p className="mb-2 text-[0.78rem] font-medium text-slate-500">Preview</p>
          <div className="overflow-hidden rounded-xl border border-slate-200" aria-hidden="true">
            <div className="bg-[#0b1328] px-4 py-2 text-[0.7rem] font-semibold uppercase tracking-[0.1em] text-white/80">
              24/7 Emergency: {EMERGENCY_PHONE}
            </div>
            <div
              className={cn(
                "px-4 py-2.5 text-center text-sm transition-opacity",
                draft.tone === "alert" ? "bg-red-700 text-white" : "bg-mist text-navy-deep",
                (!draft.enabled || !draft.text) && "opacity-35",
              )}
            >
              <span className="font-semibold">{draft.text || "Your message"}</span>
              {draft.linkLabel ? (
                <span className="ml-2 font-semibold uppercase tracking-[0.08em] underline underline-offset-2">
                  {draft.linkLabel} →
                </span>
              ) : null}
            </div>
            <div className="flex items-center justify-between bg-white px-4 py-3">
              <img src="/brand/ras-logo.svg" alt="" className="h-7 w-auto" />
              <span className="h-2 w-40 rounded-full bg-slate-100" />
            </div>
            <div className="h-16 bg-[linear-gradient(135deg,#1a2747,#334a76)]" />
          </div>
          <p className="mt-2 text-[0.78rem] text-slate-500">
            {draft.enabled
              ? dirty
                ? "Appears on every page within seconds of publishing."
                : "This is what visitors see now."
              : "Turn the banner on, then publish."}
          </p>
        </div>
      </div>
    </Panel>
  );
}

const dirtyOf = (a: Banner, b: Banner) => JSON.stringify(a) !== JSON.stringify(b);
