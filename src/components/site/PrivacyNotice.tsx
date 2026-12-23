/**
 * The fine print under every form: submitting means agreeing to the Privacy
 * Policy. The link opens in a new tab so nobody loses what they've typed.
 */
import { ShieldCheck } from "lucide-react";

import { cn } from "@/lib/utils";

export function PrivacyNotice({
  action = "submitting this form",
  extra,
  className,
  tone = "light",
}: {
  /** What the visitor is doing, e.g. "submitting your application". */
  action?: string;
  /** A sentence added before the "never sell" line, e.g. who processes the form. */
  extra?: string;
  className?: string;
  tone?: "light" | "dark";
}) {
  return (
    <p
      className={cn(
        "flex items-start gap-2 text-[0.88rem] leading-relaxed",
        tone === "dark" ? "text-on-dark/75" : "text-muted-foreground",
        className,
      )}
    >
      <ShieldCheck
        className={cn("mt-0.5 size-3.5 shrink-0", tone === "dark" ? "text-mist" : "text-brand")}
        aria-hidden="true"
      />
      <span>
        By {action}, you agree to our{" "}
        <a
          href="/privacy-policy"
          target="_blank"
          rel="noopener"
          className={cn(
            "font-semibold underline underline-offset-2",
            tone === "dark" ? "text-on-dark hover:text-mist" : "text-brand hover:text-brand-ink",
          )}
        >
          Privacy Policy
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
        .{extra ? ` ${extra}` : ""} We never sell your information.
      </span>
    </p>
  );
}
