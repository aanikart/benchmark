import { Platform } from "react-native";

/** Quiet trail journal: warm parchment, moss green, and soft ochre waymarks. */
export const colors = {
  canvas: "#F3EFE5",
  surface: "#FBF8F1",
  surfaceTint: "#EAE6DA",
  text: "#36483C",
  secondary: "#5D675B",
  accent: "#536F50",
  accentDark: "#435C43",
  accentSoft: "#E2E8D8",
  onAccent: "#FAF7ED",
  sun: "#D7BE92",
  sunSoft: "#EFE3CC",
  cautionText: "#745734",
  cautionBg: "#F0E5D2",
  cautionStrong: "#E8D5B4",
  border: "#C7CCBB",
  hairline: "#DEDCCD",
  disabled: "#8C9586",
  rest: "#536F50",
  contour: "#B4C2A2",
  glassEdge: "rgba(255, 252, 244, 0.8)",
  heroStart: "#5A7355",
  heroEnd: "#4D654C",
} as const;

export const fonts = { display: "Lora", body: "SourceSans3", strong: "SourceSans3Semibold" } as const;
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const type = { hero: 34, title: 28, cardTitle: 22, body: 18, support: 16, caption: 14 } as const;
export const radius = 20;
export const minTarget = 48;
export const shadow = Platform.select({
  ios: { shadowColor: "#4C5743", shadowOpacity: 0.05, shadowRadius: 12, shadowOffset: { width: 0, height: 3 } },
  // Android elevation can leave opaque rectangular patches inside translucent rounded views.
  default: { boxShadow: "0 3px 12px rgba(76, 87, 67, 0.06)" },
})!;

export const tones = {
  seat: { bg: "#E0E7D6", fg: "#4C6544" },
  cafe: { bg: "#EEE1CE", fg: "#775B3E" },
  art: { bg: "#E7E1D7", fg: "#665C4F" },
  library: { bg: "#E1E5D9", fg: "#52604C" },
  community: { bg: "#ECE1D2", fg: "#725D46" },
  garden: { bg: "#E4E8D4", fg: "#58663E" },
  neutral: { bg: "#E9E6DC", fg: "#5B6254" },
} as const;
export type Tone = keyof typeof tones;
