/* eslint-disable @next/next/no-img-element -- tiny static SVGs; next/image would add nothing */
import type { ReactNode } from "react";
import { flagOf, type DrawnFlag } from "@/engine/flags";
import type { ScenarioId } from "@/engine/types";

const stripes = (colours: string[]) =>
  colours.map((c, i) => <rect key={i} x="0" y={(9 / colours.length) * i} width="12" height={9 / colours.length + 0.02} fill={c} />);

const star = (cx: number, cy: number, r: number, fill: string) => {
  const points = Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.42 : r;
    return `${(cx + rr * Math.cos(a)).toFixed(2)},${(cy + rr * Math.sin(a)).toFixed(2)}`;
  });
  return <polygon points={points.join(" ")} fill={fill} />;
};

const crescent = (cx: number, cy: number, r: number, bg: string, fg = "#fff") => (
  <>
    <circle cx={cx} cy={cy} r={r} fill={fg} />
    <circle cx={cx + r * 0.28} cy={cy} r={r * 0.82} fill={bg} />
  </>
);

// The red, white and black with two green stars: the United Arab Republic's, and Syria's from 1980 to 2024.
const twoStars = (
  <>
    {stripes(["#ce1126", "#fff", "#000"])}
    {star(4.6, 4.5, 0.75, "#007a3d")}
    {star(7.4, 4.5, 0.75, "#007a3d")}
  </>
);

/** A double-headed eagle, much simplified: wings, two heads and a tail, about 3.2 × 2.8 at s = 1. */
const eagle = (cx: number, cy: number, s: number, fill: string) => {
  const p = (x: number, y: number) => `${(cx + x * s).toFixed(2)},${(cy + y * s).toFixed(2)}`;
  return (
    <>
      <polygon points={[p(-1.6, -1), p(-0.4, -0.2), p(0.4, -0.2), p(1.6, -1), p(1.2, 0.6), p(0.4, 0.5), p(0.7, 1.5), p(0, 1.1), p(-0.7, 1.5), p(-0.4, 0.5), p(-1.2, 0.6)].join(" ")} fill={fill} />
      <circle cx={cx - 0.45 * s} cy={cy - 0.75 * s} r={0.3 * s} fill={fill} />
      <circle cx={cx + 0.45 * s} cy={cy - 0.75 * s} r={0.3 * s} fill={fill} />
    </>
  );
};

/** Flags of states that no longer exist, or flags that changed since, drawn simply on a 12×9 field. */
const DRAWN: Record<DrawnFlag, ReactNode> = {
  ussr: (
    <>
      <rect width="12" height="9" fill="#cc0000" />
      {star(2.1, 1.5, 0.7, "#ffd700")}
    </>
  ),
  "german-tricolour": stripes(["#000", "#fff", "#dd0000"]),
  "austria-hungary": (
    <>
      <rect width="6" height="3" fill="#c8102e" />
      <rect y="3" width="6" height="3" fill="#fff" />
      <rect y="6" width="6" height="3" fill="#c8102e" />
      <rect x="6" width="6" height="3" fill="#c8102e" />
      <rect x="6" y="3" width="6" height="3" fill="#fff" />
      <rect x="6" y="6" width="6" height="3" fill="#477050" />
    </>
  ),
  ottoman: (
    <>
      <rect width="12" height="9" fill="#e30a17" />
      {crescent(5, 4.5, 2.2, "#e30a17")}
      {star(7.6, 4.5, 0.9, "#fff")}
    </>
  ),
  "china-1912": stripes(["#e03c31", "#f6d220", "#4d77b8", "#fff", "#1f1f1f"]),
  persia: stripes(["#239f40", "#fff", "#da0000"]),
  siam: <rect width="12" height="9" fill="#d0021b" />,
  "yugoslavia-kingdom": stripes(["#003893", "#fff", "#de0000"]),
  yugoslavia: (
    <>
      {stripes(["#003893", "#fff", "#de0000"])}
      {star(6, 4.5, 2, "#fcd116")}
      {star(6, 4.5, 1.7, "#de0000")}
    </>
  ),
  "belarus-1991": stripes(["#fff", "#c8313e", "#fff"]),
  "ethiopia-empire": stripes(["#078930", "#fcdd09", "#da121a"]),
  "south-africa-1928": stripes(["#ff7f00", "#fff", "#00247d"]),
  "red-ensign": (
    <>
      <rect width="12" height="9" fill="#c8102e" />
      <rect width="6" height="4.5" fill="#012169" />
      <path d="M0,0 L6,4.5 M6,0 L0,4.5" stroke="#fff" strokeWidth="0.9" />
      <path d="M3,0 V4.5 M0,2.25 H6" stroke="#fff" strokeWidth="1.4" />
      <path d="M3,0 V4.5 M0,2.25 H6" stroke="#c8102e" strokeWidth="0.8" />
    </>
  ),
  "egypt-kingdom": (
    <>
      <rect width="12" height="9" fill="#00843d" />
      {crescent(5.4, 4.5, 2.4, "#00843d")}
      {star(7.4, 3.4, 0.55, "#fff")}
      {star(7.9, 4.5, 0.55, "#fff")}
      {star(7.4, 5.6, 0.55, "#fff")}
    </>
  ),
  "south-vietnam": (
    <>
      <rect width="12" height="9" fill="#ffcd00" />
      <rect y="3.1" width="12" height="0.6" fill="#da251d" />
      <rect y="4.2" width="12" height="0.6" fill="#da251d" />
      <rect y="5.3" width="12" height="0.6" fill="#da251d" />
    </>
  ),
  "viet-cong": (
    <>
      <rect width="12" height="4.5" fill="#da251d" />
      <rect y="4.5" width="12" height="4.5" fill="#0f47af" />
      {star(6, 4.5, 2, "#ffcd00")}
    </>
  ),
  gdr: (
    <>
      {stripes(["#000", "#dd0000", "#ffce00"])}
      <circle cx="6" cy="4.5" r="1.6" fill="#ffce00" stroke="#dd0000" strokeWidth="0.3" />
    </>
  ),
  uar: twoStars,
  "syria-two-stars": twoStars,
  fry: stripes(["#0c4076", "#fff", "#c6363c"]),
  // The Serb tricolour without arms that SAO Krajina and SAO Eastern Slavonia flew in 1991: red, blue and white
  // (https://commons.wikimedia.org/wiki/File:Flag_of_Serbian_Krajina_(1991).svg).
  "serb-krajina": stripes(["#de0000", "#00338d", "#fff"]),
  // The Taliban's white banner with the creed in black (the writing is only hinted at, by two lines, at this size).
  taliban: (
    <>
      <rect width="12" height="9" fill="#fff" />
      <rect x="2" y="3.3" width="8" height="0.6" fill="#111" />
      <rect x="3" y="4.7" width="6" height="0.5" fill="#111" />
    </>
  ),
  // The Kurdish tricolour of the Rojava cantons (TEV-DEM): yellow, red and green.
  rojava: stripes(["#fdd116", "#ed2024", "#0b9f45"]),
  // South Yemen's: red, white and black with a sky-blue triangle and a red star; the Southern Transitional Council flies it.
  "south-yemen": (
    <>
      {stripes(["#ce1126", "#fff", "#000"])}
      <polygon points="0,0 5.2,4.5 0,9" fill="#41a5ee" />
      {star(1.6, 4.5, 1, "#ce1126")}
    </>
  ),
  // ISIL's black standard: the creed in white above the seal (the writing is left out at this size).
  isil: (
    <>
      <rect width="12" height="9" fill="#000" />
      <rect x="1.4" y="2" width="9.2" height="0.9" fill="#fff" />
      <circle cx="6" cy="6.1" r="1.25" fill="#fff" />
    </>
  ),
  // The SDF's: a yellow field with a white map of Syria and its blue Euphrates, the name in Arabic and Kurdish below (left out).
  sdf: (
    <>
      <rect width="12" height="9" fill="#f7e84e" />
      <polygon points="3,3.1 5.2,1.5 7.2,1.9 9,2.4 8.7,4.2 7.3,5 5.7,5.4 4.2,4.9 3.5,4" fill="#fff" />
      <path d="M4.9,1.7 Q5.4,3.2 6.5,3.4 T8.2,4.6" stroke="#2a3f9a" strokeWidth="0.25" fill="none" />
      <rect x="2.8" y="6.3" width="6.4" height="0.55" fill="#222" />
      <rect x="3.2" y="7.3" width="5.6" height="0.6" fill="#d62828" />
    </>
  ),
  // Tigray's regional flag: a red field with a yellow triangle at the hoist and a yellow star.
  tigray: (
    <>
      <rect width="12" height="9" fill="#e8402f" />
      <polygon points="0,0 5.4,4.5 0,9" fill="#fcd116" />
      {star(8.2, 4.5, 1.6, "#fcd116")}
    </>
  ),
  "northern-cyprus": (
    <>
      <rect width="12" height="9" fill="#fff" />
      <rect y="0.9" width="12" height="0.8" fill="#e30a17" />
      <rect y="7.3" width="12" height="0.8" fill="#e30a17" />
      {crescent(5.3, 4.5, 1.6, "#fff", "#e30a17")}
      {star(7, 4.5, 0.7, "#e30a17")}
    </>
  ),
  // UNITA: red, green and red, with the black cockerel and the rising sun on the green.
  unita: (
    <>
      {stripes(["#e12000", "#00a050", "#e12000"])}
      <rect y="2.6" width="12" height="0.4" fill="#a34316" />
      <rect y="6" width="12" height="0.4" fill="#a34316" />
      <ellipse cx="5" cy="4.8" rx="0.6" ry="0.45" fill="#000" />
      <circle cx="5.6" cy="4.1" r="0.25" fill="#000" />
      <polygon points="4.5,4.6 3.9,3.8 4.7,4.3" fill="#000" />
      <path d="M6.8,5.4 A0.9,0.9 0 0 1 8.6,5.4 Z" fill="#e12000" />
    </>
  ),
  // The Tamil Eelam flag: a tiger's head in a ring of bullets over two crossed rifles, on red.
  ltte: (
    <>
      <rect width="12" height="9" fill="#dd052b" />
      <path d="M3.4,7.4 L8.6,2.2 M8.6,7.4 L3.4,2.2" stroke="#1c1c1b" strokeWidth="0.35" />
      <circle cx="6" cy="4.8" r="2" fill="#f0b323" stroke="#c98013" strokeWidth="0.35" strokeDasharray="0.3 0.15" />
      <path d="M4.6,4 L5.4,4.4 M7.4,4 L6.6,4.4 M4.5,5.2 L5.3,5.2 M7.5,5.2 L6.7,5.2 M6,3.2 L6,3.9" stroke="#1c1c1b" strokeWidth="0.3" />
      <ellipse cx="6" cy="5.6" rx="0.6" ry="0.35" fill="#701312" />
    </>
  ),
  // The FARC-EP flag: Colombia's colours with a white map of the country and the emblem on it.
  farc: (
    <>
      <rect width="12" height="4.5" fill="#fcd116" />
      <rect y="4.5" width="12" height="2.25" fill="#003893" />
      <rect y="6.75" width="12" height="2.25" fill="#ce1126" />
      <polygon points="5.2,2.2 6.4,1.8 7.4,2.6 7.8,4 7.2,5.4 6.8,6.8 6,7.4 5.6,6 4.8,4.8 4.6,3.4" fill="#fff" />
      <path d="M5.4,3.4 L7,5.6 M7,3.4 L5.4,5.6" stroke="#1c1c1b" strokeWidth="0.35" />
    </>
  ),
  // The SPLM/SPLA flag: South Sudan's later flag with a red star.
  spla: (
    <>
      {stripes(["#000", "#da121a", "#078930"])}
      <rect y="2.85" width="12" height="0.3" fill="#fff" />
      <rect y="5.85" width="12" height="0.3" fill="#fff" />
      <polygon points="0,0 4.2,4.5 0,9" fill="#418fde" />
      {star(1.4, 4.5, 0.9, "#da121a")}
    </>
  ),
  // The RUF's flag: green over yellow with the movement's round emblem.
  ruf: (
    <>
      <rect width="12" height="4.5" fill="#03963e" />
      <rect y="4.5" width="12" height="4.5" fill="#f4c601" />
      <circle cx="6" cy="4.2" r="1.5" fill="#03963e" stroke="#80af1c" strokeWidth="0.4" />
    </>
  ),
  // Mexico's tricolour with the eagle of 1893–1916.
  "mexico-1914": (
    <>
      <rect width="4" height="9" fill="#076d4a" />
      <rect x="4" width="4" height="9" fill="#fff" />
      <rect x="8" width="4" height="9" fill="#d32927" />
      <ellipse cx="6" cy="4.2" rx="0.8" ry="0.65" fill="#936e4a" />
      <path d="M5,5.4 Q6,6.1 7,5.4" stroke="#316445" strokeWidth="0.35" fill="none" />
      <rect x="5.5" y="5.3" width="1" height="0.4" fill="#1c5cb2" />
    </>
  ),
  // The Principality of Albania under Prince Wilhelm: the black eagle on red with a white star above it.
  "albania-1914": (
    <>
      <rect width="12" height="9" fill="#b80000" />
      {eagle(6, 4.9, 1.3, "#000")}
      {star(6, 1.4, 0.6, "#fff")}
    </>
  ),
  // Northern Epirus: a white cross on blue with the black Byzantine eagle in the middle.
  "northern-epirus": (
    <>
      <rect width="12" height="9" fill="#0d5eaf" />
      <rect x="5" width="2" height="9" fill="#fff" />
      <rect y="3.5" width="12" height="2" fill="#fff" />
      {eagle(6, 4.5, 0.5, "#000")}
    </>
  ),
  // The Chinese Communists: red with the yellow hammer and sickle in the canton.
  ccp: (
    <>
      <rect width="12" height="9" fill="#ee1c25" />
      <path d="M1.6,1.4 A1.5,1.5 0 1 0 3.9,3.4" stroke="#fcdc06" strokeWidth="0.45" fill="none" />
      <path d="M1.5,3.9 L3.6,1.5" stroke="#fcdc06" strokeWidth="0.5" />
      <rect x="3.1" y="1" width="1" height="0.5" fill="#fcdc06" transform="rotate(-45 3.6 1.25)" />
    </>
  ),
};

const SIZES = { sm: "h-3 w-4", md: "h-3.5 w-[1.17rem]", lg: "h-6 w-8", xl: "h-8 w-[2.67rem]" } as const;

/**
 * A country's flag on the scenario's date, 4:3, with a thin border; the
 * country's map colour when no flag is known.
 */
export default function Flag({ tag, scenario, color, size = "md", className = "" }: { tag: string; scenario: ScenarioId; color?: string; size?: keyof typeof SIZES; className?: string }) {
  const flag = flagOf(tag, scenario);
  const box = `${SIZES[size]} shrink-0 overflow-hidden rounded-[3px] border border-line shadow-sm ${className}`;
  if (!flag) return <span className={`inline-block ${box}`} style={{ background: color }} aria-hidden />;
  // Lazy: a page of countries (a date's list, the world tab) has dozens of flags below the fold, some 30 KB each.
  if (flag.kind === "iso") return <img src={`/flags/${flag.code}.svg`} alt="" loading="lazy" decoding="async" className={`inline-block object-cover ${box}`} />;
  return (
    <svg viewBox="0 0 12 9" preserveAspectRatio="none" className={`inline-block ${box}`} aria-hidden>
      {DRAWN[flag.id]}
    </svg>
  );
}
