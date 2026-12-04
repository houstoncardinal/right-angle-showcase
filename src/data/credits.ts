/**
 * Third-party photographs used on the site, with the attribution their
 * licenses require. Every other photo is RAS's own.
 */
export type ImageCredit = {
  src: string;
  subject: string;
  author: string;
  license: string;
  licenseUrl?: string;
  source: string;
};

export const imageCredits: ImageCredit[] = [
  {
    src: "/images/projects/disneyland-resort.jpg",
    subject: "Sleeping Beauty Castle, Disneyland, Anaheim",
    author: "SolarSurfer",
    license: "Public domain",
    source: "https://commons.wikimedia.org/wiki/File:Sleeping_Beauty%27s_Castle_2008.JPG",
  },
  {
    src: "/images/projects/pepsico.jpg",
    subject: "PepsiCo office campus sign",
    author: "Tony Webster",
    license: "CC BY 2.0",
    licenseUrl: "https://creativecommons.org/licenses/by/2.0/",
    source: "https://commons.wikimedia.org/wiki/File:PepsiCo_HQ_Office.jpg",
  },
  {
    src: "/images/projects/camp-pendleton-stormwater.jpg",
    subject: "Storm drain culvert, Marine Corps Base Camp Pendleton",
    author: "Cpl. Tyler Dietrich, U.S. Marine Corps",
    license: "Public domain (U.S. government work)",
    source:
      "https://commons.wikimedia.org/wiki/File:El_Nino_Damages_Marine_Corps_Base_Camp_Pendleton_160115-M-UQ794-004.jpg",
  },
  {
    src: "/images/projects/ev-charging.jpg",
    subject: "Electric vehicle charging stations at a commercial facility",
    author: "Mjrmtg",
    license: "CC BY 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
    source:
      "https://commons.wikimedia.org/wiki/File:Electric_Vehicle_Charging_Stations,_La_Quinta_parking_lot,_Tifton.jpg",
  },
  {
    src: "/images/projects/gulfstream-long-beach.jpg",
    subject: "Gulfstream (General Dynamics Aerospace) facility, Long Beach Airport",
    author: "Aeroprints.com",
    license: "CC BY-SA 3.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0/",
    source: "https://commons.wikimedia.org/wiki/File:Gulfstream_Overview_(9076416450).jpg",
  },
];

export const creditFor = (src: string) => imageCredits.find((credit) => credit.src === src);

/** Short on-image credit line, e.g. "Photo: Tony Webster · CC BY 2.0". */
export const creditLine = (src: string) => {
  const credit = creditFor(src);
  return credit ? `Photo: ${credit.author} · ${credit.license}` : undefined;
};
