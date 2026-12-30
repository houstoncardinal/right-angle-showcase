/**
 * Add or edit one credential, kept simple: the details people actually change
 * (name, number, dates, whether it shows on the website) up front, and the
 * rarely needed settings under "More options". Saving updates the website
 * right away and confirms it by reading the record back like a visitor would.
 */
import {
  AlertTriangle,
  BadgeCheck,
  CheckCircle2,
  ExternalLink,
  FileUp,
  ImageUp,
  Loader2,
  RotateCcw,
  Trash2,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  CATEGORIES,
  ICONS,
  PLACEMENTS,
  defaultPlacements,
  formatDate,
  slugify,
  validate,
  type AdminCredential,
  type Category,
  type CredentialInput,
} from "@/lib/credentials/model";
import { getCredentialDocumentLink, uploadCredentialFile } from "@/lib/credentials/api";
import { cn } from "@/lib/utils";
import { CredentialIcon } from "@/components/site/credentials/parts";
import {
  NUMBER_LABEL,
  TYPE_LABELS,
  errorText,
  isFinalError,
  summarizeLive,
  type LiveStatus,
  type useCredentialActions,
} from "./credentials-data";
import { Button, Drawer, DrawerFooter, Field, FormSection, SwitchRow, inputClass } from "./kit";

const STATES = [
  "Alabama",
  "Alaska",
  "Arizona",
  "Arkansas",
  "California",
  "Colorado",
  "Connecticut",
  "Delaware",
  "District of Columbia",
  "Florida",
  "Georgia",
  "Hawaii",
  "Idaho",
  "Illinois",
  "Indiana",
  "Iowa",
  "Kansas",
  "Kentucky",
  "Louisiana",
  "Maine",
  "Maryland",
  "Massachusetts",
  "Michigan",
  "Minnesota",
  "Mississippi",
  "Missouri",
  "Montana",
  "Nebraska",
  "Nevada",
  "New Hampshire",
  "New Jersey",
  "New Mexico",
  "New York",
  "North Carolina",
  "North Dakota",
  "Ohio",
  "Oklahoma",
  "Oregon",
  "Pennsylvania",
  "Rhode Island",
  "South Carolina",
  "South Dakota",
  "Tennessee",
  "Texas",
  "Utah",
  "Vermont",
  "Virginia",
  "Washington",
  "West Virginia",
  "Wisconsin",
  "Wyoming",
];

type Actions = ReturnType<typeof useCredentialActions>;

/** The icon each type gets unless someone picks another. */
const TYPE_ICON: Record<Category, string> = {
  contractor_license: "hard-hat",
  government_registration: "landmark",
  certification: "award",
  compliance: "shield-check",
  training: "shield-check",
  membership: "users",
  business_classification: "users",
  naics: "hash",
  coverage: "shield-check",
};

/** Which details make sense for each type. */
const SHOW: Record<
  Category,
  { state: boolean; issuer: boolean; classes: boolean; dates: boolean }
> = {
  contractor_license: { state: true, issuer: true, classes: true, dates: true },
  government_registration: { state: true, issuer: true, classes: false, dates: true },
  certification: { state: true, issuer: true, classes: false, dates: true },
  compliance: { state: false, issuer: true, classes: false, dates: true },
  training: { state: false, issuer: true, classes: false, dates: true },
  membership: { state: false, issuer: false, classes: false, dates: true },
  business_classification: { state: false, issuer: false, classes: false, dates: false },
  naics: { state: false, issuer: false, classes: false, dates: false },
  coverage: { state: false, issuer: false, classes: false, dates: true },
};

const MAX_HIGHLIGHTS = 6;

export function CredentialEditor({
  item,
  start,
  all,
  actions,
  onClose,
  onSaved,
  onRemove,
}: {
  item?: AdminCredential | undefined;
  start: CredentialInput;
  all: AdminCredential[];
  actions: Actions;
  onClose: () => void;
  onSaved: (live: LiveStatus, name: string) => void;
  onRemove: (item: AdminCredential) => void;
}) {
  const [form, setForm] = useState<CredentialInput>(start);
  const [classesText, setClassesText] = useState(start.classifications.join("\n"));
  const [slugEdited, setSlugEdited] = useState(Boolean(item));
  const [problem, setProblem] = useState("");
  // A failed save that retrying won't fix (an edit conflict, a taken slug).
  const [stuck, setStuck] = useState(false);
  // Failed saves in a row that will be retried on their own (network or database blips).
  const [failures, setFailures] = useState(0);
  const [saving, setSaving] = useState(false);
  const isNew = !item;
  const show = SHOW[form.category];

  const set = <K extends keyof CredentialInput>(key: K, value: CredentialInput[K]) =>
    setForm((current) => ({ ...current, [key]: value }));
  const setPrivate = <K extends keyof CredentialInput["private"]>(
    key: K,
    value: CredentialInput["private"][K],
  ) => setForm((current) => ({ ...current, private: { ...current.private, [key]: value } }));

  const input: CredentialInput = {
    ...form,
    classifications: classesText
      .split(/\n|,(?![^()]*\))/)
      .map((value) => value.trim())
      .filter(Boolean),
  };
  const others = all.filter((other) => other.id !== item?.id && !other.deletedAt);
  const check = validate(input, others);
  const highlights = others.filter((other) => other.isFeatured).length;

  /* -------------------------------------------------------- Saving -- */
  // What gets sent to the database for the current form.
  const payload: CredentialInput = {
    ...input,
    slug: input.slug || slugify(input.name),
    icon: input.icon || TYPE_ICON[input.category],
  };
  const payloadJson = JSON.stringify(payload);
  // The last version the database confirmed, and its timestamp (so two
  // people editing at once can't overwrite each other unknowingly).
  const [savedJson, setSavedJson] = useState(() =>
    JSON.stringify({
      ...start,
      slug: start.slug || slugify(start.name),
      icon: start.icon || TYPE_ICON[start.category],
    }),
  );
  const version = useRef(item?.updatedAt);
  const [live, setLive] = useState<LiveStatus | null>(null);
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const unsaved = payloadJson !== savedJson;
  const inFlight = useRef<Promise<LiveStatus | null> | null>(null);
  // Mirrors of the saved state for code that runs after an await.
  const savedRef = useRef(savedJson);
  const liveRef = useRef<LiveStatus | null>(null);

  /** Sends the form to the database. Returns the website check once it's stored, null on failure. */
  const persist = useCallback(async (): Promise<LiveStatus | null> => {
    if (inFlight.current) await inFlight.current;
    // A save that just finished may already have stored exactly this.
    if (item && savedRef.current === payloadJson && liveRef.current) return liveRef.current;
    const body = JSON.parse(payloadJson) as CredentialInput;
    const run = (async () => {
      setSaving(true);
      setProblem("");
      try {
        const result = await actions.save.mutateAsync({
          ...(item ? { id: item.id } : {}),
          ...(item && version.current ? { expectedUpdatedAt: version.current } : {}),
          input: body,
        });
        version.current = result.item.updatedAt;
        const status = summarizeLive(result.live);
        savedRef.current = payloadJson;
        liveRef.current = status;
        setSavedJson(payloadJson);
        setSavedAt(Date.now());
        setLive(status);
        setFailures(0);
        setStuck(false);
        return status;
      } catch (cause) {
        const message = errorText(cause);
        setProblem(message);
        if (isFinalError(message)) setStuck(true);
        else setFailures((count) => count + 1);
        return null;
      } finally {
        setSaving(false);
      }
    })();
    inFlight.current = run;
    const status = await run;
    inFlight.current = null;
    return status;
  }, [actions.save, item, payloadJson]);

  // Existing credentials save themselves about a second after you stop
  // typing (only when the details are valid), so nothing is ever lost and
  // the website updates without pressing Save. A save that fails because the
  // connection or database blipped is retried on its own, waiting a little
  // longer each time (2 s, 4 s, 8 s … up to 30 s).
  const canAutosave = !isNew && unsaved && !check.errors.length && !stuck;
  useEffect(() => {
    if (!canAutosave || saving) return;
    const delay = failures ? Math.min(30_000, 2000 * 2 ** (failures - 1)) : 1000;
    const timer = window.setTimeout(() => void persist(), delay);
    return () => window.clearTimeout(timer);
  }, [canAutosave, saving, failures, persist]);

  // Save straight away when the connection comes back, or when the tab is
  // hidden (switching apps, locking the phone) so the last edit isn't left waiting.
  useEffect(() => {
    if (!canAutosave) return;
    const flush = () => {
      if (navigator.onLine !== false) void persist();
    };
    const onHide = () => {
      if (document.visibilityState === "hidden") flush();
    };
    window.addEventListener("online", flush);
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", flush);
    return () => {
      window.removeEventListener("online", flush);
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", flush);
    };
  }, [canAutosave, persist]);

  // A new edit clears the last problem, so autosave starts fresh.
  useEffect(() => {
    setProblem("");
    setStuck(false);
    setFailures(0);
  }, [payloadJson]);

  // Warn before leaving the page while a change hasn't reached the database.
  useEffect(() => {
    if (!unsaved && !saving) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unsaved, saving]);

  const changeType = (category: Category) =>
    setForm((current) => ({
      ...current,
      category,
      // Untouched defaults follow the type; anything someone chose stays.
      icon:
        !current.icon || current.icon === TYPE_ICON[current.category]
          ? TYPE_ICON[category]
          : current.icon,
      placements:
        JSON.stringify(current.placements) === JSON.stringify(defaultPlacements(current.category))
          ? defaultPlacements(category)
          : current.placements,
    }));

  const changeName = (name: string) =>
    setForm((current) => ({
      ...current,
      name,
      ...(slugEdited ? {} : { slug: slugify(name) }),
    }));

  /** Closing saves the latest change first; it only asks when that isn't possible. */
  const close = async () => {
    if (!isNew && (unsaved || saving) && !check.errors.length && !stuck) {
      const status = await persist();
      if (!status) return; // stays open, showing what went wrong; it keeps retrying
      onSaved(status, input.name);
      onClose();
      return;
    }
    if (unsaved) {
      const why = isNew
        ? "This credential hasn’t been added yet. Close and discard it?"
        : `Your latest change can’t be saved${check.errors[0] ? ` (${check.errors[0]})` : ""}. Close and discard it?`;
      if (!window.confirm(why)) return;
    }
    if (live) onSaved(live, input.name);
    onClose();
  };

  /** Save now (button, Ctrl/⌘ + Enter) and close once it's stored. */
  const save = async () => {
    setProblem("");
    if (check.errors.length) {
      setProblem(check.errors[0] ?? "Check the highlighted details.");
      return;
    }
    if (!unsaved && !isNew) {
      if (live) onSaved(live, input.name);
      onClose();
      return;
    }
    const status = await persist();
    if (status) {
      onSaved(status, input.name);
      onClose();
    }
  };

  const remove = () => {
    if (!item) return;
    if (
      !window.confirm(`Remove “${item.name}”? It disappears from the website. You can undo this.`)
    )
      return;
    onRemove(item);
    onClose();
  };

  const markChecked = () =>
    setForm((current) => ({
      ...current,
      private: {
        ...current.private,
        verificationStatus: "verified",
        lastVerifiedAt: new Date().toISOString(),
      },
    }));

  return (
    <Drawer
      label={isNew ? "Add credential" : `Edit ${item.name}`}
      title={isNew ? "Add a license or credential" : form.name || "Edit credential"}
      icon={<CredentialIcon name={form.icon || TYPE_ICON[form.category]} />}
      subtitle={
        isNew
          ? "It shows on the website as soon as you save."
          : `${TYPE_LABELS[form.category]}${form.number ? ` · ${form.number}` : ""}`
      }
      onClose={() => void close()}
      width="max-w-2xl"
      onSubmit={() => void save()}
      sections={[
        { id: "cred-basics", label: "Details", required: true, done: Boolean(form.name.trim()) },
        ...(show.dates
          ? [
              {
                id: "cred-dates",
                label: "Dates",
                done: Boolean(form.issueDate || form.expirationDate),
              },
            ]
          : []),
        { id: "cred-website", label: "Website" },
        {
          id: "cred-record",
          label: "Record check",
          done: form.private.verificationStatus === "verified",
        },
        { id: "cred-more", label: "More" },
      ]}
      footer={
        <DrawerFooter
          shortcut={isNew}
          error={Boolean(problem)}
          message={
            problem ? (
              <>
                <AlertTriangle className="mt-0.5 size-4 shrink-0" /> {problem}
                {failures && !stuck && unsaved ? " Retrying automatically…" : ""}
              </>
            ) : isNew ? undefined : (
              <SaveState
                saving={saving}
                unsaved={unsaved}
                waitingOn={check.errors[0]}
                live={live}
                savedAt={savedAt}
                shown={form.isPublished}
              />
            )
          }
        >
          {isNew ? (
            <Button variant="secondary" onClick={() => void close()} className="max-sm:hidden">
              Cancel
            </Button>
          ) : (
            <Button variant="ghost" onClick={remove} className="text-rose-700 hover:bg-rose-50">
              <Trash2 className="size-4" /> Remove
            </Button>
          )}
          <Button onClick={save} disabled={saving || !form.name.trim()}>
            {saving ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <CheckCircle2 className="size-4" />
            )}
            {isNew
              ? saving
                ? "Adding…"
                : "Add credential"
              : unsaved || saving
                ? "Save now"
                : "Done"}
          </Button>
        </DrawerFooter>
      }
    >
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          void save();
        }}
      >
        <FormSection
          id="cred-basics"
          title="What it is"
          required
          done={Boolean(form.name.trim())}
          description="Pick the type first. The form only asks for what that type needs."
        >
          <fieldset className="sm:col-span-2">
            <legend className="mb-1.5 text-[0.82rem] font-medium text-slate-700">Type</legend>
            <div
              className="grid grid-cols-2 gap-1.5 sm:grid-cols-3"
              role="radiogroup"
              aria-label="Type"
            >
              {CATEGORIES.map((category) => (
                <button
                  key={category}
                  type="button"
                  role="radio"
                  aria-checked={form.category === category}
                  onClick={() => changeType(category)}
                  className={cn(
                    "flex min-h-11 items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-[0.8rem] font-medium leading-tight transition-colors",
                    form.category === category
                      ? "border-brand bg-brand/[0.06] text-brand-ink ring-1 ring-brand"
                      : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50",
                  )}
                >
                  <CredentialIcon
                    name={TYPE_ICON[category]}
                    className={cn(
                      "size-4 shrink-0",
                      form.category === category ? "text-brand" : "text-slate-400",
                    )}
                  />
                  {TYPE_LABELS[category]}
                </button>
              ))}
            </div>
          </fieldset>

          <Field
            label="Name"
            className="sm:col-span-2"
            hint={nameHint(form.category)}
            required
            error={problem && !form.name.trim() ? "Add a name." : undefined}
          >
            <input
              className={inputClass}
              value={form.name}
              autoFocus={isNew}
              maxLength={160}
              required
              onChange={(event) => changeName(event.target.value)}
            />
          </Field>

          {form.category !== "business_classification" ? (
            <Field label={NUMBER_LABEL[form.category]}>
              <input
                className={cn(inputClass, "font-mono")}
                value={form.number}
                maxLength={80}
                inputMode={form.category === "naics" ? "numeric" : "text"}
                onChange={(event) => set("number", event.target.value)}
              />
            </Field>
          ) : null}

          {show.state ? (
            <Field label="State" hint="Leave blank if it isn’t state-specific.">
              <select
                className={inputClass}
                value={form.state}
                onChange={(event) => set("state", event.target.value)}
              >
                <option value="">Not state-specific</option>
                {STATES.map((state) => (
                  <option key={state}>{state}</option>
                ))}
              </select>
            </Field>
          ) : null}

          {show.issuer ? (
            <Field label="Issued by" className={show.state ? "sm:col-span-2" : ""}>
              <input
                className={inputClass}
                value={form.issuer}
                maxLength={160}
                placeholder="e.g. Contractors State License Board (CSLB)"
                onChange={(event) => set("issuer", event.target.value)}
              />
            </Field>
          ) : null}

          {show.classes ? (
            <Field
              label="License classes"
              className="sm:col-span-2"
              hint="One per line, e.g. “A General Engineering”."
            >
              <textarea
                className={cn(inputClass, "min-h-32")}
                value={classesText}
                onChange={(event) => setClassesText(event.target.value)}
              />
            </Field>
          ) : null}
        </FormSection>

        {show.dates ? (
          <FormSection
            id="cred-dates"
            title="Dates"
            done={Boolean(form.issueDate || form.expirationDate)}
            description="You’ll get a reminder on the dashboard before it expires."
          >
            <>
              <Field label="Issue date">
                <input
                  type="date"
                  className={inputClass}
                  value={form.issueDate ?? ""}
                  onChange={(event) => set("issueDate", event.target.value || null)}
                />
              </Field>
              <Field label="Expiration date" hint="Leave blank if it doesn’t expire.">
                <input
                  type="date"
                  className={inputClass}
                  value={form.expirationDate ?? ""}
                  onChange={(event) => set("expirationDate", event.target.value || null)}
                />
              </Field>
            </>
            {show.dates ? (
              <SwitchRow
                className="sm:col-span-2"
                label="Hide automatically after it expires"
                hint="Recommended. It comes back when you enter a new expiration date."
                checked={form.hideWhenExpired}
                onChange={(value) => set("hideWhenExpired", value)}
              />
            ) : null}
          </FormSection>
        ) : null}

        <FormSection id="cred-website" title="On the website" columns={1}>
          <Switch
            label="Show on website"
            hint={form.isPublished ? "Visitors can see it." : "Hidden. Only you can see it here."}
            checked={form.isPublished}
            onChange={(value) => set("isPublished", value)}
          />
          <Switch
            label="Highlight at the top of the credentials section"
            hint={`Up to ${MAX_HIGHLIGHTS} highlights. ${highlights} of ${MAX_HIGHLIGHTS} used${
              form.isFeatured && !start.isFeatured ? " (plus this one)" : ""
            }.`}
            checked={form.isFeatured}
            onChange={(value) => set("isFeatured", value)}
          />
        </FormSection>

        <FormSection
          id="cred-record"
          title="Record check"
          columns={1}
          done={form.private.verificationStatus === "verified"}
          description="Private. Nothing in this section shows on the website."
        >
          {/* Has someone checked it against the official record? */}
          <div
            className={cn(
              "flex flex-wrap items-center justify-between gap-3 rounded-xl px-4 py-3 ring-1 ring-inset",
              form.private.verificationStatus === "verified"
                ? "bg-emerald-50 ring-emerald-200"
                : "bg-amber-50 ring-amber-200",
            )}
          >
            <p className="text-[0.86rem]">
              {form.private.verificationStatus === "verified" ? (
                <span className="flex items-center gap-2 font-medium text-emerald-800">
                  <BadgeCheck className="size-4" />
                  Checked against the official record
                  {form.private.lastVerifiedAt
                    ? ` on ${formatDate(form.private.lastVerifiedAt.slice(0, 10), "short")}`
                    : ""}
                </span>
              ) : (
                <span className="flex items-center gap-2 font-medium text-amber-900">
                  <AlertTriangle className="size-4" /> Not checked against the official record yet
                </span>
              )}
            </p>
            <Button size="sm" variant="secondary" onClick={markChecked}>
              <BadgeCheck className="size-3.5" /> I checked it today
            </Button>
          </div>

          <Field label="Private notes" hint="Only visible here, never on the website.">
            <textarea
              className={cn(inputClass, "min-h-16")}
              value={form.private.internalNotes}
              maxLength={4000}
              onChange={(event) => setPrivate("internalNotes", event.target.value)}
            />
          </Field>

          {check.warnings.length ? (
            <ul className="space-y-1 rounded-xl bg-amber-50 px-4 py-3 text-[0.82rem] text-amber-900 ring-1 ring-inset ring-amber-200">
              {check.warnings.map((warning) => (
                <li key={warning} className="flex gap-2">
                  <AlertTriangle className="mt-0.5 size-3.5 shrink-0" /> {warning}
                </li>
              ))}
            </ul>
          ) : null}
        </FormSection>

        {/* Rarely needed settings */}
        <FormSection
          id="cred-more"
          title="More options"
          optional
          defaultOpen={false}
          columns={1}
          description="Short label, description, icon, logo, where it appears and the certificate file."
        >
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Short label" hint="Used on small cards, e.g. “California CSLB”.">
                <input
                  className={inputClass}
                  value={form.shortLabel}
                  maxLength={60}
                  onChange={(event) => set("shortLabel", event.target.value)}
                />
              </Field>
              <Field label="Web address name" hint="Used internally. Letters, numbers and dashes.">
                <input
                  className={cn(inputClass, "font-mono")}
                  value={form.slug}
                  maxLength={80}
                  onChange={(event) => {
                    setSlugEdited(true);
                    set("slug", slugify(event.target.value));
                  }}
                />
              </Field>
              <Field label="Description" className="sm:col-span-2">
                <textarea
                  className={cn(inputClass, "min-h-16")}
                  value={form.description}
                  maxLength={400}
                  onChange={(event) => set("description", event.target.value)}
                />
              </Field>
            </div>
            <Switch
              label="Show the number on the website"
              checked={form.showNumber}
              onChange={(value) => set("showNumber", value)}
            />
            <IconPicker
              value={form.icon || TYPE_ICON[form.category]}
              onChange={(value) => set("icon", value)}
            />
            <LogoField
              url={form.logoUrl}
              alt={form.logoAlt}
              onUrl={(value) => set("logoUrl", value)}
              onAlt={(value) => set("logoAlt", value)}
            />
            <fieldset>
              <legend className="mb-1.5 text-[0.82rem] font-medium text-slate-700">
                Where it appears
              </legend>
              <div className="grid gap-1.5 sm:grid-cols-2">
                {PLACEMENTS.map((placement) => (
                  <label
                    key={placement.key}
                    className="flex cursor-pointer items-start gap-2 rounded-lg border border-slate-200 px-3 py-2 text-[0.82rem] hover:bg-slate-50"
                  >
                    <input
                      type="checkbox"
                      className="mt-0.5 size-4 accent-[var(--brand)]"
                      checked={form.placements.includes(placement.key)}
                      onChange={(event) =>
                        set(
                          "placements",
                          event.target.checked
                            ? [...form.placements, placement.key]
                            : form.placements.filter((key) => key !== placement.key),
                        )
                      }
                    />
                    <span>
                      <span className="block font-medium text-slate-800">{placement.label}</span>
                      <span className="text-slate-500">{placement.page}</span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
            <Field label="Where this came from" hint="e.g. “CSLB website, checked 12/23/2026”.">
              <input
                className={inputClass}
                value={form.private.source}
                maxLength={300}
                onChange={(event) => setPrivate("source", event.target.value)}
              />
            </Field>
            <DocumentField
              path={form.private.documentPath}
              onPath={(value) => setPrivate("documentPath", value)}
            />
          </div>
        </FormSection>
      </form>
    </Drawer>
  );
}

function nameHint(category: Category) {
  if (category === "contractor_license") return "e.g. “Arizona Contractor License”.";
  if (category === "naics") return "The NAICS title, e.g. “Facilities Support Services”.";
  if (category === "training") return "e.g. “HAZWOPER 40”.";
  return undefined;
}

const Switch = SwitchRow;

function IconPicker({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-[0.82rem] font-medium text-slate-700">Icon</legend>
      <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Icon">
        {ICONS.map((icon) => (
          <button
            key={icon}
            type="button"
            role="radio"
            aria-checked={value === icon}
            aria-label={icon.replace(/-/g, " ")}
            title={icon.replace(/-/g, " ")}
            onClick={() => onChange(icon)}
            className={cn(
              "grid size-9 place-items-center rounded-lg border transition-colors",
              value === icon
                ? "border-brand bg-brand text-white"
                : "border-slate-200 text-slate-600 hover:bg-slate-50",
            )}
          >
            <CredentialIcon name={icon} className="size-4" />
          </button>
        ))}
      </div>
    </fieldset>
  );
}

function useUpload(kind: "logo" | "document") {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const upload = async (file: File) => {
    setBusy(true);
    setError("");
    try {
      const form = new FormData();
      form.set("kind", kind);
      form.set("file", file);
      const result = await uploadCredentialFile({ data: form });
      return result.value;
    } catch (cause) {
      setError(errorText(cause));
      return null;
    } finally {
      setBusy(false);
    }
  };
  return { busy, error, upload };
}

function LogoField({
  url,
  alt,
  onUrl,
  onAlt,
}: {
  url: string;
  alt: string;
  onUrl: (value: string) => void;
  onAlt: (value: string) => void;
}) {
  const { busy, error, upload } = useUpload("logo");
  return (
    <div className="grid gap-3 rounded-lg border border-slate-200 p-3 sm:grid-cols-[6rem_minmax(0,1fr)]">
      <div className="grid h-20 place-items-center rounded-md border border-dashed border-slate-200 bg-slate-50">
        {url ? (
          <img src={url} alt="" className="max-h-16 max-w-[5.5rem] object-contain" />
        ) : (
          <span className="text-[0.72rem] text-slate-400">No logo</span>
        )}
      </div>
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[0.8rem] font-medium text-slate-700 shadow-sm hover:bg-slate-50">
            {busy ? <Loader2 className="size-4 animate-spin" /> : <ImageUp className="size-4" />}
            Upload logo
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="sr-only"
              onChange={async (event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (!file) return;
                const value = await upload(file);
                if (value) onUrl(value);
              }}
            />
          </label>
          {url ? (
            <Button size="sm" variant="ghost" onClick={() => onUrl("")}>
              <X className="size-3.5" /> Remove
            </Button>
          ) : null}
          <span className="text-[0.74rem] text-slate-500">PNG, JPG or WebP, up to 2 MB.</span>
        </div>
        {error ? <p className="text-[0.8rem] text-rose-700">{error}</p> : null}
        <input
          className={inputClass}
          placeholder="Logo alt text (what the logo says)"
          aria-label="Logo alt text"
          value={alt}
          maxLength={200}
          onChange={(event) => onAlt(event.target.value)}
        />
      </div>
    </div>
  );
}

function DocumentField({ path, onPath }: { path: string; onPath: (value: string) => void }) {
  const { busy, error, upload } = useUpload("document");
  const [opening, setOpening] = useState(false);
  return (
    <div className="space-y-2 sm:col-span-2">
      <p className="text-[0.82rem] font-medium text-slate-700">Certificate file (private)</p>
      <div className="flex flex-wrap items-center gap-2">
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[0.8rem] font-medium text-slate-700 shadow-sm hover:bg-slate-50">
          {busy ? <Loader2 className="size-4 animate-spin" /> : <FileUp className="size-4" />}
          {path ? "Replace file" : "Upload file"}
          <input
            type="file"
            accept="application/pdf,image/png,image/jpeg"
            className="sr-only"
            onChange={async (event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (!file) return;
              const value = await upload(file);
              if (value) onPath(value);
            }}
          />
        </label>
        {path ? (
          <>
            <Button
              size="sm"
              variant="secondary"
              disabled={opening}
              onClick={async () => {
                setOpening(true);
                try {
                  const { url } = await getCredentialDocumentLink({ data: { path } });
                  if (url) window.open(url, "_blank", "noopener");
                } finally {
                  setOpening(false);
                }
              }}
            >
              <ExternalLink className="size-3.5" /> Open
            </Button>
            <Button size="sm" variant="ghost" onClick={() => onPath("")}>
              <X className="size-3.5" /> Detach
            </Button>
          </>
        ) : null}
        <span className="text-[0.74rem] text-slate-500">
          PDF, PNG or JPG, up to 10 MB. Opens through a 5-minute private link.
        </span>
      </div>
      {error ? <p className="text-[0.8rem] text-rose-700">{error}</p> : null}
    </div>
  );
}

/** Footer status while editing: where the latest change stands. */
function SaveState({
  saving,
  unsaved,
  waitingOn,
  live,
  savedAt,
  shown,
}: {
  saving: boolean;
  unsaved: boolean;
  /** Why the change can't be saved yet (first validation message). */
  waitingOn: string | undefined;
  live: LiveStatus | null;
  savedAt: number | null;
  /** "Show on website" is on. */
  shown: boolean;
}) {
  if (saving)
    return (
      <span className="flex items-center gap-2 text-slate-600">
        <Loader2 className="size-4 animate-spin" /> Saving to the database…
      </span>
    );
  if (unsaved && waitingOn)
    return (
      <span className="flex items-start gap-2 text-amber-700">
        <AlertTriangle className="mt-0.5 size-4 shrink-0" /> Not saved yet: {waitingOn}
      </span>
    );
  if (unsaved)
    return (
      <span className="flex items-center gap-2 text-slate-500">
        <Loader2 className="size-4 animate-spin" /> Saving in a moment…
      </span>
    );
  if (live?.state === "error") return <LiveLine status={live} />;
  if (live && savedAt)
    return (
      <span className="flex items-center gap-2 font-medium text-emerald-700">
        <CheckCircle2 className="size-4" /> Saved ·{" "}
        {shown ? "live on the website" : "hidden from the website"} ·{" "}
        {new Date(savedAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}
      </span>
    );
  return <span className="text-slate-500">Changes save automatically as you edit.</span>;
}

export function LiveLine({
  status,
  onRetry,
}: {
  status: LiveStatus;
  onRetry?: (() => void) | undefined;
}) {
  if (status.state === "checking")
    return (
      <span className="flex items-center gap-2 text-slate-600">
        <Loader2 className="size-4 animate-spin" /> Saving and checking the website…
      </span>
    );
  if (status.state === "ok")
    return (
      <span className="flex items-center gap-2 font-medium text-emerald-700">
        <CheckCircle2 className="size-4" /> Live on website ·{" "}
        {new Date(status.at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}
      </span>
    );
  return (
    <span className="flex flex-wrap items-center gap-2 text-rose-700">
      <AlertTriangle className="size-4" /> Saved, but {status.message.charAt(0).toLowerCase()}
      {status.message.slice(1)}
      {onRetry ? (
        <Button size="sm" variant="secondary" onClick={onRetry}>
          <RotateCcw className="size-3.5" /> Retry
        </Button>
      ) : null}
    </span>
  );
}
