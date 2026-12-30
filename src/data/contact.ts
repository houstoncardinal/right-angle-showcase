/**
 * The single source of truth for how RAS contact details are written.
 *
 * - Phone numbers: "(855) 218-0440" for display, E.164 ("tel:+18552180440")
 *   for links. Every displayed number is a tracked tel: link.
 * - Email: lower-case full address, always a mailto: link.
 * - Postal addresses: "Street, Suite N" / "City, ST ZIP" (USPS style, no
 *   periods), and "City, ST" for satellite offices.
 *
 * This module has no imports so any data file can use it.
 */

export type PhoneLine = {
  /** Short name, e.g. "24/7 Emergency". */
  label: string;
  /** Display format: "(855) 218-0440". */
  display: string;
  /** E.164 link: "tel:+18552180440". */
  tel: string;
};

/** Formats any 10-digit US number as "(555) 555-5555". */
export function formatPhone(value: string): string {
  const digits = value.replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "");
  if (digits.length !== 10) return value;
  return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
}

/** "tel:+15555555555" for any 10-digit US number. */
export function telHref(value: string): string {
  const digits = value.replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "");
  return `tel:+1${digits}`;
}

const line = (label: string, number: string): PhoneLine => ({
  label,
  display: formatPhone(number),
  tel: telHref(number),
});

export const PHONES = {
  emergency: line("24/7 Emergency", "8552180440"),
  office: line("Office", "8334952622"),
} as const;

export const EMERGENCY_PHONE = PHONES.emergency.display;
export const EMERGENCY_TEL = PHONES.emergency.tel;
export const OFFICE_PHONE = PHONES.office.display;
export const OFFICE_TEL = PHONES.office.tel;

export const CONTACT_EMAIL = "service@rightanglesolutionsinc.com";
/** Secondary, general-inquiries address. */
export const INFO_EMAIL = "info@rightanglesolutionsinc.com";

export type PostalAddress = {
  street: string;
  suite?: string;
  city: string;
  region: string;
  postal: string;
};

/** "3818 E Coronado Street, Suite 100" / "Anaheim, CA 92807". */
export const addressLines = (address: PostalAddress): [string, string] => [
  address.suite ? `${address.street}, ${address.suite}` : address.street,
  `${address.city}, ${address.region} ${address.postal}`,
];
export const addressLine = (address: PostalAddress) => addressLines(address).join(", ");
export const mapsUrl = (query: string) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;

export const HQ_ADDRESS: PostalAddress = {
  street: "3818 E Coronado Street",
  suite: "Suite 100",
  city: "Anaheim",
  region: "CA",
  postal: "92807",
};
export const HEADQUARTERS_LINES = addressLines(HQ_ADDRESS);
export const HEADQUARTERS = addressLine(HQ_ADDRESS);
export const MAP_URL = mapsUrl(`Right Angle Solutions, ${HEADQUARTERS}`);
