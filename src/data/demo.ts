/**
 * Sample data for presenting the /admin Client Portal. Companies and people are
 * fictional (example.com emails, 555 numbers). Sample records use ids starting
 * with "demo-" so they can be removed without touching real data; sample
 * analytics are generated on the fly and layered on top of real traffic.
 */
import {
  emptyDay,
  pacificDate,
  pacificHour,
  tagsFor,
  type DayStats,
  type SubmissionContext,
  type Submission,
  type SubmissionStatus,
} from "./admin";

export const isDemoId = (id: string) => id.startsWith("demo-");

const ago = (now: number, hours: number) => new Date(now - hours * 3_600_000).toISOString();

type DemoRequest = [
  first: string,
  last: string,
  business: string,
  interest: string,
  message: string,
  hoursAgo: number,
  status: SubmissionStatus,
  read: boolean,
  notes?: string,
];

const REQUESTS: DemoRequest[] = [
  [
    "Thomas",
    "Reyes",
    "Coastal Cold Chain",
    "Support",
    "We need six skilled technicians for a three-week remodel at our Fontana facility starting January 5. Mix of electrical and general trades.",
    0.5,
    "new",
    false,
  ],
  [
    "Marcus",
    "Bell",
    "Harborview Distribution Center",
    "Services",
    "Dock levelers on doors 14–22 keep failing. Looking for repairs plus a preventive maintenance program across our three Riverside buildings.",
    2,
    "new",
    false,
  ],
  [
    "Patricia",
    "Han",
    "Pacific Crest Medical Campus",
    "Safety",
    "We need confined space rescue standby for utility vault work during our January 12–16 shutdown. Two crews, day shift.",
    5,
    "new",
    true,
  ],
  [
    "Brian",
    "Foster",
    "Redline Motorsports Park",
    "Specialty",
    "Grandstand railings need repair and new fall protection before our season opener in March. Can you walk the site this month?",
    20,
    "new",
    true,
  ],
  [
    "Elena",
    "Ruiz",
    "Mesa Verde Cold Storage",
    "Sustainables",
    "The storm drain in our south lot backs up every time it rains. We need CCTV inspection and a repair quote before the wet season gets worse.",
    26,
    "in_progress",
    true,
    "Site walk scheduled Thursday 9:00 am — bring the CCTV crawler and hydro-jet truck.",
  ],
  [
    "James",
    "Whitaker",
    "Golden State Fulfillment",
    "Strategic",
    "Looking for one partner to manage maintenance programs across 11 distribution sites in California, Nevada and Arizona. Can we set up a call with your program team?",
    50,
    "in_progress",
    true,
    "Intro call held 12/18. Sending capability statement and multi-site program overview.",
  ],
  [
    "Robert",
    "Chen",
    "Summit Aerostructures",
    "Specialty",
    "Design-build tenant improvement for a 12,000 sq ft composites shop, including a structural steel mezzanine and structural welding.",
    74,
    "in_progress",
    true,
    "Drawings received. Estimating is working up a design-build proposal — due 12/30.",
  ],
  [
    "Kevin",
    "O’Brien",
    "Ironwood Steel Fabricators",
    "Becoming a Service Partner",
    "We’re an AWS-certified fabrication shop in Ontario, CA interested in subcontracting with RAS on structural and miscellaneous metals.",
    98,
    "new",
    true,
  ],
  [
    "Angela",
    "Moreno",
    "Canyon Ridge Unified School District",
    "Services",
    "Summer 2027 campus refresh across four schools: interior paint, flooring, and ADA parking restriping. Please send your contractor prequalification packet.",
    140,
    "new",
    true,
  ],
  [
    "Michelle",
    "Grant",
    "Northgate Retail Partners",
    "Other",
    "Parking lot sealcoat and restriping for three shopping centers in Orange County, ideally completed overnight.",
    168,
    "in_progress",
    true,
    "Quote sent 12/16 — following up Monday.",
  ],
  [
    "Dana",
    "Whitfield",
    "Lakeshore Water Authority",
    "Sustainables",
    "Lift station pump #2 has heavy vibration. We need an emergency evaluation and a rebuild quote.",
    216,
    "closed",
    true,
    "Crew responded same day. Pump rebuilt — invoice issued 12/14.",
  ],
  [
    "Sofia",
    "Patel",
    "Bayline Hotels Group",
    "Services",
    "HVAC failures at two of our properties. We’d like a preventive maintenance agreement for all five Southern California hotels.",
    290,
    "closed",
    true,
    "Proposal accepted. PM agreement starts January 1.",
  ],
  [
    "Hannah",
    "Lee",
    "Evergreen Biotech",
    "Safety",
    "We need an OSHA confined-space program audit and training for about 25 staff at our Irvine campus.",
    480,
    "closed",
    true,
    "Audit complete; training delivered 12/3.",
  ],
  [
    "Search",
    "Expert",
    "Rank1 Marketing",
    "Other",
    "Guaranteed #1 ranking on Google in 30 days!!! Reply now for a free audit.",
    60,
    "new",
    false,
  ],
];

/** Sample visit details, cycled through the sample requests. */
const DEMO_CONTEXTS: SubmissionContext[] = [
  {
    source: "google.com",
    landing: "/divisions/services",
    pages: 4,
    seconds: 96,
    device: "Desktop",
    browser: "Chrome",
    os: "Windows",
    city: "Riverside",
    region: "CA",
    country: "US",
  },
  {
    source: "Direct",
    landing: "/",
    pages: 2,
    seconds: 71,
    device: "Mobile",
    browser: "Safari",
    os: "iOS",
    city: "Irvine",
    region: "CA",
    country: "US",
  },
  {
    source: "linkedin.com",
    campaign: "q1-safety",
    landing: "/divisions/safety",
    pages: 6,
    seconds: 142,
    device: "Desktop",
    browser: "Edge",
    os: "Windows",
    city: "San Diego",
    region: "CA",
    country: "US",
  },
  {
    source: "bing.com",
    landing: "/markets/federal-defense",
    pages: 3,
    seconds: 118,
    device: "Tablet",
    browser: "Safari",
    os: "iOS",
    city: "Dallas",
    region: "TX",
    country: "US",
  },
];

export function demoSubmissions(now = Date.now()): Submission[] {
  return REQUESTS.map(
    ([first, last, business, interest, message, hours, status, read, notes], index) => {
      const fields = {
        firstName: first,
        lastName: last,
        email: `${first[0]?.toLowerCase()}${last.toLowerCase().replace(/[^a-z]/g, "")}@example.com`,
        phone: `(714) 555-01${String(10 + index).padStart(2, "0")}`,
        business,
        interest,
        message,
      };
      const spam = business === "Rank1 Marketing";
      return {
        id: `demo-s${String(index + 1).padStart(2, "0")}`,
        // W-9xx: never the same as a real reference (those start at W-1001).
        number: 900 + REQUESTS.length - index,
        createdAt: ago(now, hours),
        form: "contact",
        fields,
        status,
        read,
        spam,
        ...(spam ? { spamReason: "Message contains several links" } : {}),
        notes: notes ?? "",
        page: "/contact",
        tags: tagsFor(fields, false),
        context: DEMO_CONTEXTS[index % DEMO_CONTEXTS.length]!,
      };
    },
  );
}

/* ------------------------------------------------------------ Analytics -- */

/** Deterministic pseudo-random numbers so a given day always looks the same. */
function rng(seed: string) {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

const spread = (total: number, weights: Record<string, number>, random: () => number) => {
  const out: Record<string, number> = {};
  for (const [key, weight] of Object.entries(weights)) {
    const value = Math.round(total * weight * (0.8 + random() * 0.4));
    if (value > 0) out[key] = value;
  }
  return out;
};

const PAGES = {
  "/": 0.27,
  "/capabilities": 0.09,
  "/contact": 0.08,
  "/divisions": 0.06,
  "/divisions/services": 0.05,
  "/divisions/safety": 0.04,
  "/capabilities/emergency-response": 0.05,
  "/capabilities/stormwater-water-systems": 0.04,
  "/capabilities/facility-support-services": 0.035,
  "/markets/federal-defense": 0.04,
  "/about-us": 0.04,
  "/why-choose-us": 0.03,
  "/divisions/sustainables": 0.025,
  "/divisions/specialty": 0.025,
  "/markets": 0.02,
  "/capabilities/construction-renovation": 0.02,
  "/divisions/strategic": 0.015,
  "/divisions/support": 0.015,
  "/careers": 0.03,
};
const SOURCES = {
  Google: 0.44,
  Direct: 0.27,
  "linkedin.com": 0.07,
  Bing: 0.06,
  "sam.gov": 0.035,
  "yelp.com": 0.03,
  "indeed.com": 0.03,
  "chatgpt.com": 0.025,
  "facebook.com": 0.02,
};
const DEVICES = { Desktop: 0.58, Mobile: 0.37, Tablet: 0.05 };
const BROWSERS = { Chrome: 0.52, Safari: 0.31, Edge: 0.11, Firefox: 0.04, Other: 0.02 };
const COUNTRIES = { US: 0.94, CA: 0.02, MX: 0.015, GB: 0.006, Unknown: 0.02 };
const EVENT_RATES = {
  call_emergency: 0.012,
  call_office: 0.02,
  request_service: 0.026,
  form_submit: 0.009,
  email: 0.011,
  directions: 0.006,
  careers: 0.004,
  job_apply: 0.003,
  request_loaded: 0.024,
  request_sent: 0.011,
  request_abandoned: 0.012,
  request_new_tab: 0.002,
  form_start: 0.02,
  apply_start: 0.006,
  search: 0.03,
  accessibility: 0.004,
  download: 0.008,
  outbound: 0.01,
};

/** Where sample Request Service opens come from. */
const REQUEST_SPOTS: [string, string, string, number][] = [
  ["Header", "", "Request Service", 0.38],
  ["Page · Hero", "", "Request Service", 0.2],
  ["Overlay · Main menu", "Main menu", "Request Service", 0.12],
  ["Page · Partner band", "Ready when you are", "Request service online", 0.12],
  ["Footer", "Quick links", "Request Service", 0.08],
  ["Page · Send a message", "Prefer another way?", "Request service online", 0.1],
];
const SEARCHES = {
  "confined space rescue": 0.2,
  uei: 0.12,
  stormwater: 0.12,
  careers: 0.1,
  naics: 0.1,
  emergency: 0.1,
  dallas: 0.06,
  "cage code": 0.1,
  fencing: 0.05,
  welding: 0.05,
};

/** Where sample calls come from (placement and the section label around it). */
const CALL_SPOTS: [string, string, number][] = [
  ["Header · Emergency bar", "", 0.34],
  ["Page · Ways to connect", "Ways to connect", 0.12],
  ["Footer", "Contact", 0.14],
  ["Overlay · Main menu", "Main menu", 0.11],
  ["Page · Get help now", "Get help now", 0.07],
  ["Page · Offices", "Offices", 0.06],
  ["Page · Frequently asked questions", "Frequently asked questions", 0.05],
  ["Page · Send a message", "Send a message", 0.04],
  ["Page · Emergency response", "Emergency response", 0.07],
];
const CITIES: [string, string, string, number][] = [
  ["US", "CA", "Los Angeles", 0.16],
  ["US", "CA", "Anaheim", 0.1],
  ["US", "CA", "Riverside", 0.08],
  ["US", "TX", "Dallas", 0.1],
  ["US", "FL", "Orlando", 0.07],
  ["US", "GA", "Atlanta", 0.07],
  ["US", "ID", "Twin Falls", 0.05],
  ["US", "AZ", "Phoenix", 0.06],
  ["US", "NV", "Las Vegas", 0.05],
  ["US", "VA", "Arlington", 0.05],
  ["US", "WA", "Seattle", 0.04],
  ["US", "IL", "Chicago", 0.04],
  ["US", "NY", "New York", 0.04],
  ["CA", "ON", "Toronto", 0.02],
];
const pick = <T>(items: [...unknown[], number][], random: () => number) => {
  const total = items.reduce((sum, item) => sum + (item[item.length - 1] as number), 0);
  let roll = random() * total;
  for (const item of items) {
    roll -= item[item.length - 1] as number;
    if (roll <= 0) return item as unknown as T;
  }
  return items[0] as unknown as T;
};
const pickKey = (weights: Record<string, number>, random: () => number) =>
  pick<[string, number]>(Object.entries(weights), random)[0];
/** Weekday traffic by hour (Pacific): business hours dominate. */
const HOUR_WEIGHTS = [
  0.4, 0.3, 0.2, 0.2, 0.3, 0.8, 1.8, 3.2, 4.4, 5, 5.1, 4.8, 4.2, 4.7, 4.9, 4.5, 3.8, 2.8, 2.1, 1.8,
  1.6, 1.3, 0.9, 0.6,
];

/** A day of sample traffic; `visitors` is left empty — use the returned count. */
export function demoDay(date: string): { day: DayStats; visitorCount: number } {
  const random = rng(date);
  const day = emptyDay(date);
  const at = new Date(`${date}T12:00:00`);
  const age = Math.max(0, (Date.now() - at.getTime()) / 86_400_000);
  const weekend = [0, 6].includes(at.getDay());
  const trend = 1 + (90 - Math.min(age, 90)) / 150; // gentle growth toward today
  const isToday = date === pacificDate();
  const elapsed = isToday ? Math.max(0.08, (pacificHour() + 1) / 24) : 1;

  const visitorCount = Math.max(
    1,
    Math.round((weekend ? 22 : 48) * trend * (0.8 + random() * 0.45) * elapsed),
  );
  day.views = Math.round(visitorCount * (2.2 + random() * 0.9));
  day.pages = spread(day.views, PAGES, random);
  day.referrers = spread(day.views, SOURCES, random);
  day.devices = spread(day.views, DEVICES, random);
  day.browsers = spread(day.views, BROWSERS, random);
  day.countries = spread(day.views, COUNTRIES, random);
  for (const [name, rate] of Object.entries(EVENT_RATES)) {
    const expected = visitorCount * rate * 0.45;
    const value = Math.floor(expected + random());
    if (value > 0) day.events[name] = value;
  }
  const totalWeight = HOUR_WEIGHTS.reduce((sum, weight) => sum + weight, 0);
  const lastHour = isToday ? pacificHour() : 23;
  day.hours = HOUR_WEIGHTS.map((weight, hour) =>
    hour > lastHour
      ? 0
      : Math.round(((day.views * weight) / totalWeight) * (0.75 + random() * 0.5)),
  );

  // Entry pages, geography, engagement and site behaviour.
  day.sessions = Math.round(visitorCount * 1.08);
  day.entries = spread(day.sessions, PAGES, random);
  day.exits = spread(day.sessions, PAGES, random);
  day.regions = {};
  day.cities = {};
  for (const [country, region, city, weight] of CITIES) {
    const value = Math.round(day.views * weight * 0.9 * (0.75 + random() * 0.5));
    if (!value) continue;
    day.regions[`${country}-${region}`] = (day.regions[`${country}-${region}`] ?? 0) + value;
    day.cities[country === "US" ? `${city}, ${region}` : `${city}, ${region}, ${country}`] = value;
  }
  day.engagement = Object.fromEntries(
    Object.entries(day.pages).map(([path, views]) => {
      const n = Math.max(1, Math.round(views * 0.8));
      const deep = path.startsWith("/capabilities/") || path.startsWith("/divisions/");
      return [
        path,
        {
          n,
          seconds: Math.round(n * (deep ? 95 : 55) * (0.7 + random() * 0.6)),
          scroll: Math.round(n * (deep ? 62 : 48) * (0.8 + random() * 0.4)),
        },
      ];
    }),
  );
  const measured = Object.values(day.engagement).reduce((sum, row) => sum + row.n, 0);
  day.depth = [0.24, 0.27, 0.23, 0.26].map((share) => Math.round(measured * share));
  day.searches = spread(day.events["search"] ?? 0, SEARCHES, random);
  day.downloads = day.events["download"]
    ? { "RAS-Capability-Statement.pdf": day.events["download"] }
    : {};
  day.outbound = spread(
    day.events["outbound"] ?? 0,
    { "sam.gov": 0.4, "cslb.ca.gov": 0.35, "linkedin.com": 0.25 },
    random,
  );
  if (random() > 0.75) day.campaigns = { "q1-safety": 1 + Math.floor(random() * 4) };

  if (isToday) {
    const paths = Object.keys(PAGES);
    const devices = ["Desktop", "Desktop", "Mobile", "Mobile", "Tablet"];
    day.recent = Array.from({ length: 14 }, (_, index) => ({
      t: new Date(Date.now() - (index * 9 + Math.floor(random() * 6)) * 60_000).toISOString(),
      path: paths[Math.floor(random() * paths.length)] ?? "/",
      device: devices[Math.floor(random() * devices.length)] ?? "Desktop",
      country: random() > 0.06 ? "US" : "CA",
      place: (() => {
        const [country, region, city] = pick<[string, string, string, number]>(CITIES, random);
        return country === "US" ? `${city}, ${region}` : `${city}, ${region}, ${country}`;
      })(),
    }));
  }
  // Sample call / email / directions log entries that match the counts above.
  const lastHourForLog = isToday ? pacificHour() : 23;
  const contactEvents: [string, "call" | "email" | "map"][] = [
    ["call_emergency", "call"],
    ["call_office", "call"],
    ["email", "email"],
    ["directions", "map"],
  ];
  day.contacts = contactEvents
    .flatMap(([event, kind]) =>
      Array.from({ length: day.events[event] ?? 0 }, (_, index) => {
        const [placement, section] = pick<[string, string, number]>(CALL_SPOTS, random);
        const [country, region, city] = pick<[string, string, string, number]>(CITIES, random);
        const device = pickKey(DEVICES, random);
        const mobile = device !== "Desktop";
        const hour = Math.min(lastHourForLog, 7 + Math.floor(random() * 11));
        const at = new Date(
          `${date}T${String(hour).padStart(2, "0")}:${String(Math.floor(random() * 60)).padStart(2, "0")}:00-08:00`,
        );
        const path =
          event === "call_emergency" && random() > 0.5
            ? "/capabilities/emergency-response"
            : pickKey(PAGES, random);
        return {
          t: at.toISOString(),
          kind,
          event,
          target:
            kind === "call"
              ? event === "call_emergency"
                ? "+18552180440"
                : "+19519343081"
              : kind === "email"
                ? "service@rightanglesolutionsinc.com"
                : "map",
          line:
            event === "call_emergency"
              ? "24/7 Emergency"
              : event === "call_office"
                ? "Office"
                : kind === "email"
                  ? "service@rightanglesolutionsinc.com"
                  : "Corporate office",
          path,
          title: "Right Angle Solutions",
          placement,
          section,
          label:
            kind === "call"
              ? event === "call_emergency"
                ? "(855) 218-0440"
                : "(951) 934-3081"
              : "",
          device,
          browser: pickKey(BROWSERS, random),
          os: mobile ? (random() > 0.45 ? "iOS" : "Android") : random() > 0.3 ? "Windows" : "macOS",
          country,
          region,
          city,
          viewport: mobile ? "390×844" : "1440×900",
          scroll: Math.round(random() * 100),
          seconds: Math.round(8 + random() * 220),
          pages: 1 + Math.floor(random() * 5),
          landing: pickKey(PAGES, random),
          source: pickKey(SOURCES, random),
          campaign: "",
          language: "en-US",
          input: mobile ? ("touch" as const) : ("mouse" as const),
          hour,
          visitor: `demo${index}${Math.floor(random() * 1e6)}`,
        };
      }),
    )
    .sort((a, b) => b.t.localeCompare(a.t));

  // Sample Request Service opens and sends, matching the counts above.
  day.requests = (["request_service", "request_sent"] as const)
    .flatMap((event) =>
      Array.from({ length: day.events[event] ?? 0 }, (_, index) => {
        const [placement, section, label] = pick<[string, string, string, number]>(
          REQUEST_SPOTS,
          random,
        );
        const [country, region, city] = pick<[string, string, string, number]>(CITIES, random);
        const device = pickKey(DEVICES, random);
        const mobile = device !== "Desktop";
        const hour = Math.min(lastHourForLog, 7 + Math.floor(random() * 11));
        return {
          t: new Date(
            `${date}T${String(hour).padStart(2, "0")}:${String(Math.floor(random() * 60)).padStart(2, "0")}:00-08:00`,
          ).toISOString(),
          kind: "request" as const,
          event,
          target: "jobber",
          line: "Request Service",
          path: pickKey(PAGES, random),
          title: "Right Angle Solutions",
          placement,
          section,
          label,
          device,
          browser: pickKey(BROWSERS, random),
          os: mobile ? (random() > 0.45 ? "iOS" : "Android") : random() > 0.3 ? "Windows" : "macOS",
          country,
          region,
          city,
          viewport: mobile ? "390×844" : "1440×900",
          scroll: Math.round(random() * 100),
          seconds: Math.round(8 + random() * 180),
          pages: 1 + Math.floor(random() * 5),
          landing: pickKey(PAGES, random),
          source: pickKey(SOURCES, random),
          campaign: "",
          language: "en-US",
          input: mobile ? ("touch" as const) : ("mouse" as const),
          hour,
          visitor: `demo-r${index}${Math.floor(random() * 1e6)}`,
        };
      }),
    )
    .sort((a, b) => b.t.localeCompare(a.t));

  return { day, visitorCount };
}
