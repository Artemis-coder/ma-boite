// Design tokens de Ma Bouate (primaire #CDF22B, secondaire #1E45FB) — palettes clair/sombre exposées en variables CSS.
// Chaque token est référencé via var(--t-*) : le basculement de thème se fait
// instantanément sur toute l'app sans re-render des composants.

export const PALETTES = {
  light: {
    bg: "#EDEFE9",
    paper: "#FFFFFF",
    ink: "#16213A",
    inkSoft: "#5B647A",
    line: "#D9D6CC",
    gold: "#CDF22B",
    goldSoft: "#F2FBCF",
    accent: "#1E45FB",
    secondary: "#1E45FB",
    secondarySoft: "#E3E9FF",
    teal: "#1F7A63",
    tealSoft: "#DCEDE6",
    brick: "#AE3B45",
    brickSoft: "#F3DCDE",
    slate: "#5C6B8A",
    slateSoft: "#E4E7F0",
    hover: "#FAF8F3",
    tabbar: "rgba(255, 255, 255, 0.96)",
    overlay: "rgba(22, 33, 58, 0.36)",
    sidebar: "#16213A",
    invert: "#16213A",
    invertFg: "#FFFFFF",
    goldFg: "#141A05",
    brickSolid: "#AE3B45",
  },
  dark: {
    // Mode sombre : surfaces neutres étagées (plus on monte, plus c'est clair),
    // texte à fort contraste, citron vert réservé aux actions, bleu pour les liens.
    bg: "#0B0F17",
    paper: "#121826",
    ink: "#E8ECF4",
    inkSoft: "#9AA4B9",
    line: "#252E40",
    gold: "#CDF22B",
    goldSoft: "#1F2712",
    accent: "#8FA6FF",
    secondary: "#3D63FF",
    secondarySoft: "#161F45",
    teal: "#34D399",
    tealSoft: "#0F2A22",
    brick: "#F87171",
    brickSoft: "#331A1D",
    slate: "#A5B0C7",
    slateSoft: "#1E2638",
    hover: "#182032",
    tabbar: "rgba(18, 24, 38, 0.92)",
    overlay: "rgba(0, 0, 0, 0.6)",
    sidebar: "#0E131D",
    invert: "#E8ECF4",
    invertFg: "#0B0F17",
    goldFg: "#141A05",
    brickSolid: "#DC4A55",
  },
};

const buildVars = (p) => Object.entries(p).map(([k, v]) => `--t-${k}: ${v};`).join(" ");

export const THEME_CSS = `
:root { color-scheme: light; ${buildVars(PALETTES.light)} }
[data-theme="light"] { color-scheme: light; ${buildVars(PALETTES.light)} }
[data-theme="dark"] { color-scheme: dark; ${buildVars(PALETTES.dark)} }
.theme-light, [data-theme="dark"] .theme-light { color-scheme: light; ${buildVars(PALETTES.light)} }
`;

const css = (k) => `var(--t-${k})`;

export const T = {
  bg: css("bg"),
  paper: css("paper"),
  ink: css("ink"),
  inkSoft: css("inkSoft"),
  line: css("line"),
  gold: css("gold"),
  goldSoft: css("goldSoft"),
  accent: css("accent"),
  secondary: css("secondary"),
  secondarySoft: css("secondarySoft"),
  teal: css("teal"),
  tealSoft: css("tealSoft"),
  brick: css("brick"),
  brickSoft: css("brickSoft"),
  slate: css("slate"),
  slateSoft: css("slateSoft"),
  hover: css("hover"),
  tabbar: css("tabbar"),
  overlay: css("overlay"),
  sidebar: css("sidebar"),
  invert: css("invert"),
  invertFg: css("invertFg"),
  goldFg: css("goldFg"),
  brickSolid: css("brickSolid"),
};

// équivalent des anciens suffixes hex ("33" = 20%, "66" = 40%, "22" = 13%, "1A" = 10%, "44" = 27%)
export const alpha = (color, pct) => `color-mix(in srgb, ${color} ${pct}%, transparent)`;

// Écran d'accueil / branding : style sombre fixe quel que soit le thème.
export const HERO = {
  bg: "#16213A",
  bgGlow: "#1E2942",
  text: "#FFFFFF",
  muted: "#B9BFCF",
  subtle: "#94A3B8",
  border: "rgba(255, 255, 255, 0.08)",
  chip: "rgba(255, 255, 255, 0.05)",
};

let hideAmounts = false;
export const setAmountsHidden = (v) => { hideAmounts = v; };

export const fmt = (n) =>
  hideAmounts ? "•••• ••• FCFA" : new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 }).format(Math.round(n)) + " FCFA";

export const inputStyle = {
  width: "100%",
  height: 40,
  border: `1px solid ${T.line}`,
  borderRadius: 8,
  padding: "0 12px",
  fontSize: 13.5,
  fontFamily: "'IBM Plex Sans', sans-serif",
  color: T.ink,
  background: T.paper,
  boxSizing: "border-box",
};

export const td = {
  padding: "12px 18px",
  borderBottom: `1px solid ${T.line}`,
  fontSize: 13,
};
