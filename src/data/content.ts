/**
 * Page copy transcribed verbatim from https://www.rightanglesolutionsinc.com/
 * (Home, About Us, Why Choose Us, Contact, Privacy Policy, Terms & Conditions).
 */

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
      "In a world driven by short-term gains, RAS stands apart. For more than two decades we’ve invested in long-term stability—in our team, our finances, and our operations—so we’re here for you today, tomorrow, and well into the future.",
      "Challenging environments. High expectations. Critical outcomes. That’s where we deliver—and why our partners stay with us across careers, not just projects.",
    ],
  },
  leader: {
    eyebrow: "CEO",
    name: "Duane E. Cook",
    bio: "Duane E. Cook founded Right Angle Solutions with a steadfast commitment to integrity, safety, and practical solutions. A seasoned leader in facilities management, he built RAS from a hands-on start into the trusted “easy button” for its clients—putting long-term partnerships ahead of quick transactions, pricing transparently, and holding every project to the highest standard. His straightforward, results-driven approach and dedication to understanding each partner’s goals have earned him lasting respect across the industry.",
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
    hero: img("about-environment"),
    legacy: img("footer-partner"),
    leadership: img("about-dark"),
  },
};

export const values = [
  {
    title: "Serve with Consistency",
    text: "Dependable, high-quality work every time—done right the first time. And if we ever fall short, we make it right and stand behind our work. Consistency builds trust, and there is no substitute for quality.",
  },
  {
    title: "Act with Integrity",
    text: "Honesty and transparency in everything we do, including fair, accurate pricing. We may not always be the lowest cost, but we always deliver exceptional value and a “no surprises” experience.",
  },
  {
    title: "Deliver with Assurance of Safety",
    text: "The safety of our team, our partners, and the public is paramount. Through training, communication, and reinforcement, we reduce risk in everything we do—because our goal is for everyone to go home healthy and safe.",
  },
  {
    title: "Cultivate Lasting Relationships",
    text: "People make everything possible. We take the time to understand you, your goals, and your organization—then work toward them together. We build partnerships that last across careers, not just projects.",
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
  text: "Licensed, bonded, and insured beyond regulatory requirements—with the people, expertise, and execution to deliver complex work anywhere in the country.",
  label: "Partner with RAS",
  coast: {
    title: "Nationwide reach. Rapid response.",
    text: "A skilled, agile team with regional offices licensed across the country—known for rapid response and unwavering reliability wherever our partners need us.",
  },
  safety: {
    eyebrow: "Safety first",
    title: "Everyone goes home safe.",
    text: "We are licensed, bonded, and insured beyond all regulatory requirements. As our partner, you can always expect professional, uniformed, trained team members on site with modern equipment—every day.",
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
    hero: img("why-hero"),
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
  {
    name: "Glenn R.",
    role: "President / CEO | Environmental Technologies",
    quote:
      "I wholeheartedly recommend RAS for their 25 years of exceptional service, consistently delivering innovative, cost-effective solutions and a comprehensive approach to stormwater, wastewater, and infrastructure challenges.",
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
    image: "/images/logos/partner-fire-research.png",
    href: "https://fireresearch.com/",
    dark: true,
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
    image: "/images/logos/partner-patterson-fans.png",
    href: "https://www.pattersonfan.com/",
    dark: true,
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
    kicker: "Get help now: 855-218-0440",
    title: "24-Hour Emergency Service",
    label: "Request Service",
  },
  careers: {
    title: "Join Our Team",
    text: "If you’re interested in joining our team, explore our current job openings.",
    label: "Apply Now",
  },
  images: {
    hero: img("contact-hero"),
    map: "/images/ras/ras-coverage-map.png",
    emergency: img("environment-crew"),
    careers: img("safety-environmental-team"),
  },
};

export const offices = [
  {
    name: "Corporate Headquarters",
    lines: ["3818 E Coronado Street", "Ste 100", "Anaheim CA, 92807"],
    href: "https://www.google.com/maps/place/3818+E+Coronado+StreetSte+100+Anaheim+CA%2C+92807",
    states: [] as string[],
  },
  {
    name: "Southeast Regional Office",
    lines: ["Licensed to Serve: GA, FL, SC, TN, KY, VA, AR, LA"],
    href: "https://www.google.com/maps/place/Licensed+to+Serve%3A+GA%2C+FL%2C+SC%2C+TN%2C+KY%2C+VA%2C+AR%2C+LA",
    states: ["GA", "FL", "SC", "TN", "KY", "VA", "AR", "LA"],
  },
  {
    name: "West Regional Office",
    lines: ["Licensed to Serve: WA, OR, CA, NV, UT, ID, MT"],
    href: "https://www.google.com/maps/place/Licensed+to+Serve%3A+WA%2C+OR%2C+CA%2C+NV%2C+UT%2C+ID%2C+MT",
    states: ["WA", "OR", "CA", "NV", "UT", "ID", "MT"],
  },
  {
    name: "Southwest Regional Office",
    lines: ["Licensed to Serve: NM, TX"],
    href: "https://www.google.com/maps/place/Licensed+to+Serve%3A+NM%2C+TX",
    states: ["NM", "TX"],
  },
  {
    name: "Midwest Regional Office",
    lines: ["Licensed to Serve: NE"],
    href: "https://www.google.com/maps/place/Licensed+to+Serve%3A+NE",
    states: ["NE"],
  },
  {
    name: "Northeast Regional Office",
    lines: ["Licensed to Serve: MD, PA"],
    href: "https://www.google.com/maps/place/Licensed+to+Serve%3A+MD%2C+PA",
    states: ["MD", "PA"],
  },
];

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
  { type: "p", text: "6315 Pedley Road" },
  {
    type: "p",
    text: "Jurupa Valley, CA 92509",
    href: "https://www.google.com/maps/place/6315+Pedley+Road++Jurupa+Valley%2C+CA+92509",
  },
  {
    type: "p",
    text: "Email: service@rightanglesolutionsinc.com",
    href: "mailto:service@rightanglesolutionsinc.com",
  },
  { type: "p", text: "Phone: (951)-934-3081", href: "tel:9519343081" },
];

export const privacyPolicy: LegalDocument = {
  eyebrow: "Right Angle Solutions, Inc.®",
  title: "Privacy Policy",
  effectiveDate: "May 21, 2025",
  sections: [
    {
      title: "Who we are",
      blocks: [
        {
          type: "p",
          text: "Right Angle Solutions, Inc.® (“we,” “us,” or “our”) respects your privacy and is committed to protecting it through this Privacy Policy. This Policy explains how we collect, use, disclose, and safeguard your information when you visit our website [https://www.rightanglesolutions.com] (the “Site”).",
        },
        {
          type: "p",
          text: "By using the Site, you agree to the practices described in this Privacy Policy. If you do not agree, please do not use the Site.",
        },
      ],
    },
    {
      title: "1. Information We Collect",
      blocks: [
        { type: "p", text: "We may collect the following types of information:" },
        { type: "h", text: "a. Personal Information" },
        { type: "p", text: "Information you voluntarily provide to us when you:" },
        {
          type: "ul",
          items: [
            "Fill out a contact form",
            "Subscribe to a newsletter",
            "Request information or support",
          ],
        },
        { type: "p", text: "This may include:" },
        {
          type: "ul",
          items: [
            "Name",
            "Email address",
            "Phone number",
            "Company name",
            "Any other information you provide",
          ],
        },
        { type: "h", text: "b. Non-Personal Information" },
        {
          type: "p",
          text: "We may automatically collect certain information when you visit our Site, including:",
        },
        {
          type: "ul",
          items: [
            "IP address",
            "Browser type and version",
            "Device type",
            "Pages visited and time spent",
            "Referring website addresses",
          ],
        },
        {
          type: "p",
          text: "This information is used for analytics and to improve user experience.",
        },
      ],
    },
    {
      title: "2. How We Use Your Information",
      blocks: [
        { type: "p", text: "We use the information we collect for the following purposes:" },
        {
          type: "ul",
          items: [
            "To respond to your inquiries and provide customer service",
            "To send you newsletters, updates, or marketing communications (if opted in)",
            "To improve the functionality and performance of our Site",
            "To comply with legal obligations",
          ],
        },
      ],
    },
    {
      title: "3. Sharing of Information",
      blocks: [
        {
          type: "p",
          text: "We do not sell, rent, or trade your personal information. We may share your information with:",
        },
        {
          type: "ul",
          items: [
            "Trusted service providers who assist with business operations (e.g., email platforms, analytics services)",
            "Legal authorities if required by law or to protect our rights and safety",
          ],
        },
      ],
    },
    {
      title: "4. Cookies and Tracking Technologies",
      blocks: [
        {
          type: "p",
          text: "We use cookies and similar technologies to enhance your experience on our Site. Cookies may be used to:",
        },
        {
          type: "ul",
          items: [
            "Remember your preferences",
            "Understand usage patterns through analytics tools (e.g., Google Analytics)",
          ],
        },
        {
          type: "p",
          text: "You can manage your cookie preferences through your browser settings.",
        },
      ],
    },
    {
      title: "5. Data Security",
      blocks: [
        {
          type: "p",
          text: "We implement reasonable security measures to protect your personal information from unauthorized access, alteration, disclosure, or destruction. However, no internet transmission is completely secure. Use the Site at your own risk.",
        },
      ],
    },
    {
      title: "6. Your Choices and Rights",
      blocks: [
        {
          type: "p",
          text: "Depending on your location, you may have certain rights regarding your personal data, including:",
        },
        {
          type: "ul",
          items: [
            "Accessing the personal information we hold about you",
            "Requesting corrections or deletion of your information",
            "Withdrawing consent for communications at any time",
          ],
        },
        { type: "p", text: "To exercise your rights, contact us using the information below." },
      ],
    },
    {
      title: "7. Third-Party Links",
      blocks: [
        {
          type: "p",
          text: "Our Site may contain links to third-party websites. We are not responsible for the content or privacy practices of those sites. Please review their privacy policies before providing personal information.",
        },
      ],
    },
    {
      title: "8. Children’s Privacy",
      blocks: [
        {
          type: "p",
          text: "Our Site is not intended for use by children under the age of 13, and we do not knowingly collect personal information from children.",
        },
      ],
    },
    {
      title: "9. Changes to This Policy",
      blocks: [
        {
          type: "p",
          text: "We may update this Privacy Policy from time to time. When we do, we will revise the “Effective Date” at the top. Continued use of the Site after changes are posted means you accept the updated Policy.",
        },
      ],
    },
    {
      title: "10. Contact Us",
      blocks: [
        {
          type: "p",
          text: "If you have any questions or concerns about this Privacy Policy or your personal data, please contact us:",
        },
        ...legalContact,
      ],
    },
  ],
};

export const termsConditions: LegalDocument = {
  eyebrow: "Right Angle Solutions, Inc.®",
  title: "Terms & Conditions",
  effectiveDate: "May 21, 2025",
  sections: [
    {
      title: "Who we are",
      blocks: [
        {
          type: "p",
          text: "Welcome to Right Angle Solutions, Inc.® (“we,” “our,” “us”). These Terms and Conditions (“Terms”) govern your use of our website located at [https://www.rightanglesolutions.com] (the “Site”) and any related services provided by Right Angle Solutions.",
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
