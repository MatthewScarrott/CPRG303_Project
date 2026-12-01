export type Game = {
  id: string; title: string; description: string;
  minPlayers: number; maxPlayers: number; minPlayMinutes: number; maxPlayMinutes: number;
  instructions: string; externalComponents: string;
};
export type PlayerScore = { playerName: string; score: number; isWinner: boolean };
export type GameSession = {
  id: string; userId: string; gameId: string; gameTitle: string;
  playedOn: string; playerCount: number; playerScores: PlayerScore[];
  notes: string; photoUri: string | null; createdAt: string;
};
export type FeedbackCategory = "Game Suggestion" | "App Improvement" | "Question";
export type FeedbackEntry = {
  id: string; userId: string; category: FeedbackCategory;
  message: string; submittedAt: string;
};
export type Profile = { userId: string; displayName: string; avatarUri: string | null };

// What the forms send. There is no userId: the database fills it in.
export type NewSession = Omit<GameSession, "id" | "userId" | "createdAt">;
export type NewFeedback = { category: FeedbackCategory; message: string };