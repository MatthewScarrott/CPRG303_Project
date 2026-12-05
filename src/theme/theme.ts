// BoardBase design tokens, taken from the "Style guide — BoardBase" frame in Figma.
// Every screen reads colours, type and sizes from here, so a later dark mode only
// needs a second `colors` object.
import { StyleSheet } from "react-native";
import type { ImageSourcePropType } from "react-native";

export const colors = {
  felt: "#1E5B47", // primary buttons, selected tab and chip, back links, chart bars
  feltTint: "#E3EEE8", // date block, "On shelf" chip, meta pills
  table: "#F4F1EA", // screen background
  card: "#FFFFFF", // cards, inputs
  gold: "#B9790F", // favourite stars
  goldTint: "#FBEFD6", // winner badge, 1st-place rank, camera-refused card
  goldInk: "#7A4E06", // text on gold tint
  ink: "#1B2420", // main text
  slate: "#5B6762", // secondary text, dates, inactive tabs
  line: "#E1DBCD", // borders and dividers
  error: "#B3261E",
  errorTint: "#FBEAE9", // error banner background
  disabled: "#E1DBCD", // disabled button fill
  disabledText: "#4A5551", // text on the disabled fill (5.6:1; slate was 4.3:1)
  onAccent: "#FFFFFF", // text and marks on Felt or a game accent
  glassLens: "rgba(255,255,255,0.95)", // the selected tab on Liquid Glass
  // Tab bar capsule when Liquid Glass isn't available. 0.85 is the most see-through
  // white that keeps the slate tab labels at 4.5:1 over a Felt-green card behind it.
  glass: "rgba(255,255,255,0.85)",
};

export const space = { margin: 20, cardGap: 12, sectionGap: 16 };
export const radius = { input: 10, button: 12, card: 14, checkbox: 6, pill: 999 };
export const size = { input: 48, button: 52, tap: 44 };

// The style guide's text sizes. Headings are weight 800, labels and buttons 600,
// body text 400 (the phone's own font, as in the labs).
export const type = StyleSheet.create({
  title: { fontSize: 28, lineHeight: 34, fontWeight: "800", color: colors.ink },
  heading: { fontSize: 24, lineHeight: 30, fontWeight: "800", color: colors.ink },
  stat: { fontSize: 26, lineHeight: 32, fontWeight: "800", color: colors.ink },
  bodyStrong: { fontSize: 16, lineHeight: 22, fontWeight: "600", color: colors.ink },
  body: { fontSize: 16, lineHeight: 22, fontWeight: "400", color: colors.ink },
  label: { fontSize: 15, lineHeight: 20, fontWeight: "600", color: colors.ink },
  caption: { fontSize: 13, lineHeight: 18, fontWeight: "400", color: colors.slate },
  captionStrong: { fontSize: 13, lineHeight: 18, fontWeight: "600", color: colors.ink },
  small: { fontSize: 11, lineHeight: 14, fontWeight: "800", color: colors.felt },
});

// ---- Game theme -----------------------------------------------------------
// Game Detail, Record Session and Score Detail use the open game's accent
// (back link, buttons, stat numbers) and tint (game card). Every other screen
// uses Felt green. `art` is the background of the square Game art tile, and
// `image` is the game's white mark drawn on it.
export type GameTheme = {
  key: string;
  accent: string;
  tint: string;
  art: string;
  image: ImageSourcePropType | null;
};

const GAME_THEMES: GameTheme[] = [
  { key: "catan", accent: "#984725", tint: "#F6EAE6", art: "#B5542C", image: require("../../assets/images/games/catan.png") },
  { key: "azul", accent: "#326570", tint: "#E8F0F1", art: "#3F7E8C", image: require("../../assets/images/games/azul.png") },
  { key: "carcassonne", accent: "#4A6546", tint: "#EAEDE9", art: "#4F6B4A", image: require("../../assets/images/games/carcassonne.png") },
  { key: "codenames", accent: "#5A4A78", tint: "#EBE9EF", art: "#5A4A78", image: require("../../assets/images/games/codenames.png") },
  { key: "dominion", accent: "#745924", tint: "#F1EDE6", art: "#8A6A2B", image: require("../../assets/images/games/dominion.png") },
  { key: "splendor", accent: "#7A3B4E", tint: "#EFE7EA", art: "#7A3B4E", image: require("../../assets/images/games/splendor.png") },
  { key: "ticket-to-ride", accent: "#2F5D8A", tint: "#E6ECF1", art: "#2F5D8A", image: require("../../assets/images/games/ticket-to-ride.png") },
  { key: "wingspan", accent: "#56632D", tint: "#EEF0E7", art: "#6E7F3A", image: require("../../assets/images/games/wingspan.png") },
];

const DEFAULT_THEME: GameTheme = { key: "", accent: colors.felt, tint: colors.feltTint, art: colors.felt, image: null };

// Turns a game title like "Ticket to Ride" into "ticket-to-ride"
const slug = (title: string) => {
  return title.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
};

// Theme for a game, matched by title. Games not in the design fall back to Felt green.
export const gameTheme = (title?: string | null): GameTheme => {
  if (!title) {
    return DEFAULT_THEME;
  }
  const key = slug(title);
  return GAME_THEMES.find((theme) => theme.key === key) ?? DEFAULT_THEME;
};
