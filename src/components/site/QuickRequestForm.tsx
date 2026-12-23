/**
 * The always-works fallback inside Request Service.
 *
 * Jobber's form sits behind Cloudflare bot protection, which sometimes
 * challenges a visitor; an embedded form can't pass that check, so the form
 * either crawls or fails. When that happens this short form takes the request
 * instead: it is saved to /admin › Form submissions with a reference number,
 * emailed to the team, and counted as a sent request in the analytics.
 */
import { CheckCircle2, Loader2 } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";

import { submitContactForm } from "@/lib/admin-api";
import { trackEvent, visitContext } from "@/lib/analytics";
import { notifyByEmail } from "@/lib/notify";
import { cn } from "@/lib/utils";

const field =
  "mt-1 block min-h-12 w-full rounded-sm border border-border bg-white px-3.5 py-2.5 text-[16px] text-brand-ink outline-none transition focus:border-brand focus:ring-4 focus:ring-brand/15";
const label = "block text-[0.86rem] font-semibold text-brand-ink";

const URGENCY = ["Emergency (now)", "Within a week", "Within a month", "Planning ahead"] as const;

export function QuickRequestForm({ onDone, onSent }: { onDone?: () => void; onSent?: () => void }) {
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState("");
  const [reference, setReference] = useState<string | null>(null);
  const [urgency, setUrgency] = useState<string>(URGENCY[1]);
  const started = useRef<number | null>(null);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const value = (name: string) => String(form.get(name) ?? "").trim();
    if (!value("firstName") || !value("lastName") || !value("email") || !value("message")) {
      setProblem("Add your name, email and a short description of the work.");
      return;
    }
    setProblem("");
    setSending(true);
    const fields = {
      firstName: value("firstName"),
      lastName: value("lastName"),
      email: value("email"),
      phone: value("phone"),
      business: value("business"),
      location: value("location"),
      interest: "Service request",
      timeline: urgency,
      message: value("message"),
    };
    try {
      const seconds = started.current
        ? Math.round((Date.now() - started.current) / 1000)
        : undefined;
      const result = await submitContactForm({
        data: {
          ...fields,
          page: window.location.pathname,
          website: value("website"),
          context: { ...visitContext(), ...(seconds === undefined ? {} : { seconds }) },
        },
      });
      onSent?.();
      trackEvent("request_backup");
      setReference(result.reference);
      if (result.notify)
        void notifyByEmail("website-request", {
          ...fields,
          reference: result.reference,
          tags: result.tags?.join(", ") ?? "",
          page: window.location.pathname,
          source: "Request Service (website form)",
          dashboard: `${window.location.origin}/admin/requests`,
        });
    } catch {
      setProblem("That didn’t go through. Please try again, or call us.");
    } finally {
      setSending(false);
    }
  };

  if (reference)
    return (
      <div className="mx-auto max-w-md px-6 py-12 text-center" role="status">
        <CheckCircle2 className="mx-auto size-12 text-emerald-600" aria-hidden="true" />
        <p className="mt-4 font-display text-2xl font-semibold uppercase text-brand-ink">
          Request received
        </p>
        <p className="mt-2 text-[0.95rem] leading-relaxed text-muted-foreground">
          Your reference is <strong className="text-brand-ink">{reference}</strong>. Our service
          team will follow up shortly. For an emergency, call the 24/7 line below.
        </p>
        {onDone ? (
          <button
            type="button"
            onClick={onDone}
            className="mt-6 min-h-12 rounded-sm border border-border bg-white px-6 font-semibold text-brand-ink hover:border-brand"
          >
            Close
          </button>
        ) : null}
      </div>
    );

  return (
    <form
      onSubmit={(event) => void submit(event)}
      onInput={() => {
        started.current ??= Date.now();
      }}
      className="mx-auto grid max-w-2xl grid-cols-2 gap-3.5 px-5 py-5 sm:gap-4 sm:px-7 sm:py-6"
      noValidate
    >
      <label className={label}>
        First name *
        <input name="firstName" autoComplete="given-name" required className={field} />
      </label>
      <label className={label}>
        Last name *
        <input name="lastName" autoComplete="family-name" required className={field} />
      </label>
      <label className={cn(label, "col-span-2 sm:col-span-1")}>
        Email *
        <input
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          required
          className={field}
        />
      </label>
      <label className={cn(label, "col-span-2 sm:col-span-1")}>
        Phone
        <input name="phone" type="tel" inputMode="tel" autoComplete="tel" className={field} />
      </label>
      <label className={cn(label, "col-span-2 sm:col-span-1")}>
        Company
        <input name="business" autoComplete="organization" className={field} />
      </label>
      <label className={cn(label, "col-span-2 sm:col-span-1")}>
        Service location
        <input name="location" placeholder="City, State" className={field} />
      </label>
      <fieldset className="col-span-2">
        <legend className={label}>How soon?</legend>
        <div className="mt-1.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {URGENCY.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={urgency === option}
              onClick={() => setUrgency(option)}
              className={cn(
                "min-h-11 rounded-sm border px-2 text-[0.84rem] font-semibold transition-colors",
                urgency === option
                  ? option === URGENCY[0]
                    ? "border-safety-red bg-safety-red text-white"
                    : "border-brand bg-brand text-white"
                  : "border-border bg-white text-brand-ink hover:border-brand",
              )}
            >
              {option}
            </button>
          ))}
        </div>
      </fieldset>
      <label className={cn(label, "col-span-2")}>
        What do you need? *
        <textarea name="message" rows={4} required className={cn(field, "min-h-28")} />
      </label>
      {/* Honeypot */}
      <input
        name="website"
        tabIndex={-1}
        autoComplete="off"
        className="hidden"
        aria-hidden="true"
      />
      {problem ? (
        <p className="text-[0.88rem] font-medium text-safety-red col-span-2" role="alert">
          {problem}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={sending}
        className="inline-flex min-h-12 items-center justify-center gap-2 rounded-sm bg-brand px-6 font-display text-[0.95rem] font-semibold uppercase tracking-[0.14em] text-white hover:bg-primary-hover disabled:opacity-60 col-span-2"
      >
        {sending ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
        {sending ? "Sending…" : "Send request"}
      </button>
    </form>
  );
}
