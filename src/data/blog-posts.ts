/**
 * The shipped RAS Insights articles. They're copied into storage the first
 * time the blog is read (see src/lib/blog-store.ts) and edited in
 * /admin › Blog from then on.
 *
 * Company facts come from the live credential records, never typed in:
 * `{{token}}` placeholders ({{cslb}}, {{federal}}, {{naics_count}} …) are
 * filled from /admin › Credentials when the article is served, and a line
 * whose credential isn't live is left out. Regulatory facts link to the
 * official source in each article's "Sources and standards" section.
 *
 * No client names, contract values or invented quotes.
 *
 * To ship a new version of an article, update it here with a new
 * `updatedAt`, and add the previous `updatedAt` to SHIPPED_REVISIONS: stored
 * copies that were never edited in the admin are then replaced.
 */
import { DEFAULT_AUTHOR, type BlogPost } from "./blog";

const UPDATED = "2026-12-23T08:00:00.000Z";
/** The emergency playbook was revised after UPDATED (wording only). */
const EMERGENCY_UPDATED = "2026-12-23T20:00:00.000Z";

const emergency: BlogPost = {
  id: "seed-emergency-first-24-hours",
  slug: "facility-emergency-response-first-24-hours",
  title: "Facility Emergency Response: A Playbook for the First 24 Hours",
  dek: "When a main breaks, a pump station fails or a storm floods a plant, the first day decides what the event will cost. Here’s how prepared facility leaders run it, hour by hour.",
  excerpt:
    "The first 24 hours of a facility emergency decide the cost, the downtime and the safety outcome. An hour-by-hour playbook, with the OSHA and EPA rules that apply.",
  category: "emergency-response",
  tags: [
    "Emergency response",
    "Business continuity",
    "Disaster recovery",
    "Critical infrastructure",
    "Confined space",
    "HAZWOPER",
  ],
  cover: {
    src: "/images/field/bypass-pump-night.jpg",
    alt: "Emergency bypass pump running at night during an RAS utility response",
    caption: "Temporary bypass pumping keeps flow moving while the permanent repair is planned.",
    focus: "50% 55%",
  },
  author: { ...DEFAULT_AUTHOR },
  body: `Facility emergency response is decided in the first 24 hours. When a water main breaks, a pump station fails, a spill reaches a drain or a storm floods a plant, the decisions made in the first few hours set the cost, the downtime and the safety outcome of everything that follows.

This playbook breaks the first day into four phases, with the checklists, safety rules and documentation experienced response teams rely on. It reflects how RAS crews have responded to infrastructure failures, flooding, spills and structural damage in active facilities since {{licensed_since}}. Each phase links to the OSHA and EPA requirements that apply.

:::takeaways Key takeaways
- The first hour is about people and isolation, not repairs. Stabilize, then call one accountable partner.
- Temporary systems (bypass pumping, containment and temporary power) restore function while the permanent fix is engineered.
- Confined spaces and hazardous materials are regulated work. Only trained, equipped crews should enter.
- Documentation from hour one protects insurance claims, regulatory reports and the after-action review.
- The best time to choose a 24/7 response partner is before the emergency, with a site walk and pre-agreed rates.
:::

## Why do the first 24 hours decide the outcome?

Damage compounds. Water spreads, contaminated material migrates and a stalled line idles every shift that depends on it. A one-hour delay at the start often becomes a one-week delay at the end.

The organizations that recover fastest share three habits. They isolate the problem quickly, they mobilize one capable team instead of five disconnected vendors, and they restore critical function before they start the permanent repair.

![RAS crew performing night utility work with a crane truck](/images/field/night-utility-work.jpg "Night work is routine in emergency response: the event sets the schedule, not the calendar.")

## Hour 0–1: Protect people, isolate the source and make one call

The first hour belongs to life safety and isolation. Resist the urge to start fixing things until the area is controlled.

- [ ] Account for everyone and clear the affected area.
- [ ] Isolate the source: shut valves, stop the process feeding the failure and de-energize equipment using your lockout/tagout procedure.
- [ ] Set a perimeter and keep unprotected people out of hazardous atmospheres and confined spaces.
- [ ] Notify your internal chain of command and any agencies your permits or spill plan require.
- [ ] Call your emergency response partner with the location, what failed and what is at risk.

:::warning Don’t send untrained staff into a hazard
Flooded vaults, sewer wet wells and damaged tanks can hold toxic or oxygen-deficient air. Under OSHA’s permit-required confined space rules, entry requires a permit, trained entrants and an attendant, atmospheric testing and a rescue plan before anyone goes in.
:::

If oil or a hazardous substance is released at or above its federal reportable quantity, report it to the [National Response Center](https://nrc.uscg.mil) at 1-800-424-8802. State and local agencies may require their own notifications, so keep those numbers in your spill plan.

## Hours 1–4: Assess, contain and mobilize

Once the scene is stable, the response team performs a structured assessment. What failed, why, and what will fail next if nothing changes? The answers drive a short, written action plan with clear owners.

### Contain before you repair

Containment limits environmental exposure and keeps the event from growing while equipment arrives. That might mean berms and absorbent booms for a spill, vacuum trucks for standing water or shoring for damaged structures.

### Mobilize in parallel

Mobilization should start while the assessment is still underway, not after it. Experienced responders stage pumps, hoses, generators, lighting and materials while the scope is being confirmed. RAS is built for this kind of [emergency response](/capabilities/emergency-response): crews, equipment and materials move together under one coordinator.

## Hours 4–12: Restore critical function with temporary systems

The goal of this phase is not the permanent repair. It is getting the operation working again, safely, so the permanent solution can be engineered correctly instead of rushed.

Common temporary measures include:

- Bypass pumping around a failed pump station, force main or gravity line.
- Temporary power and lighting for critical loads and night operations.
- Temporary containment, tanks or treatment for contaminated water.
- Shoring, barricades and traffic control to reopen access routes.
- Hazardous material handling by HAZWOPER-trained crews.

For water and wastewater systems, bypass pumping is often the most important decision of the day. A properly sized bypass keeps flow moving, prevents overflows and buys time for a clean repair. RAS self-performs this work on [water, wastewater and stormwater systems](/capabilities/stormwater-water-systems), so one team owns both the temporary system and the permanent fix.

Hazardous materials add rules of their own. OSHA’s HAZWOPER standard requires 40 hours of initial off-site training for general workers at hazardous waste cleanup sites, plus an 8-hour refresher every year. Waste leaving the site travels on a hazardous waste manifest under the generator’s EPA identification number. RAS holds {{epa}}.

In California, RAS works under {{cslb}}, with these classifications: {{cslb_classes}}.

[[cta]]

## Hours 12–24: Document, communicate and plan the permanent repair

By the second half of the first day, the emergency should be under control. Now the work shifts to documentation and planning.

Photograph everything before, during and after. Keep a timestamped log of decisions, crews, equipment and materials. These records support insurance claims, regulatory reports and cost recovery. They are also the backbone of an honest after-action review.

Communicate on a fixed rhythm. A short written update every few hours, sent to the same distribution list, prevents rumors and keeps leadership focused. Include what happened, what is stable, what is next and what decisions you need from them.

Finally, scope the permanent repair. Root cause matters here. Replacing a failed pump without understanding why it failed often guarantees a second emergency.

## How do you build a facility emergency response plan?

The best emergency responses look calm because the hard decisions were made months earlier. A practical facility emergency response plan answers a few questions in advance.

| What to prepare | Why it matters |
|---|---|
| Shutoff locations and as-built drawings | Isolation in minutes, not hours |
| A 24/7 call list with one primary partner | One call mobilizes crews, equipment and materials |
| Pre-agreed rates and a master service agreement | No procurement delays during the event |
| A site walk with your response partner | Responders arrive knowing access, hazards and critical loads |
| Confined space and rescue plans | Safe entry into vaults, tanks and wet wells |
| Spill reporting contacts | The right agencies notified on time |
| A communication template | Consistent updates to leadership, staff and regulators |

Review the plan every year and after every event. Facilities change, staff turn over and phone numbers go stale. Plans rarely fail because they were wrong; they fail because they were old.

![RAS environmental crew and vacuum trucks working at night](/images/ras/environment-crew.jpg "Vacuum trucks, crews and lighting staged together for an overnight response.")

## What should you look for in a 24/7 response partner?

Many vendors advertise emergency service. Fewer can deliver it at 3 a.m. on a holiday weekend. When you evaluate a partner, ask for specifics.

1. **A live 24/7/365 line.** You should reach a person who can dispatch, not a voicemail box.
2. **Self-performed crews across trades.** Each hand-off between subcontractors adds hours.
3. **Equipment they control.** Pumps, vacuum trucks, generators and containment that are owned or pre-arranged.
4. **Training that matches your hazards.** Ask for current training records, not a list of acronyms.
5. **The right licenses and insurance.** Confirm license classifications for the work and current insurance certificates.
6. **Experience in active facilities.** Responders must work around live operations, not shut them down.
7. **A single point of accountability.** One coordinator owns the response from first call to closeout.

RAS crews hold training and credentials including {{training}}. RAS is {{coverage}}, with contractor licenses or registrations in {{license_states}}. Every current credential is listed on our [credentials page](/why-choose-us#credentials).

:::note OSHA 10 and 30 are training, not certifications
OSHA’s 10-hour and 30-hour Outreach courses teach workers and supervisors to recognize and prevent hazards. Students receive a completion card; OSHA doesn’t certify workers through these courses. Ask for the cards.
:::

RAS crews hold {{cred:confined-space}} training for [entry and rescue](/divisions/safety), which matters whenever an emergency involves vaults, tanks or below-grade structures.

:::stats
24/7/365 | Emergency response line
{{license_state_count}} | States with RAS contractor licenses or registrations
{{training_count}} | Safety trainings and credentials held by RAS crews
Nationwide | Deployment capability
:::

## Preparedness is a competitive advantage

An emergency tests your systems, your people and your partners at the same time. Facilities that plan ahead protect their workers, their operations and their reputation. The ones that don’t pay for the difference in downtime.

If you want a second set of eyes on your plan, or a partner who will walk your site before something fails, [talk to our team](/contact). In an active emergency, call our 24/7 line at (855) 218-0440.

## Sources and standards

- [OSHA permit-required confined spaces, 29 CFR 1910.146](https://www.osha.gov/laws-regs/regulations/standardnumber/1910/1910.146)
- [OSHA confined spaces, including construction (29 CFR 1926 Subpart AA)](https://www.osha.gov/confined-spaces)
- [OSHA hazardous waste operations and emergency response (HAZWOPER), 29 CFR 1910.120](https://www.osha.gov/laws-regs/regulations/standardnumber/1910/1910.120)
- [OSHA control of hazardous energy (lockout/tagout), 29 CFR 1910.147](https://www.osha.gov/laws-regs/regulations/standardnumber/1910/1910.147)
- [OSHA Outreach Training Program (10- and 30-hour courses)](https://www.osha.gov/training/outreach)
- [National Response Center](https://nrc.uscg.mil)
- [EPA hazardous waste manifest system](https://www.epa.gov/hwgenerators/hazardous-waste-manifest-system)

Regulations are summarized as of December 2026. Confirm current requirements with the issuing agency.
`,
  faqs: [
    {
      question: "What should a facility do in the first hour of an emergency?",
      answer:
        "Protect people first: account for everyone, isolate the source by shutting valves and locking out equipment, set a perimeter and keep untrained staff out of hazardous atmospheres and confined spaces. Then make one call to your emergency response partner with the location, what failed and what is at risk.",
    },
    {
      question: "Does RAS respond to emergencies 24/7?",
      answer:
        "Yes. RAS provides 24/7/365 emergency response and support nationwide. Call (855) 218-0440 to reach a response coordinator who can mobilize crews, equipment and materials.",
    },
    {
      question: "What is bypass pumping and when is it needed?",
      answer:
        "Bypass pumping routes water or wastewater around a failed pump station, force main or pipeline using temporary pumps and hoses. It keeps flow moving, prevents overflows and gives time to engineer and complete a permanent repair safely.",
    },
    {
      question: "When does a spill have to be reported?",
      answer:
        "Releases of oil or hazardous substances at or above federal reportable quantities must be reported to the National Response Center at 1-800-424-8802. State and local rules may require additional notifications, so list every agency in your facility’s spill plan.",
    },
    {
      question: "Are OSHA 10 and OSHA 30 certifications?",
      answer:
        "No. OSHA’s 10-hour and 30-hour courses are part of its Outreach Training Program. They teach hazard recognition and prevention, and students receive a completion card, but OSHA does not certify workers through these courses.",
    },
    {
      question: "How can we prepare before an emergency happens?",
      answer:
        "Document shutoff locations and as-built drawings, keep a current 24/7 call list, put a master service agreement with pre-agreed rates in place, walk the site with your response partner, and review confined space, spill reporting and communication plans every year.",
    },
  ],
  related: [
    "/capabilities/emergency-response",
    "/capabilities/stormwater-water-systems",
    "/divisions/safety",
  ],
  cta: {
    variant: "emergency",
    headline: "Facing an emergency right now?",
    text: "Our 24/7/365 line reaches a live response coordinator who can mobilize crews, equipment and materials, day or night.",
  },
  seo: {
    title: "Facility Emergency Response: The First 24 Hours | RAS",
    description:
      "An hour-by-hour facility emergency response playbook: protect people, contain the event, restore operations, meet OSHA and EPA rules and choose a 24/7 partner.",
    keyword: "facility emergency response",
  },
  status: "published",
  publishAt: "2026-12-07T16:00:00.000Z",
  featured: false,
  createdAt: "2026-12-07T16:00:00.000Z",
  updatedAt: EMERGENCY_UPDATED,
};

const federal: BlogPost = {
  id: "seed-federal-contractor-checklist",
  slug: "how-to-choose-a-federal-facilities-contractor",
  title: "How to Choose a Federal Facilities Contractor: A Contracting Officer’s Checklist",
  dek: "Registrations, NAICS codes, cybersecurity, safety training and the ability to self-perform in an active installation. What to verify before award, and why each item matters.",
  excerpt:
    "A practical checklist for contracting officers and prime contractors: the registrations, NAICS codes, CMMC status and execution capabilities to verify before awarding federal facilities work.",
  category: "government",
  tags: [
    "Federal contracting",
    "Government contracting",
    "CMMC",
    "SAM registration",
    "NAICS codes",
    "Military installations",
  ],
  cover: {
    src: "/images/field/site-briefing-team.jpg",
    alt: "RAS supervisors in a site briefing before work at an active facility",
    caption:
      "Pre-task briefings align every crew member with the site’s security, safety and schedule requirements.",
    focus: "50% 40%",
  },
  author: { ...DEFAULT_AUTHOR },
  body: `Choosing a federal facilities contractor is a risk decision. The work happens inside active installations, often next to mission-critical operations, under security rules and on schedules that don’t move. A contractor who looks qualified on paper but can’t mobilize, self-perform or keep people safe becomes the agency’s problem.

This checklist reflects what contracting officers, contracting officer’s representatives and prime contractors verify before award. It starts with the records anyone can check online and ends with the execution capabilities that separate reliable partners from the rest.

:::takeaways Key takeaways
- Verify the basics first: an active SAM.gov registration, UEI and CAGE code.
- Confirm the solicitation’s NAICS code is in the contractor’s SAM.gov record, with the right size status.
- For DoD work, confirm the CMMC level, the SPRS record and the plan for NIST SP 800-171. Phase 1 self-assessments still apply; Phase 2 is suspended.
- Match safety training to the hazards on your site, not to a generic list.
- Self-performance, rapid mobilization and a single point of accountability predict on-time delivery.
:::

## Which registrations should you verify first?

These records take minutes to confirm and eliminate a surprising number of risks. Every federal facilities contractor should be able to provide them on request.

| Registration | What it confirms | Where to check |
|---|---|---|
| SAM.gov registration | The company is eligible to receive federal awards | [SAM.gov](https://sam.gov) entity search |
| UEI | The government’s unique entity identifier, which replaced the DUNS number on April 4, 2022 | SAM.gov |
| CAGE code | A facility identifier used across DoD and civilian agencies | SAM.gov |
| NAICS codes and size status | The industries the company is registered for, and whether it is small under each | [SBA Small Business Search](https://search.certifications.sba.gov) |
| PIEE | Access to DoD’s procurement and invoicing environment | The contractor’s [PIEE](https://piee.eb.mil) account |
| SPRS | DoD supplier risk and cybersecurity assessment records | [SPRS](https://www.sprs.csd.disa.mil) |
| Bonding capacity | The contractor can furnish performance and payment bonds at the contract’s size | The contractor’s SBA profile and its surety |

SAM.gov registrations must be renewed every year, so check the expiration date as well as the status. A lapsed registration can delay award or payment.

For reference, Right Angle Solutions maintains {{sam_ids}}. RAS carries bonding capacity of {{bonding}}.

Bonding matters most on construction. Under the Miller Act, federal construction contracts above the threshold in [FAR 28.102-1](https://www.acquisition.gov/far/28.102-1) require performance and payment bonds, so confirm the contractor’s per-contract and aggregate bonding levels before award.

## How do you check NAICS codes and size status?

Every solicitation names one NAICS code, and that code’s size standard decides who counts as small for a set-aside. The SBA publishes the standards in its [table of size standards](https://www.sba.gov/document/support-table-size-standards).

Before award, confirm the contractor lists the solicitation’s NAICS code in SAM.gov and, for a set-aside, that it qualifies as small under that code. The SBA’s Small Business Search shows a firm’s NAICS codes, size status and certifications on one profile.

RAS works under {{naics_count}} NAICS codes, with {{naics_primary}} as its primary code. They span building and civil construction, highway and specialty trades, environmental remediation, waste management and consulting, facilities support and equipment repair. The full list is on our [credentials page](/why-choose-us#credentials).

## How do you confirm cybersecurity readiness for defense work?

Even a facilities contract can involve Federal Contract Information (FCI): drawings, schedules, site access lists and correspondence. The Department of Defense’s Cybersecurity Maturity Model Certification (CMMC) program sets how contractors must protect it. (The department now also uses the name Department of War.)

### Where the CMMC rollout stands

The CMMC program rule (32 CFR Part 170) took effect on December 16, 2024. The DFARS rule that puts CMMC requirements into contracts took effect on November 10, 2025, starting Phase 1: Level 1 and Level 2 self-assessments.

On July 13, 2026, the department suspended the Phase 2 requirements, which would have added Level 2 certification assessments by third-party assessors from November 10, 2026, and began a review of the program. Phase 1 self-assessment requirements remain in place. Check the solicitation for the CMMC level it requires.

### What each level requires

CMMC Level 1 covers the 15 basic safeguarding requirements in FAR 52.204-21 for FCI. Contractors complete a self-assessment and an affirmation every year, both recorded in SPRS. Contracts involving Controlled Unclassified Information (CUI) generally require Level 2, which maps to the 110 security requirements in NIST SP 800-171 Revision 2.

Ask each offeror three questions. What CMMC level do you meet today? Is your assessment and affirmation current in SPRS? What is your plan for NIST SP 800-171?

RAS federal registrations and compliance include {{federal}}.

## How do you match safety training to your site’s hazards?

A generic safety manual tells you very little. Instead, list the hazards on your installation and confirm the contractor’s crews are trained for each one.

- [x] **OSHA 10 and 30** Outreach training for field workers and supervisors.
- [x] **HAZWOPER 40** where hazardous waste, spills or contaminated sites are possible.
- [x] **Confined space** training for vaults, tanks, wet wells and utility tunnels.
- [x] **TWIC** credentials for ports and other secure maritime facilities.
- [x] **CPR, First Aid and AED** coverage on every crew.
- [x] **FEMA incident management** training for emergency and disaster support.

Then ask for evidence of how safety is managed day to day: pre-task briefings, stop-work authority and incident reporting. Strong programs make these routine, not exceptional.

RAS crews hold training and credentials including {{training}}.

![RAS safety and environmental team on an active site](/images/ras/safety-environmental-team.jpg "Trained crews matched to site hazards: the most reliable predictor of a safe project.")

## How do you judge a federal facilities contractor on execution?

Registrations prove a contractor can be awarded work. Execution capabilities predict whether the work will be finished on time, safely and without constant oversight.

1. **Self-performance across trades.** Contractors who self-perform core work control quality and schedule. Every subcontractor hand-off is a new risk.
2. **Rapid mobilization.** Can they put labor, equipment and materials on site within days, or within hours for emergencies?
3. **Active-facility experience.** Working inside an operating installation requires coordination, escorts, outages and phasing that new contractors underestimate.
4. **A single point of accountability.** One project lead who owns communication, safety, schedule and quality.
5. **Program management for multi-site work.** Standardized reporting and [program management](/capabilities/program-project-management) across locations keep portfolios consistent.
6. **Reach.** Nationwide coverage and, where required, [OCONUS and expeditionary support](/capabilities/expeditionary-oconus-support).
7. **The right licenses where the work is.** RAS holds contractor licenses or registrations in {{license_states}}.

[[cta]]

## Plan for installation access from day one

Access is where many federal projects lose their first weeks. Badging, background checks, vehicle passes and escort requirements all take time, and every installation handles them differently.

Ask how the contractor prepares crews for access before mobilization. Experienced teams submit personnel information early, keep credentials current and know which tasks require escorts. They also plan deliveries around gate schedules and inspection procedures.

The same discipline applies on site. Staging areas, laydown yards and work zones must respect security boundaries and the mission happening next door. A contractor who treats access as part of the schedule, not an afterthought, protects your timeline.

![RAS supervisors reviewing site plans before mobilization](/images/field/site-plan-review.jpg "Access, staging and laydown are planned before the first crew arrives.")

## Check past performance the right way

Past performance questionnaires and [CPARS](https://www.cpars.gov) records are valuable, but relevance matters more than volume. Look for work of similar scope, in similar environments, under similar constraints.

Ask references specific questions. How did the contractor handle an unplanned outage? How quickly did they respond to a schedule change? Did their supervisors communicate problems early? The answers reveal more than any rating.

Longevity is also a signal. Long client relationships suggest a contractor who keeps its promises. RAS has held {{cslb}} since {{licensed_since}}. It has served its longest-standing client for more than 13 years.

## Understand supplier diversity value for primes

Large prime contractors on federal work often carry subcontracting plans under [FAR 19.704](https://www.acquisition.gov/far/19.704), with goals for small and small disadvantaged businesses and other categories. Capable diverse subcontractors help primes meet those goals without compromising performance.

Certifications differ, so check which one a program recognizes. NMSDC certification is a private-sector minority business certification that many corporate supplier diversity programs accept; it is separate from SBA certification programs.

Right Angle Solutions is an {{mbe_name}}.

## A pre-award checklist you can copy

- [ ] Active SAM.gov registration, with the UEI and CAGE code confirmed.
- [ ] The solicitation’s NAICS code in the SAM.gov record, with the right size status.
- [ ] PIEE and SPRS registration for DoD work.
- [ ] Bonding capacity, per contract and aggregate, that covers the contract value.
- [ ] A CMMC level that matches the information involved, with a current SPRS record.
- [ ] Safety training matched to every site hazard.
- [ ] Licenses for the state where the work is.
- [ ] Evidence of self-performance in the core trades.
- [ ] A mobilization plan with named equipment and crews.
- [ ] Relevant past performance in active facilities.
- [ ] One named point of accountability for the project.

## The bottom line for contracting teams

The best federal facilities contractor is the one who reduces risk for the mission. Verify eligibility quickly, then spend your time on execution: self-performance, mobilization, safety and accountability.

If you are planning a requirement or building a team for an upcoming solicitation, our government contracting point of contact can share capability details, credentials and past performance. Learn more about our work for [federal agencies and military installations](/markets/federal-defense), or [contact our team](/contact).

## Sources and standards

- [SAM.gov](https://sam.gov)
- [SBA Small Business Search](https://search.certifications.sba.gov)
- [SBA table of size standards](https://www.sba.gov/document/support-table-size-standards)
- [DoD CIO: Cybersecurity Maturity Model Certification](https://dodcio.defense.gov/CMMC/)
- [Department of War suspends CMMC Phase II requirements (press release, July 2026)](https://www.war.gov/News/Releases/Release/Article/4542329/forging-the-arsenal-of-freedom-department-of-war-suspends-cmmc-phase-ii-require/)
- [FAR 52.204-21, Basic Safeguarding of Covered Contractor Information Systems](https://www.acquisition.gov/far/52.204-21)
- [NIST SP 800-171, Protecting Controlled Unclassified Information](https://csrc.nist.gov/pubs/sp/800/171/r2/upd1/final)
- [Supplier Performance Risk System (SPRS)](https://www.sprs.csd.disa.mil)
- [FAR 19.704, Subcontracting plan requirements](https://www.acquisition.gov/far/19.704)
- [FAR Part 28, Bonds and Insurance](https://www.acquisition.gov/far/part-28)
- [CPARS](https://www.cpars.gov)

Requirements are summarized as of December 2026. Confirm current requirements in the solicitation and with the issuing agency.
`,
  faqs: [
    {
      question: "What registrations should a federal facilities contractor have?",
      answer:
        "At a minimum, an active SAM.gov registration with a UEI and CAGE code, and the solicitation’s NAICS code in its SAM.gov record. For Department of Defense work, contractors should also be registered in PIEE and SPRS and meet the CMMC level the contract requires.",
    },
    {
      question: "What is CMMC Level 1?",
      answer:
        "CMMC Level 1 covers the 15 basic safeguarding requirements in FAR 52.204-21 for Federal Contract Information. Contractors complete a self-assessment and an affirmation every year, both recorded in SPRS.",
    },
    {
      question: "Are CMMC requirements in DoD contracts now?",
      answer:
        "Yes. The DFARS rule took effect on November 10, 2025, starting Phase 1, which requires Level 1 and Level 2 self-assessments where a contract calls for them. On July 13, 2026, the department suspended the Phase 2 third-party assessment requirements pending a program review; Phase 1 requirements remain in place.",
    },
    {
      question: "Is Right Angle Solutions registered for federal contracts?",
      answer:
        "Yes. Federal registrations and compliance include {{!federal}}. RAS works under {{naics_count}} NAICS codes, with {{naics_primary}} as its primary code.",
    },
    {
      question: "Can RAS support prime contractors as a subcontractor?",
      answer:
        "Yes. RAS is an {{!mbe_name}} that self-performs construction, operations and maintenance, emergency response and infrastructure work, and supports primes nationwide and OCONUS.",
    },
  ],
  related: [
    "/markets/federal-defense",
    "/capabilities/program-project-management",
    "/capabilities/expeditionary-oconus-support",
  ],
  cta: {
    variant: "federal",
    headline: "Contracting officers and primes: let’s connect.",
    text: "RAS is contract-ready, with {{sam_ids}} and trained crews for federal facility work.",
  },
  seo: {
    title: "How to Choose a Federal Facilities Contractor | RAS",
    description:
      "A pre-award checklist for federal facilities contractors: SAM.gov, UEI and CAGE, NAICS and size status, CMMC and SPRS, safety training and execution.",
    keyword: "federal facilities contractor",
  },
  status: "published",
  publishAt: "2026-12-14T16:00:00.000Z",
  featured: false,
  createdAt: "2026-12-14T16:00:00.000Z",
  updatedAt: UPDATED,
};

const water: BlogPost = {
  id: "seed-wastewater-upgrades-without-downtime",
  slug: "wastewater-treatment-plant-upgrades-without-downtime",
  title: "Wastewater Treatment Plant Upgrades Without Downtime: How to Keep Water Moving",
  dek: "Plants can’t stop treating while they’re rebuilt. How utilities and industrial owners replace pumps, membranes and process equipment in a live plant, safely and on schedule.",
  excerpt:
    "How to plan wastewater treatment plant upgrades in a live facility: phasing, bypass pumping and NPDES notice, crane lifts, confined space safety and staged commissioning.",
  category: "water-infrastructure",
  tags: [
    "Wastewater",
    "Water treatment",
    "Pump stations",
    "NPDES",
    "Critical infrastructure",
    "Shutdown planning",
  ],
  cover: {
    src: "/images/field/treatment-plant-crane-lift.jpg",
    alt: "Crane lift of new process equipment at an operating water treatment plant",
    caption: "Heavy lifts are planned around plant operations, flows and staff movement.",
    focus: "50% 45%",
  },
  author: { ...DEFAULT_AUTHOR },
  body: `A treatment plant is never really closed. Flow arrives every hour of every day, and the discharge permit doesn’t pause for construction. That makes wastewater treatment plant upgrades some of the most demanding projects in infrastructure: the plant has to keep working while it is rebuilt around its operators.

Done well, an upgrade is almost invisible to the community it serves. Done poorly, it risks permit violations, overflows and emergency repairs. The difference is planning, sequencing and a contractor who understands how a live plant behaves.

:::takeaways Key takeaways
- Plan every task around flow: use low-flow windows, redundancy and temporary bypass capacity.
- A planned bypass is a permit event. Under federal NPDES conditions, give notice at least 10 days ahead when possible.
- Write a method of procedure for each tie-in and shutdown, and walk it with plant operators.
- Treat wet well and digester entries, heavy lifts and energized equipment as planned critical tasks.
- Commission in stages, so each new unit proves itself before the old one is retired.
:::

## Why are wastewater treatment plant upgrades different?

On a typical construction site, the contractor controls the area. In an operating plant, the operators do. Every outage, valve change and lift affects treatment performance, and the plant’s NPDES permit still applies throughout construction.

That changes how work is planned. Schedules are built around daily flow patterns, storm forecasts and redundancy, not just crew availability. The question is never only “how long will this take?” but “what does the plant need to keep running while we do it?”

Upgrades also tend to touch aging equipment. Valves that haven’t moved in years may not seal. Drawings may not match what is in the ground. Good contractors plan for that uncertainty instead of discovering it during a shutdown.

## Start with the plant’s operating constraints

Before design is finalized, sit down with operations. Map the constraints that will shape every phase of the work:

- Minimum treatment capacity that must stay online at all times.
- Daily low-flow windows, typically overnight, when tie-ins are safest.
- Redundant units that can be taken out of service, and for how long.
- Storm season and wet-weather flows that could overwhelm reduced capacity.
- Chemical deliveries, biosolids hauling and other traffic that shares access roads.
- Permit conditions and reporting requirements for any planned bypass.

These constraints become the backbone of the phasing plan. They also set realistic expectations with stakeholders before anyone mobilizes.

:::warning A planned bypass needs notice
Under the federal NPDES standard permit conditions (40 CFR 122.41(m)), a permittee that anticipates a bypass must notify the permitting authority in advance, at least 10 days before the bypass if possible. Many permits add their own conditions, so involve the permit holder and regulator early.
:::

![Technician installing a membrane cassette at a treatment plant](/images/field/membrane-cassette.jpg "Membrane replacement is sequenced train by train so treatment capacity never drops below the plant’s minimum.")

## How do you sequence the work so capacity never drops?

Most successful upgrades follow one principle: never remove capacity until replacement capacity is proven. In practice, that means working one process train, one pump or one basin at a time.

1. **Prepare the replacement.** Stage equipment, prefabricate piping and complete everything possible before the outage.
2. **Isolate one unit.** Take a single redundant unit out of service while the rest of the plant carries the load.
3. **Install and connect.** Complete the work and tie-ins during the planned window.
4. **Test and commission.** Prove the new unit under real flow before moving on.
5. **Repeat.** Move to the next unit only after the last one is accepted.

Where no redundancy exists, temporary capacity fills the gap. Bypass pumping, temporary tanks and portable treatment can carry flow around a unit while it is rebuilt. RAS self-performs this kind of work on [wastewater systems](/capabilities/stormwater-water-systems), from pump stations and force mains to membranes and process piping. RAS is registered for this work under {{naics:237110}}.

## Write a method of procedure for every tie-in

The riskiest moments in any plant upgrade are tie-ins and shutdowns. A written method of procedure (MOP) turns a risky hour into a rehearsed one.

A strong MOP covers:

- The exact sequence of valve operations, lockouts and confirmations.
- Who does each step, and who has authority to stop the work.
- Expected flow and level conditions, with clear abort criteria.
- Temporary pumping in place and tested before isolation.
- Rollback steps if a valve fails to seal or a connection leaks.
- Communication checkpoints with the control room.

Walk the MOP with operators before the shutdown. They know the plant’s quirks: the valve that sticks, the level sensor that drifts, the pump that trips on restart.

[[cta]]

## Treat lifts, confined spaces and energized work as critical tasks

Plant upgrades routinely combine three of the highest-risk activities in construction. Each one deserves a dedicated plan.

### Heavy lifts

Cranes setting membranes, pumps or blowers must work around tanks, pipe racks and staff movement. Lift plans should include ground conditions, swing radius, exclusion zones and timing that avoids shift changes.

### Confined spaces

Wet wells, digesters, vaults and basins can hold toxic or oxygen-deficient air. Under OSHA’s permit-required confined space rules, entry requires a permit, atmospheric testing and monitoring, a trained attendant and a rescue plan. RAS crews hold {{cred:confined-space}} training for [entry and rescue](/divisions/safety).

### Energized equipment

Electrical isolation must be verified, not assumed. Lockout/tagout under OSHA’s hazardous energy standard should be coordinated with plant electricians and written into the MOP.

![RAS crew installing a pump at a treatment facility](/images/field/pump-install-crew.jpg "Pump installation in a live plant: rigging, alignment and lockout are planned together.")

## Commission in stages, not at the end

Waiting until the end of a project to commission everything concentrates risk. Staged commissioning proves each unit as it is completed, while the old equipment is still available as backup.

For each unit, confirm mechanical performance, controls integration, alarms and treatment results under real flow. Train operators on the new equipment before the old unit is retired. Then update drawings, O&M manuals and spare parts lists so the plant team can maintain what was built.

A good contractor stays engaged after startup. Early [operations and maintenance](/capabilities/operations-maintenance) support catches adjustment issues before they become failures.

## What should you look for in a plant upgrade contractor?

The best partners for live-plant work share a few traits:

- Self-performance across mechanical, piping, electrical coordination and civil work.
- Experience with bypass pumping and temporary treatment.
- Crews trained for wet well, digester and treatment plant entry, HAZWOPER and OSHA safety requirements.
- The right license classifications for treatment plant and pipeline work.
- A single project lead who coordinates directly with plant operations.
- 24/7 emergency capability in case a tie-in doesn’t go to plan.

In California, treatment plant and pipeline work generally falls under the Class A General Engineering license, with specialty scopes under classifications such as C-36 Plumbing and C-42 Sanitation System. RAS works under {{cslb}}, with these classifications: {{cslb_classes}}. RAS also holds contractor licenses or registrations in {{license_states}}.

These are the capabilities that keep water moving while the plant is rebuilt. They also make RAS a long-term partner for agencies managing [critical infrastructure](/markets/infrastructure).

:::stats
24/7/365 | Emergency response line
{{license_state_count}} | States with RAS contractor licenses or registrations
{{naics_count}} | NAICS codes RAS works under
Nationwide | Deployment capability
:::

## Keep the plant running, and the community never notices

The measure of a successful plant upgrade is simple: treatment never stopped, permits were met and operators gained a better facility. That outcome comes from planning around flow, rehearsing every shutdown and choosing a team that has done it before.

Planning an upgrade, rehabilitation or equipment replacement? [Tell us about your plant](/contact) and a project lead will walk through phasing options with your operations team.

## Sources and standards

- [EPA National Pollutant Discharge Elimination System (NPDES)](https://www.epa.gov/npdes)
- [40 CFR 122.41, Conditions applicable to all NPDES permits](https://www.ecfr.gov/current/title-40/chapter-I/subchapter-D/part-122/subpart-C/section-122.41)
- [OSHA permit-required confined spaces, 29 CFR 1910.146](https://www.osha.gov/laws-regs/regulations/standardnumber/1910/1910.146)
- [OSHA control of hazardous energy (lockout/tagout), 29 CFR 1910.147](https://www.osha.gov/laws-regs/regulations/standardnumber/1910/1910.147)
- [CSLB license classifications](https://www.cslb.ca.gov/About_Us/Library/Licensing_Classifications/)

Regulations are summarized as of December 2026. Your permit and state rules may add requirements; confirm them with the permitting authority.
`,
  faqs: [
    {
      question: "Can a wastewater treatment plant be upgraded without shutting it down?",
      answer:
        "Yes. Most upgrades are phased one process train, pump or basin at a time so the rest of the plant carries the flow. Where there is no redundancy, temporary bypass pumping, tanks or portable treatment provide capacity while a unit is rebuilt.",
    },
    {
      question: "What notice is required for a planned bypass?",
      answer:
        "Under the federal NPDES standard permit conditions in 40 CFR 122.41(m), a permittee that anticipates a bypass must notify the permitting authority in advance, at least 10 days before if possible. Many permits add conditions, so check your permit and talk with your regulator early.",
    },
    {
      question: "What is a method of procedure (MOP)?",
      answer:
        "A method of procedure is a written, step-by-step plan for a shutdown or tie-in. It covers valve operations, lockouts, responsibilities, abort criteria, temporary pumping and rollback steps, and it is reviewed with plant operators before the work.",
    },
    {
      question: "When is the best time to perform tie-ins at a treatment plant?",
      answer:
        "Usually during the plant’s daily low-flow window, which is typically overnight, and outside storm season. The timing depends on the plant’s flow patterns, redundancy and permit conditions.",
    },
    {
      question: "Does RAS work on water and wastewater plants?",
      answer:
        "Yes. RAS self-performs water, wastewater and stormwater work, including pump stations, membranes, process piping, bypass pumping and confined space entry, with 24/7/365 emergency support nationwide. In California, RAS works under {{cslb}}.",
    },
  ],
  related: [
    "/capabilities/stormwater-water-systems",
    "/markets/infrastructure",
    "/capabilities/operations-maintenance",
  ],
  cta: {
    variant: "service",
    headline: "Planning a plant upgrade?",
    text: "Share your scope, schedule and operating constraints. A project lead will walk through phasing options with your team.",
  },
  seo: {
    title: "Wastewater Treatment Plant Upgrades Without Downtime",
    description:
      "Wastewater treatment plant upgrades without downtime: phasing, bypass pumping and NPDES notice, safe tie-ins, heavy lifts and staged commissioning.",
    keyword: "wastewater treatment plant upgrades",
  },
  status: "published",
  publishAt: "2026-12-21T16:00:00.000Z",
  featured: true,
  createdAt: "2026-12-21T16:00:00.000Z",
  updatedAt: UPDATED,
};

/** Newest first. */
export const seedPosts: BlogPost[] = [water, federal, emergency];

/**
 * Earlier shipped `updatedAt` values per article. A stored copy still at one
 * of these was never edited in /admin › Blog, so the current version replaces
 * it.
 */
export const SHIPPED_REVISIONS: Record<string, string[]> = {
  "seed-emergency-first-24-hours": ["2026-12-07T16:00:00.000Z", "2026-12-23T08:00:00.000Z"],
  "seed-federal-contractor-checklist": ["2026-12-14T16:00:00.000Z"],
  "seed-wastewater-upgrades-without-downtime": ["2026-12-21T16:00:00.000Z"],
};
