/**
 * Page copy transcribed verbatim from https://www.rightanglesolutionsinc.com/
 * (Home, About Us, Why Choose Us, Contact, Privacy Policy, Terms & Conditions).
 */
import {
  EMERGENCY_PHONE,
  EMERGENCY_TEL,
  HEADQUARTERS_LINES,
  INFO_EMAIL,
  MAP_URL,
  OFFICE_PHONE,
  OFFICE_TEL,
} from "./contact";

const img = (name: string) => `/images/ras/${name}.jpg`;

/* ----------------------------------------------------------------- Home -- */

export const servicePartnerCta = {
  title: "Partner with RAS.",
  home: "Complex challenges deserve one accountable partner. Let’s talk about what your operation needs next.",
  about:
    "Ready for a partner that shows up? Let’s talk about your facilities, your goals, and what’s next.",
  why: "Licensed, bonded, insured—and built for the long term. Let’s talk about what your operation needs next.",
  divisions:
    "Six divisions. One relationship. Let’s talk about the capabilities your operation needs.",
};

/* ---------------------------------------------------------------- About -- */

export const about = {
  eyebrow: "About RAS",
  title: "More than a contractor. A long-term partner.",
  mission:
    "Right Angle Solutions delivers integrated construction, technical services, and workforce solutions to the most demanding commercial, industrial, and government organizations—with one accountable partner behind every result.",
  legacy: {
    title: "Built for the long haul.",
    paragraphs: [
      "In a world driven by short-term gains, RAS stands apart. For more than 17 years we’ve invested in long-term stability—in our team, our finances, and our operations—so we’re here for you today, tomorrow, and well into the future.",
      "Challenging environments. High expectations. Critical outcomes. That’s where we deliver—and why our partners stay with us across careers, not just projects.",
    ],
  },
  leader: {
    eyebrow: "CEO",
    name: "Duane E. Cook",
    bio: "Duane Cook, founder of Right Angle Solutions Inc.®, is a seasoned leader in facilities management who established the company with a steadfast commitment to integrity, safety, and practical solutions. Beginning with a hands-on approach, Duane developed RAS into the trusted “easy button” for clients, emphasizing long-term partnerships over quick transactions. Known for his transparency and dedication, he ensures every project meets the highest standards without overcharging, positioning RAS as a reliable partner in the commercial and industrial sectors. His commitment to understanding and aligning with partners’ goals has earned him respect in the industry for his straightforward, results-driven approach and dedication to fostering lasting collaborations.",
  },
  community: {
    eyebrow: "Giving back",
    title: "A stronger tomorrow, together.",
    paragraphs: [
      "There is no greater duty than supporting the people and organizations who enrich our communities. RAS reinvests in our hometowns—financially and with our time and energy—and salutes those on the front line making our world a little better and a lot more hopeful.",
      "We encourage our partners, employees, suppliers, friends, and families to get involved with the organizations they care about.",
    ],
    closing: "Together, we make a difference.",
  },
  images: {
    hero: "/images/field/site-briefing-team.jpg",
    legacy: img("footer-partner"),
    leadership: img("about-dark"),
  },
};

/** The four RAS values — headlines and descriptions kept to matching lengths so they align. */
export const values = [
  {
    title: "Serve with Consistency",
    text: "Dependable, high-quality work done right the first time, every time. If we ever fall short, we make it right and stand behind our work.",
  },
  {
    title: "Act with Integrity",
    text: "Honesty and transparency in everything we do, with fair, accurate pricing. Exceptional value and a “no surprises” experience on every job.",
  },
  {
    title: "Deliver with Safety",
    text: "The safety of our team, our partners, and the public comes first. Training and reinforcement reduce risk so everyone goes home healthy.",
  },
  {
    title: "Cultivate Partnerships",
    text: "We take the time to understand you, your goals, and your organization, then work toward them together in partnerships built to last.",
  },
];

export const communityPartners = [
  {
    name: "Disney VoluntEARS",
    image: "/images/logos/community-disney-voluntears.png",
    href: "https://disneyconnect.com/disneyland/our-impact/disney-voluntears/",
  },
  {
    name: "Feeding America",
    image: "/images/logos/community-feeding-america.png",
    href: "https://www.feedingamerica.org/",
  },
  {
    name: "Habitat for Humanity of Hall County",
    image: "/images/logos/community-habitat-hall-county.png",
    href: "https://www.habitat.org/",
  },
  {
    name: "St. Jude Children’s Research Hospital",
    image: "/images/logos/community-st-jude.png",
    href: "https://www.stjude.org/",
  },
  {
    name: "Waterkeeper Alliance",
    image: "/images/logos/community-waterkeeper.png",
    href: "https://waterkeeper.org/",
  },
  { name: "KUSC", image: "/images/logos/community-kusc.png", href: "https://www.kusc.org/" },
  {
    name: "Wounded Warrior Project",
    image: "/images/logos/community-wounded-warrior.png",
    href: "https://www.woundedwarriorproject.org/",
  },
];

/* -------------------------------------------------------- Why Choose Us -- */

export const why = {
  eyebrow: "Why choose RAS",
  title: "One accountable partner.",
  text: "Licensed, bonded and insured—with the people, expertise, and execution to deliver complex work anywhere in the country.",
  label: "Partner with RAS",
  coast: {
    title: "Nationwide reach. Rapid response.",
    text: "A skilled, agile team with field offices across the country—known for rapid response and unwavering reliability wherever our partners need us.",
  },
  safety: {
    eyebrow: "Safety first",
    title: "Everyone goes home safe.",
    text: "We are licensed, bonded and insured. As our partner, you can always expect professional, uniformed, trained team members on site with modern equipment—every day.",
    registrationsTitle: "Regulatory and Compliance Registration Numbers",
    promise: "Delivered with assurance of safety.",
  },
  industries: {
    title: "Industries we serve",
    text: "From logistics hubs to government facilities, our trained teams deliver high-quality results across nine industries—whatever the task at hand.",
  },
  testimonials: {
    eyebrow: "Partner perspectives",
    title: "Trusted by industry leaders.",
    text: "We act with integrity, honesty, and transparency—and our partners notice. Here’s what they say.",
  },
  images: {
    hero: "/images/field/crew-sunrise-equipment.jpg",
    map: "/images/ras/ras-coverage-map.png",
    safety: img("safety-priority"),
    industries: img("warehouse-construction"),
  },
};

export const industries = [
  "Warehousing & Logistics",
  "Local, State and Federal Government",
  "Automotive Manufacturing",
  "Commercial & Industrial",
  "Aerospace & Defense",
  "Retail Facilities",
  "Hospitality",
  "Amusement & Novel Venues",
  "Commercial Fleet Repair & Service Centers",
];

/** Reproduced exactly as published on the original site. */
export const testimonials = [
  {
    name: "Tom J.",
    role: "VP of Operations | Defense Contractor",
    quote:
      "RAS has been a vital partner to our business for over 15 years. There hasn’t been an instance that they have not performed to the highest degree possible.",
  },
  {
    name: "Rudy P.",
    role: "Director of Facilities | EV Vehicle Manufacturing",
    quote:
      "Working with Right Angle Solutions has become like working with an internal department of our company, except the function with agility and an efficiency that we do not possess. They continue to innovate and provide solutions to problems almost daily.",
  },
  {
    name: "William A.",
    role: "Senior Sourcing Specialist III | North American Amusement Park(s)",
    quote:
      "Not the cheapest, but by far the most professional and dedicated team we have found to date. The services they provide far outweigh the direct costs. They operate as Partners and not simply contractors. A++.",
  },
];

export const supplierPartners = [
  { name: "LVT", image: "/images/logos/partner-lvt.svg", href: "https://www.lvt.com/" },
  {
    name: "Renegade Steel Buildings",
    image: "/images/logos/partner-renegade-steel.png",
    href: "https://renegadesteelbuildings.com/",
  },
  {
    name: "Fire Research",
    image: "/images/logos/partner-fire-research-dark.png",
    href: "https://fireresearch.com/",
  },
  {
    name: "Rite-Hite",
    image: "/images/logos/partner-rite-hite.png",
    href: "https://www.ritehite.com/en/am",
  },
  {
    name: "Beacon Technology",
    image: "/images/logos/partner-beacon.png",
    href: "http://www.beacontechnology.com/",
  },
  {
    name: "Patterson Fans",
    image: "/images/logos/partner-patterson-fans-dark.png",
    href: "https://www.pattersonfan.com/",
  },
  {
    name: "Bluff Manufacturing",
    image: "/images/logos/partner-bluff-manufacturing.png",
    href: "https://bluffmanufacturing.com/",
  },
];

/* -------------------------------------------------------------- Contact -- */

export const contact = {
  eyebrow: "Contact",
  title: "How can we help you?",
  emergency: {
    kicker: `Get help now: ${EMERGENCY_PHONE}`,
    title: "24-Hour Emergency Service",
    label: "Request Service",
  },
  careers: {
    title: "Join Our Team",
    text: "If you’re interested in joining our team, explore our current job openings.",
    label: "Apply Now",
  },
  images: {
    hero: "/images/field/ras-fleet.jpg",
    map: "/images/ras/ras-coverage-map.png",
    emergency: img("environment-crew"),
    careers: "/images/field/crew-briefing-sunrise.jpg",
  },
};

/*
 * Offices, the headquarters and service areas live in /admin › Locations
 * (src/lib/locations/model.ts holds the types and the launch data).
 */

/** Contact form fields, as on the original Gravity Form. */
export const contactForm = {
  fields: {
    firstName: "First Name",
    lastName: "Last Name",
    email: "Email",
    business: "Business",
    phone: "Phone",
    interest: "Interested in?",
    message: "Message",
  },
};

/* ---------------------------------------------------------------- Legal -- */

export type LegalBlock =
  | { type: "p"; text: string; href?: string }
  | { type: "h"; text: string }
  | { type: "ul"; items: string[] };

export type LegalSection = { title: string; blocks: LegalBlock[] };

export type LegalDocument = {
  eyebrow: string;
  title: string;
  effectiveDate: string;
  sections: LegalSection[];
};

const legalContact: LegalBlock[] = [
  { type: "p", text: "Right Angle Solutions, Inc.®" },
  { type: "p", text: HEADQUARTERS_LINES[0] },
  { type: "p", text: HEADQUARTERS_LINES[1], href: MAP_URL },
  { type: "p", text: `Email: ${INFO_EMAIL}`, href: `mailto:${INFO_EMAIL}` },
  { type: "p", text: `Phone: ${OFFICE_PHONE}`, href: OFFICE_TEL },
  { type: "p", text: `Toll-free: ${EMERGENCY_PHONE}`, href: EMERGENCY_TEL },
];

/**
 * Written to match what this website actually does (see src/lib/analytics.ts,
 * admin-api.ts, careers-api.ts, form-security.ts and upload-security.ts).
 * Update it whenever data collection, storage or service providers change —
 * for example, when the Supabase database is connected.
 */
export const privacyPolicy: LegalDocument = {
  eyebrow: "Right Angle Solutions, Inc.®",
  title: "Privacy Policy",
  effectiveDate: "December 24, 2026",
  sections: [
    {
      title: "Privacy at a glance",
      blocks: [
        {
          type: "p",
          text: "Right Angle Solutions, Inc.® (“RAS,” “we,” “us,” or “our”) respects your privacy. This Privacy Policy explains what information we collect through www.rightanglesolutionsinc.com and its related pages, forms and services (the “Site”), why we collect it, how we protect it, and the choices and rights you have.",
        },
        {
          type: "ul",
          items: [
            "We never sell your personal information, and we never share it for cross-context behavioral (targeted) advertising.",
            "We collect information to respond to you, to deliver and schedule services, to consider job applicants, to keep the Site secure, and to give visitors and clients a better, more relevant experience.",
            "Our Site analytics are first-party and cookie-free: no advertising cookies, no third-party tracking pixels, and no cross-site profiles. If your browser sends a Do Not Track or Global Privacy Control signal, we turn analytics off.",
            "Everything you upload is security-scanned, and access to submissions is limited to RAS personnel who need it.",
            "You can ask to access, correct or delete your information at any time by contacting us.",
          ],
        },
      ],
    },
    {
      title: "1. Scope of this policy",
      blocks: [
        {
          type: "p",
          text: "This Policy applies to personal information we collect through the Site, including the contact form, the Request Service form, the careers pages and job applications, and your interactions with the Site. It does not apply to information collected offline or through other channels except where we say so, to information about our employees in their capacity as employees, or to third-party websites and services that we link to.",
        },
        {
          type: "p",
          text: "By using the Site or submitting a form, you acknowledge that you have read this Policy. If you do not agree with it, please do not use the Site or submit information through it.",
        },
      ],
    },
    {
      title: "2. Information we collect",
      blocks: [
        { type: "h", text: "a. Information you give us" },
        {
          type: "ul",
          items: [
            "Contact form: your first and last name, work email, phone number, company or organization, project location, the services you are interested in, your timeline, and the project details you choose to share.",
            "Service requests: the contact, property and work details you enter in our Request Service form, which is provided and processed by our scheduling provider, Jobber (see Section 5).",
            "Job applications and our talent network: your name, email, phone number, city and state, years of experience, licenses and certifications, availability to start, whether you are authorized to work in the United States, an optional LinkedIn or portfolio link, your message, your resume (and anything it contains, such as work history and education), and the position you applied for.",
            "Communications: information you provide when you email, call or text us, or when you correspond with our team.",
          ],
        },
        {
          type: "p",
          text: "Please do not include sensitive information that we have not asked for—such as Social Security, driver’s license or financial account numbers, health information, or protected characteristics—in forms, messages or resumes.",
        },
        { type: "h", text: "b. Information collected automatically" },
        {
          type: "p",
          text: "When you visit the Site, our first-party analytics record how the Site is used so we can improve it. This includes:",
        },
        {
          type: "ul",
          items: [
            "Pages viewed, the time spent on each page, how far down the page you scrolled, and the page where your visit started and ended.",
            "How you arrived: the referring website or search engine and any campaign tags in the link.",
            "Interactions: clicks on phone numbers, email addresses, directions and the Request Service button (including where on the page they were clicked), searches on the Site, file downloads, links to other sites, accessibility settings used, and pages that could not be found.",
            "Device information: device type, browser, operating system, screen size and language.",
            "Approximate location (city, state or region, and country), derived from your IP address by our hosting provider or our IP-data provider, IPinfo.",
            "The organization associated with your network: when you visit from the network of a business, government agency, school or other organization (not a home or mobile internet provider), our IP-data provider tells us that organization’s name. We record it only as a daily count of visits per organization, so we can understand which organizations are interested in our services. It is never linked to your name, your form submissions or a profile of you.",
          ],
        },
        {
          type: "p",
          text: "Your IP address is used momentarily to derive approximate location and the organization associated with your network (which may involve sending it to IPinfo, our IP-data provider), to protect our forms from abuse, and to count unique visitors. For visitor counts we create a one-way, pseudonymous code from your IP address and browser that changes every day, so it cannot identify you or follow you from one day to the next. We do not store your IP address in our analytics. When you submit a form, a summary of that visit (for example, how you found us and how many pages you viewed) is attached to your submission so we can route and understand it.",
        },
        { type: "h", text: "c. Information from other sources" },
        {
          type: "p",
          text: "We may receive information about you from job boards such as Indeed when you apply there, from references or recruiters you direct to us, from our service providers, and from publicly available professional profiles you link us to.",
        },
      ],
    },
    {
      title: "3. How we use your information",
      blocks: [
        {
          type: "ul",
          items: [
            "To respond to your inquiries, route your message to the right team, and follow up by email, phone or text.",
            "To provide, schedule, quote and perform the services you request, and to manage our client relationships.",
            "To evaluate job applicants, communicate about open roles and interviews, and make hiring decisions.",
            "To provide our visitors and clients a better experience and to improve the relevance of our content—for example, understanding which services, markets and locations people are most interested in so we can improve our pages, navigation and communications.",
            "To operate, maintain and improve the Site, measure its performance, and fix problems.",
            "To protect the Site, our clients, applicants and RAS—including detecting and preventing spam, fraud, malicious files and abuse.",
            "To comply with legal, regulatory, contractual and record-keeping obligations, including those that apply to government contractors and employers, and to establish, exercise or defend legal claims.",
            "For any other purpose we describe to you when we collect the information, or with your consent.",
          ],
        },
        {
          type: "p",
          text: "Our content improvements are based on our own first-party data about how the Site is used. We do not build advertising profiles about you or use your information for cross-context behavioral advertising.",
        },
      ],
    },
    {
      title: "4. Cookies and browser storage",
      blocks: [
        {
          type: "p",
          text: "Our Site does not set cookies on visitors’ devices. We do not use advertising cookies, third-party analytics cookies or tracking pixels. We use limited browser storage that stays on your device:",
        },
        {
          type: "ul",
          items: [
            "Form drafts: if you start a form and leave the page, what you typed is kept in your browser tab’s session storage so you don’t lose it. It is never sent to us until you submit, and it is cleared when you submit, choose “Start over,” close the tab, or after 24 hours.",
            "Accessibility preferences: settings you choose in our accessibility panel (such as text size or contrast) are saved in your browser’s local storage so they apply on every page.",
            "Site notices: if you dismiss an announcement, that choice is remembered for your current browsing session.",
          ],
        },
        {
          type: "p",
          text: "Our typefaces are served from our own website, not a third-party font service. Third-party services that appear on the Site may receive your IP address and browser information and operate under their own privacy policies. Our interactive maps are provided by Mapbox: when a map loads, your browser contacts Mapbox to download the map, and Mapbox stores a random identifier in your browser’s local storage and sends Mapbox anonymous usage events so it can count map loads. The Jobber Request Service form may use Jobber’s own cookies or similar technologies to operate the form. You can block or delete cookies and site data in your browser settings; parts of third-party services may not work without them.",
        },
        {
          type: "p",
          text: "Do Not Track and Global Privacy Control: when your browser sends either signal, our Site analytics are turned off for your visit. Because we do not sell or share personal information, there is nothing further to opt out of, but we honor these signals as a valid opt-out request wherever the law recognizes them.",
        },
      ],
    },
    {
      title: "5. How we disclose information",
      blocks: [
        {
          type: "p",
          text: "We disclose personal information only as described below, and only as needed for the purposes in this Policy:",
        },
        {
          type: "ul",
          items: [
            "Service providers that host and operate the Site and process information on our behalf under contracts that limit their use of it, including our website hosting and form-delivery provider (Netlify), our database and file-storage provider (Supabase), our service-request and scheduling provider (Jobber), our map provider (Mapbox), our IP-data provider (IPinfo), email and communication providers, and IT and security providers. To check uploaded files against known malware, we may send a file’s one-way digital fingerprint (never the file itself) to a malware-reputation service.",
            "Within RAS, to the personnel and teams who need the information to respond to you, deliver services or make hiring decisions.",
            "Professional advisors, such as attorneys, accountants and auditors, under duties of confidentiality.",
            "Government authorities, courts or other parties when required by law, regulation, subpoena or legal process, including obligations that apply to federal contractors, or when we believe disclosure is necessary to protect the rights, property or safety of RAS, our clients, our personnel or others.",
            "A buyer, successor or other party in connection with a merger, acquisition, financing, reorganization or sale of all or part of our business, subject to this Policy’s protections.",
            "Anyone else with your direction or consent.",
          ],
        },
      ],
    },
    {
      title: "6. We never sell your information",
      blocks: [
        {
          type: "p",
          text: "RAS does not sell, rent, trade or license personal information to anyone, and we do not share personal information with third parties for cross-context behavioral advertising. We have not sold or shared personal information in the preceding 12 months, including the personal information of anyone under 16. We do not provide personal information to data brokers or advertising networks, and we do not disclose personal information to third parties for their own direct-marketing purposes.",
        },
      ],
    },
    {
      title: "7. Job applicants",
      blocks: [
        {
          type: "p",
          text: "When you apply for a position or join our talent network, we use your information to evaluate your qualifications, communicate with you about opportunities and interviews, verify information you provide, and comply with employment, equal-opportunity and government-contracting laws. Your question about authorization to work in the United States is used only to confirm employment eligibility as permitted by law, not to infer characteristics about you.",
        },
        {
          type: "p",
          text: "RAS is an equal opportunity employer. We do not use application information to discriminate on the basis of race, color, religion, sex, sexual orientation, gender identity, national origin, age, disability, protected veteran status or any other characteristic protected by law. We do not ask for protected-characteristic information through the Site; any voluntary self-identification requested later is kept separately from hiring decisions. Any background check or consumer report would occur only later in the process, with separate notice and your written authorization as required by law.",
        },
        {
          type: "p",
          text: "Resumes and attachments are security-scanned when received, stored with restricted access, and made available only to RAS personnel involved in hiring. We keep applications for the period required by law (see Section 10). You may ask us to withdraw your application at any time.",
        },
      ],
    },
    {
      title: "8. Government work and sensitive information",
      blocks: [
        {
          type: "p",
          text: "Our website forms are not designed for, and must not be used to send, classified information, Controlled Unclassified Information (CUI), Federal Contract Information that requires safeguarding, export-controlled technical data (ITAR or EAR), payment card or bank details, or protected health information. Contracting officers and partners who need to exchange this kind of information should contact our government contracting point of contact so we can arrange an appropriate, secure channel.",
        },
      ],
    },
    {
      title: "9. How we protect information",
      blocks: [
        {
          type: "p",
          text: "We use administrative, technical and physical safeguards designed to protect personal information, including:",
        },
        {
          type: "ul",
          items: [
            "Encrypted connections (HTTPS) for every page and form, with HTTP Strict Transport Security and modern browser security headers.",
            "Multi-layer security scanning of every uploaded file, which rejects macros, scripts, embedded programs, disguised file types and known malware before anything is stored.",
            "Protection against spam, automated abuse and forms submitted from other websites, using rate limits based on one-way, salted codes rather than raw IP addresses.",
            "Access to submissions limited to authorized RAS personnel, with files downloaded only for review and never executed or displayed by the Site.",
            "Service providers that maintain industry-standard security and are bound to protect the information they process for us.",
          ],
        },
        {
          type: "p",
          text: "No method of transmission or storage is completely secure, and we cannot guarantee absolute security. If we learn of a security incident that affects your personal information, we will notify you and the appropriate authorities as required by law.",
        },
      ],
    },
    {
      title: "10. How long we keep information",
      blocks: [
        {
          type: "p",
          text: "We keep personal information only as long as reasonably necessary for the purposes described in this Policy, and then delete or de-identify it. Our general retention periods are:",
        },
        {
          type: "ul",
          items: [
            "Inquiries and service requests: for the life of the business relationship and up to three years after our last interaction, or longer where a contract, warranty, or legal or regulatory obligation requires.",
            "Job applications and resumes: for at least four years after receipt, as required of California employers, and as long as needed to meet federal contractor record-keeping obligations; talent-network submissions are kept up to that period unless you ask us to remove them sooner, where the law allows.",
            "Site analytics: kept as aggregated daily statistics; the daily pseudonymous visitor codes cannot be linked across days.",
            "Abuse-prevention codes: kept only for the short window needed to enforce form rate limits (generally one hour).",
            "Information subject to a legal hold or needed to resolve a dispute: until the matter is resolved.",
          ],
        },
      ],
    },
    {
      title: "11. Your privacy rights and choices",
      blocks: [
        {
          type: "p",
          text: "Wherever you live in the United States, you may ask us to:",
        },
        {
          type: "ul",
          items: [
            "Tell you what personal information we have about you, how we got it, why we use it and who we disclose it to, and give you a copy of it in a portable format.",
            "Correct inaccurate personal information.",
            "Delete personal information we collected from you, subject to legal exceptions (for example, records we must keep as an employer or government contractor).",
            "Stop contacting you, or withdraw a job application.",
          ],
        },
        {
          type: "p",
          text: `To make a request, email ${INFO_EMAIL} with the subject “Privacy Request,” or call us toll-free at ${EMERGENCY_PHONE} or at ${OFFICE_PHONE}. To protect you, we will verify your identity—usually by confirming information you previously gave us—before acting on a request, and we will ask only for what we need to do so. You may use an authorized agent; we may require proof of the agent’s authority and verify your identity directly.`,
        },
        {
          type: "p",
          text: "We will confirm receipt within 10 business days and respond within 45 days. If we need more time (up to an additional 45 days), we will tell you why. If we deny a request, we will explain why; where your state provides a right to appeal, you may appeal by replying to our decision with the subject “Privacy Appeal,” and we will respond within the time your state’s law requires. We will never discriminate or retaliate against you for exercising your privacy rights.",
        },
      ],
    },
    {
      title: "12. California privacy rights",
      blocks: [
        {
          type: "p",
          text: "This section supplements this Policy for California residents, including job applicants, as required by the California Consumer Privacy Act, as amended by the California Privacy Rights Act (together, the “CCPA”), to the extent it applies to RAS. In the preceding 12 months we have collected the following categories of personal information, from the sources and for the purposes described in Sections 2 and 3:",
        },
        {
          type: "ul",
          items: [
            "Identifiers, such as your name, email address, phone number and IP address (used transiently, as described above).",
            "Customer records, such as your company, project location and the details of your request.",
            "Professional or employment-related information, such as work history, experience, licenses and certifications, availability and work authorization.",
            "Education information that you include in a resume.",
            "Internet or other electronic network activity, such as pages viewed and interactions with the Site.",
            "Approximate geolocation (city, region and country), not precise geolocation, and the name of the organization associated with your network, recorded only as aggregate daily counts.",
            "Inferences limited to the services, markets or roles you appear interested in, used only to respond to you and improve our content.",
          ],
        },
        {
          type: "p",
          text: "We disclose these categories for business purposes only to the categories of recipients in Section 5. We do not sell or share (as those terms are defined in the CCPA) any personal information, and we do not use or disclose sensitive personal information for purposes that would give you a right to limit its use under the CCPA. Your California rights include the rights to know, access, correct and delete your personal information, to opt out of sale and sharing (we do neither), to limit the use of sensitive personal information, and to be free from discrimination or retaliation for exercising your rights. Submit requests as described in Section 11.",
        },
        {
          type: "p",
          text: "California “Shine the Light” law: we do not disclose personal information to third parties for their own direct-marketing purposes.",
        },
      ],
    },
    {
      title: "13. Other state privacy rights",
      blocks: [
        {
          type: "p",
          text: "Residents of states with comprehensive privacy laws—including Colorado, Connecticut, Delaware, Indiana, Iowa, Kentucky, Maryland, Minnesota, Montana, Nebraska, New Hampshire, New Jersey, Oregon, Rhode Island, Tennessee, Texas, Utah and Virginia—may have rights to confirm whether we process their personal data, and to access, correct, delete and obtain a portable copy of it, to opt out of targeted advertising, sale and certain profiling, and to appeal our decision on a request. We do not sell personal data, use it for targeted advertising, or use it for profiling that produces legal or similarly significant effects. Nevada residents: we do not sell covered information. Submit requests and appeals as described in Section 11; we extend these rights to all U.S. visitors.",
        },
      ],
    },
    {
      title: "14. Communications",
      blocks: [
        {
          type: "p",
          text: "When you contact us or apply for a job, we may reply by email, phone or text message about your request or application. We do not send marketing emails or marketing text messages unless you have asked to receive them, and you can opt out of any communication by following the instructions in the message, replying “STOP” to a text, or contacting us. Message and data rates may apply to texts. Even if you opt out of marketing, we may still send messages about your request, project or application.",
        },
      ],
    },
    {
      title: "15. Children’s privacy",
      blocks: [
        {
          type: "p",
          text: "The Site is intended for businesses, public agencies and job seekers. It is not directed to children under 16, and we do not knowingly collect personal information from them. If you believe a child has provided us personal information, please contact us and we will delete it.",
        },
      ],
    },
    {
      title: "16. Third-party links and services",
      blocks: [
        {
          type: "p",
          text: "The Site links to and embeds services operated by others, such as Jobber, Indeed, Google Maps, LinkedIn and review sites. Their collection and use of your information is governed by their own privacy policies, not this one. We encourage you to review them before providing information.",
        },
      ],
    },
    {
      title: "17. Where information is processed",
      blocks: [
        {
          type: "p",
          text: "RAS is based in the United States, and the Site is intended for use in the United States. Information is processed and stored in the United States, where data-protection laws may differ from those in your country. By using the Site from outside the United States, you understand that your information will be transferred to and processed in the United States.",
        },
      ],
    },
    {
      title: "18. Changes to this policy",
      blocks: [
        {
          type: "p",
          text: "We may update this Policy as our Site, services or legal obligations change. When we do, we will post the updated Policy here and revise the effective date. If we make material changes to how we use personal information, we will provide additional notice—for example, on the Site—before the change takes effect.",
        },
      ],
    },
    {
      title: "19. Contact us",
      blocks: [
        {
          type: "p",
          text: "For questions about this Policy, our privacy practices, or to exercise your rights, contact:",
        },
        ...legalContact,
      ],
    },
  ],
};

export const termsConditions: LegalDocument = {
  eyebrow: "Right Angle Solutions, Inc.®",
  title: "Terms & Conditions",
  effectiveDate: "December 22, 2026",
  sections: [
    {
      title: "Who we are",
      blocks: [
        {
          type: "p",
          text: "Welcome to Right Angle Solutions, Inc.® (“we,” “our,” “us”). These Terms and Conditions (“Terms”) govern your use of our website located at www.rightanglesolutionsinc.com (the “Site”) and any related services provided by Right Angle Solutions.",
        },
        {
          type: "p",
          text: "By accessing or using the Site, you agree to be bound by these Terms. If you do not agree with these Terms, you may not access or use the Site.",
        },
      ],
    },
    {
      title: "1. Use of the Site",
      blocks: [
        {
          type: "p",
          text: "You agree to use the Site only for lawful purposes and in accordance with these Terms. You must not:",
        },
        {
          type: "ul",
          items: [
            "Use the Site in any way that violates any applicable local, national, or international law.",
            "Engage in any activity that could damage, disable, overburden, or impair the functionality of the Site.",
            "Attempt to gain unauthorized access to any part of the Site, user accounts, or systems connected to the Site.",
          ],
        },
      ],
    },
    {
      title: "2. Intellectual Property",
      blocks: [
        {
          type: "p",
          text: "All content on this Site, including but not limited to text, images, graphics, logos, and software, is the property of Right Angle Solutions, Inc.® or its licensors and is protected by intellectual property laws. You may not reproduce, distribute, or otherwise use any content without our prior written permission.",
        },
      ],
    },
    {
      title: "3. User Content",
      blocks: [
        {
          type: "p",
          text: "If you submit any content (e.g., messages, feedback, or materials) to the Site, you grant us a non-exclusive, royalty-free, perpetual, and worldwide license to use, reproduce, and display such content in connection with the Site and our services.",
        },
        {
          type: "p",
          text: "You are solely responsible for the content you submit and agree not to submit any material that is unlawful, defamatory, or infringing on any third party’s rights.",
        },
      ],
    },
    {
      title: "4. Third-Party Links",
      blocks: [
        {
          type: "p",
          text: "The Site may contain links to third-party websites or services. We are not responsible for the content, privacy practices, or terms of these third-party sites and do not endorse or make any representations about them. Accessing third-party websites is at your own risk.",
        },
      ],
    },
    {
      title: "5. Disclaimer of Warranties",
      blocks: [
        {
          type: "p",
          text: "The Site is provided “as is” and “as available,” without warranties of any kind, either express or implied. We do not guarantee that the Site will be uninterrupted, error-free, or free from viruses or other harmful components.",
        },
      ],
    },
    {
      title: "6. Limitation of Liability",
      blocks: [
        {
          type: "p",
          text: "To the maximum extent permitted by law, Right Angle Solutions shall not be liable for any direct, indirect, incidental, special, or consequential damages arising out of or in connection with your use or inability to use the Site.",
        },
      ],
    },
    {
      title: "7. Indemnification",
      blocks: [
        {
          type: "p",
          text: "You agree to indemnify and hold harmless Right Angle Solutions, its affiliates, and its officers, directors, employees, and agents from any claims, liabilities, damages, losses, and expenses, including reasonable attorneys’ fees, arising out of your violation of these Terms or your use of the Site.",
        },
      ],
    },
    {
      title: "8. Changes to These Terms",
      blocks: [
        {
          type: "p",
          text: "We reserve the right to update or modify these Terms at any time. Changes will become effective immediately upon posting to the Site. Your continued use of the Site after changes are posted constitutes your acceptance of the updated Terms.",
        },
      ],
    },
    {
      title: "9. Governing Law",
      blocks: [
        {
          type: "p",
          text: "These Terms are governed by and construed in accordance with the laws of the State of California, without regard to its conflict of law provisions.",
        },
      ],
    },
    {
      title: "10. Contact Us",
      blocks: [
        { type: "p", text: "If you have any questions about these Terms, please contact us at:" },
        ...legalContact,
      ],
    },
  ],
};

export const accessibilityStatement: LegalDocument = {
  eyebrow: "Right Angle Solutions, Inc.®",
  title: "Accessibility",
  effectiveDate: "December 22, 2026",
  sections: [
    {
      title: "Our commitment",
      blocks: [
        {
          type: "p",
          text: "Right Angle Solutions is committed to making this website usable by everyone, including people with visual, hearing, motor, cognitive, and neurological disabilities. We aim to meet the Web Content Accessibility Guidelines (WCAG) 2.1, Level AA, and we review the site as it grows.",
        },
      ],
    },
    {
      title: "Accessibility options",
      blocks: [
        {
          type: "p",
          text: "Select “Accessibility” in the red bar at the top of any page—or press Alt + A—to adjust the site to your needs. Your choices are saved on your device and apply on every page.",
        },
        {
          type: "ul",
          items: [
            "Text size up to 160%, a highly legible typeface (Atkinson Hyperlegible) and roomier text spacing",
            "High contrast, grayscale, highlighted links and a text-only (hide images) view",
            "Stop all animation and motion, a large cursor, strong keyboard focus outlines and a reading guide",
            "One-tap profiles for low vision, dyslexia, motion sensitivity, focus and keyboard navigation",
          ],
        },
      ],
    },
    {
      title: "Built-in features",
      blocks: [
        {
          type: "ul",
          items: [
            "A “Skip to content” link and full keyboard navigation, including menus and dialogs",
            "Semantic headings, landmarks and labels for screen readers such as JAWS, NVDA, VoiceOver and TalkBack",
            "Text alternatives for meaningful images",
            "Color contrast designed to meet WCAG AA, and layouts that reflow on phones and at 400% zoom",
            "Respect for your device’s “reduce motion” setting",
            "Phone, email and online request options, so you can reach us the way that works for you",
          ],
        },
      ],
    },
    {
      title: "Known limitations",
      blocks: [
        {
          type: "p",
          text: "Third-party services we link to—our online service-request hub and job listings—are provided by other platforms and may not fully meet the same standards. If you need any of this content in another format, we’ll provide it.",
        },
      ],
    },
    {
      title: "Get help or give feedback",
      blocks: [
        {
          type: "p",
          text: "If anything on this site is difficult to use, please tell us. We’ll help you get the information or service you need and work to fix the problem.",
        },
        { type: "p", text: `Email: ${INFO_EMAIL}`, href: `mailto:${INFO_EMAIL}` },
        { type: "p", text: `Phone: ${OFFICE_PHONE}`, href: OFFICE_TEL },
        {
          type: "p",
          text: `24/7 emergency line: ${EMERGENCY_PHONE}`,
          href: EMERGENCY_TEL,
        },
      ],
    },
  ],
};
