/**
 * The forms Netlify Forms knows about, and the fields of each.
 *
 * Netlify only accepts a form it found in a static HTML file at deploy time,
 * and it drops any field that file doesn't declare. The app's forms are
 * rendered by React, so they are declared once in public/__forms.html (copied
 * to the publish folder by the build) and every submission is also posted
 * there in the background (see notify.ts).
 *
 * Keep this list and public/__forms.html in step: src/test/netlify-forms.test.ts
 * fails the build's test run if they differ.
 */
export const NETLIFY_FORMS = {
  /** The Contact page form. Every submission is also saved in /admin › Form submissions. */
  "website-request": [
    "reference",
    "firstName",
    "lastName",
    "email",
    "phone",
    "business",
    "location",
    "interest",
    "timeline",
    "message",
    "tags",
    "page",
    "source",
    "dashboard",
  ],
  /** Job applications from /careers. The resume itself stays in /admin › Careers. */
  "job-application": [
    "reference",
    "position",
    "firstName",
    "lastName",
    "email",
    "phone",
    "location",
    "experience",
    "certifications",
    "availability",
    "authorized",
    "resume",
    "message",
    "dashboard",
  ],
  /**
   * Edits and questions from the pre-launch website review (/site-review and
   * review mode on the live site), emailed to the web developer. The full
   * record, screenshot included, is in /admin › Launch readiness.
   */
  "site-review-edit": [
    "reference",
    "type",
    "page",
    "where",
    "marked",
    "note",
    "by",
    "screenshot",
    "dashboard",
  ],
} as const;

export type NetlifyFormName = keyof typeof NETLIFY_FORMS;
export type NetlifyFormFields<Form extends NetlifyFormName> = Partial<
  Record<(typeof NETLIFY_FORMS)[Form][number], string>
>;

/** Netlify's spam trap: declared on every form, left empty by real submissions. */
export const NETLIFY_HONEYPOT = "bot-field";

/** The static file the definitions live in, and the address submissions are posted to. */
export const NETLIFY_FORMS_PATH = "/__forms.html";
