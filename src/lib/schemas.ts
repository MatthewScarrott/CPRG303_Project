// Zod schemas for every BoardBase form. Every rule has its own message, so the
// user never sees one of Zod's default messages.
import { z } from "zod";
import { toDayString } from "@/lib/sessionStats";
import type { FeedbackCategory } from "@/types";

// Our own fallback for anything a rule below doesn't word itself (for example a field that
// arrives as the wrong type). The forms always send text, so users shouldn't ever see these,
// but it means no Zod default message can reach the screen.
z.config({
  customError: (issue) => {
    if (issue.code === "invalid_type") return "This field is missing or isn't in the right format.";
    if (issue.code === "invalid_value") return "Choose one of the options shown.";
    return "Please check this field.";
  },
});

export const FEEDBACK_CATEGORIES: [FeedbackCategory, ...FeedbackCategory[]] = [
  "Game Suggestion",
  "App Improvement",
  "Question",
];

export const LIMITS = {
  passwordMin: 8,
  passwordMax: 72,
  feedbackMin: 10,
  feedbackMax: 500,
  nameMin: 2,
  nameMax: 40,
  playerNameMax: 30,
  notesMax: 500,
  scoreMax: 9999,
};

// Letters (including accented ones), spaces, apostrophes, hyphens and dots, starting with a letter
const NAME_PATTERN = /^[A-Za-zÀ-ÖØ-öø-ÿ][A-Za-zÀ-ÖØ-öø-ÿ .'-]*$/;
const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const SCORE_PATTERN = /^\d{1,4}$/;

// ---- Sign In / Sign Up ------------------------------------------------------

const email = z
  .string()
  .trim()
  .min(1, "Enter your email address.")
  .email("That doesn't look like an email address. Check for typos.");

export const signInSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password."),
});
export type SignInValues = z.infer<typeof signInSchema>;

export const signUpSchema = z
  .object({
    email,
    password: z
      .string()
      .min(LIMITS.passwordMin, `Use at least ${LIMITS.passwordMin} characters for your password.`)
      .max(LIMITS.passwordMax, `Keep your password under ${LIMITS.passwordMax} characters.`),
    confirmPassword: z.string().min(1, "Type your password again to confirm it."),
  })
  .refine((v) => v.password === v.confirmPassword, {
    message: "The two passwords don't match.",
    path: ["confirmPassword"],
  });
export type SignUpValues = z.infer<typeof signUpSchema>;

// ---- Feedback ----------------------------------------------------------------

export const feedbackSchema = z.object({
  category: z.enum(FEEDBACK_CATEGORIES, { error: "Choose a category for your feedback." }),
  message: z
    .string()
    .trim()
    .min(1, "Please enter a message before submitting.")
    .min(LIMITS.feedbackMin, `Add a little more detail (at least ${LIMITS.feedbackMin} characters).`)
    .max(LIMITS.feedbackMax, `Keep your message to ${LIMITS.feedbackMax} characters or fewer.`),
});
export type FeedbackValues = z.infer<typeof feedbackSchema>;

// ---- Profile name ------------------------------------------------------------

export const profileNameSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(1, "Enter the name you'd like to show on your profile.")
    .min(LIMITS.nameMin, `Your name needs at least ${LIMITS.nameMin} characters.`)
    .max(LIMITS.nameMax, `Keep your name to ${LIMITS.nameMax} characters or fewer.`)
    .regex(NAME_PATTERN, "Use letters, spaces, apostrophes or hyphens only."),
});
export type ProfileNameValues = z.infer<typeof profileNameSchema>;

// ---- Record Session ----------------------------------------------------------

const playerRow = z.object({
  playerName: z
    .string()
    .trim()
    .min(1, "Enter a name for this player.")
    .max(LIMITS.playerNameMax, `Keep player names to ${LIMITS.playerNameMax} characters.`),
  // Kept as text while typing, turned into a number on Save
  score: z
    .string()
    .trim()
    .min(1, "Enter a score.")
    .regex(SCORE_PATTERN, `Scores are whole numbers from 0 to ${LIMITS.scoreMax}.`),
  isWinner: z.boolean(),
});

// The player limits come from the game being recorded, so the schema is built per game
export const makeRecordSessionSchema = (game: { minPlayers: number; maxPlayers: number }) =>
  z
    .object({
      playedOn: z
        .string()
        .regex(DAY_PATTERN, "Pick the date you played.")
        .refine((d) => d <= toDayString(new Date()), "The date can't be in the future."),
      playerCount: z
        .number({ error: "Choose how many people played." })
        .int("Choose a whole number of players.")
        .min(game.minPlayers, `This game needs at least ${game.minPlayers} players.`)
        .max(game.maxPlayers, `This game allows up to ${game.maxPlayers} players.`),
      players: z.array(playerRow),
      notes: z.string().max(LIMITS.notesMax, `Keep notes to ${LIMITS.notesMax} characters or fewer.`),
      photoUri: z.string().nullable(),
    })
    .superRefine((v, ctx) => {
      if (v.players.length !== v.playerCount) {
        ctx.addIssue({
          code: "custom",
          path: ["players"],
          message: "The player rows don't match the number of players.",
        });
      }
      if (v.players.length > 0 && !v.players.some((p) => p.isWinner)) {
        ctx.addIssue({ code: "custom", path: ["players"], message: "Tick Winner for at least one player." });
      }
      // Case-insensitive, so "maya" and "Maya" count as the same player
      const seen = new Set<string>();
      v.players.forEach((p, i) => {
        const key = p.playerName.trim().toLowerCase();
        if (!key) return;
        if (seen.has(key)) {
          ctx.addIssue({
            code: "custom",
            path: ["players", i, "playerName"],
            message: "Each player needs a different name.",
          });
        }
        seen.add(key);
      });
    });
export type RecordSessionValues = z.infer<ReturnType<typeof makeRecordSessionSchema>>;

// ---- Saved drafts ------------------------------------------------------------
// Looser shapes than the forms: a draft may be half-filled, but it must still be the
// right shape, so an old or damaged draft is thrown away instead of crashing the screen.

export const feedbackDraftShape = z.object({
  category: z.enum(FEEDBACK_CATEGORIES),
  message: z.string(),
});

export const recordSessionDraftShape = z.object({
  playedOn: z.string(),
  playerCount: z.number().int().min(1).max(20),
  players: z.array(z.object({ playerName: z.string(), score: z.string(), isWinner: z.boolean() })),
  notes: z.string(),
  photoUri: z.string().nullable(),
});
