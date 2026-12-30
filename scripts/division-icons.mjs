// Generates the refined division icons: thin, precise line art (24-unit grid).
import { writeFileSync, mkdirSync } from "node:fs";
// Usage: node scripts/division-icons.mjs  (writes public/images/divisions/)
const OUT = process.argv[2] ?? new URL("../public/images/divisions", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const SW = 1.15;
const f = (n) => +n.toFixed(3);

// Gear: 8 flat-topped teeth, outer r 9, root r 7.
function gear(cx = 12, cy = 12, teeth = 8, ro = 9, ri = 7.1) {
  const pts = [];
  const step = (Math.PI * 2) / teeth;
  const top = step * 0.22,
    base = step * 0.3;
  for (let i = 0; i < teeth; i++) {
    const a = i * step - Math.PI / 2;
    for (const [r, d] of [
      [ri, -base],
      [ro, -top],
      [ro, top],
      [ri, base],
    ])
      pts.push([cx + r * Math.cos(a + d), cy + r * Math.sin(a + d)]);
  }
  // root arcs between teeth
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 0; i < teeth; i++) {
    const [p0, p1, p2, p3] = pts.slice(i * 4, i * 4 + 4);
    const next = pts[((i + 1) % teeth) * 4];
    d += `L${f(p1[0])} ${f(p1[1])}A${ro} ${ro} 0 0 1 ${f(p2[0])} ${f(p2[1])}L${f(p3[0])} ${f(p3[1])}A${ri} ${ri} 0 0 1 ${f(next[0])} ${f(next[1])}`;
  }
  return d + "Z";
}

const icons = {
  safety: (ink, accent) => `
    <path d="M12 2.6 19.4 5.3V11c0 4.9-3.1 8.4-7.4 10.4C7.7 19.4 4.6 15.9 4.6 11V5.3Z"/>
    <path stroke="${accent}" d="M12 8.1v7.4M8.3 11.8h7.4"/>`,
  services: (ink, accent) => `
    <path d="${gear()}"/>
    <circle cx="12" cy="12" r="3.1"/>`,
  specialty: (ink, accent) => `
    <path d="M5 16.4V14a7 7 0 0 1 14 0v2.4"/>
    <path d="M10.4 7.2v5.3M13.6 7.2v5.3"/>
    <path d="M2.8 16.4h18.4v2.5H2.8z"/>`,
  strategic: (ink, accent) => `
    <circle cx="12" cy="5.2" r="1.7"/>
    <path d="M12 1.9v1.6M11.2 6.7 5.9 20.6M12.8 6.7l5.3 13.9"/>
    <path d="M7.6 15.6a10 10 0 0 0 8.8 0"/>`,
  support: (ink, accent) => `
    <circle cx="9.4" cy="8.1" r="3.4"/>
    <path d="M3.2 20.6v-.8a6.2 6.2 0 0 1 12.4 0v.8"/>
    <path d="M14.9 4.95a3.4 3.4 0 0 1 0 6.3M17.6 13.9a6.2 6.2 0 0 1 3.2 5.9v.8"/>`,
  sustainables: (ink, accent) => `
    <path d="M4.6 19.4C4.6 10.6 10.2 4.9 19.6 4.4c-.4 9.4-6.1 15-15 15Z"/>
    <path d="M4.6 19.4 13.4 10.6"/>`,
};

const themes = {
  dark: { ink: "#334a76", accent: "#c8102e", green: "#2f8f46" },
  light: { ink: "#ffffff", accent: "#ff5a6e", green: "#5fd17a" },
};
for (const [name, draw] of Object.entries(icons))
  for (const [theme, c] of Object.entries(themes)) {
    const ink = name === "sustainables" ? c.green : c.ink;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="${ink}" stroke-width="${SW}" stroke-linecap="butt" stroke-linejoin="miter" stroke-miterlimit="10">${draw(ink, c.accent).replace(/\s*\n\s*/g, "")}</svg>\n`;
    writeFileSync(`${OUT}/${name}-${theme}.svg`, svg);
  }
console.log("wrote", Object.keys(icons).length * 2, "icons to", OUT);
