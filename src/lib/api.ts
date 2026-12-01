import { supabase } from "@/lib/supabase";
import type {
  FeedbackEntry, Game, GameSession, NewFeedback, NewSession, Profile,
} from "@/types";

const toGame = (r: any): Game => ({
  id: r.id, title: r.title, description: r.description,
  minPlayers: r.min_players, maxPlayers: r.max_players,
  minPlayMinutes: r.min_play_minutes, maxPlayMinutes: r.max_play_minutes, instructions: r.instructions,
  externalComponents: r.external_components ?? "",
});
const toSession = (r: any): GameSession => ({
  id: r.id, userId: r.user_id, gameId: r.game_id, gameTitle: r.game_title,
  playedOn: r.played_on, playerCount: r.player_count, playerScores: r.player_scores,
  notes: r.notes ?? "", photoUri: r.photo_uri, createdAt: r.created_at,
});
const toFeedback = (r: any): FeedbackEntry => ({
  id: r.id, userId: r.user_id, category: r.category,
  message: r.message, submittedAt: r.submitted_at,
});

// Note: no function filters by user_id. Row Level Security does that.

export async function fetchGames(): Promise<Game[]> {
  const { data, error } = await supabase.from("games").select("*").order("title");
  if (error) throw new Error(error.message);
  return (data ?? []).map(toGame);
}

export type ShelfRow = { gameId: string; isFavourite: boolean };
export async function fetchShelf(): Promise<ShelfRow[]> {
  const { data, error } = await supabase.from("shelf_games").select("game_id, is_favourite");
  if (error) throw new Error(error.message);
  return (data ?? []).map((r: any) => ({ gameId: r.game_id, isFavourite: r.is_favourite }));
}
export async function addShelfGame(gameId: string) {
  const { error } = await supabase.from("shelf_games").insert({ game_id: gameId });
  if (error) throw new Error(error.message);
}
export async function removeShelfGame(gameId: string) {
  const { error } = await supabase.from("shelf_games").delete().eq("game_id", gameId);
  if (error) throw new Error(error.message);
}
export async function setFavourite(gameId: string, value: boolean) {
  const { error } = await supabase.from("shelf_games")
    .update({ is_favourite: value }).eq("game_id", gameId);
  if (error) throw new Error(error.message);
}

export async function fetchSessions(): Promise<GameSession[]> {
  const { data, error } = await supabase.from("sessions").select("*")
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []).map(toSession);
}
export async function insertSession(s: NewSession): Promise<GameSession> {
  const { data, error } = await supabase.from("sessions").insert({
    game_id: s.gameId, game_title: s.gameTitle, played_on: s.playedOn,
    player_count: s.playerCount, player_scores: s.playerScores,
    notes: s.notes, photo_uri: s.photoUri,
  }).select().single();
  if (error) throw new Error(error.message);
  return toSession(data);
}

export async function fetchFeedback(): Promise<FeedbackEntry[]> {
  const { data, error } = await supabase.from("feedback").select("*")
    .order("submitted_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []).map(toFeedback);
}
export async function insertFeedback(f: NewFeedback): Promise<FeedbackEntry> {
  const { data, error } = await supabase.from("feedback")
    .insert({ category: f.category, message: f.message }).select().single();
  if (error) throw new Error(error.message);
  return toFeedback(data);
}

export async function fetchProfile(): Promise<Profile | null> {
  const { data, error } = await supabase.from("profiles").select("*").maybeSingle();
  if (error) throw new Error(error.message);
  return data ? { userId: data.user_id, displayName: data.display_name, avatarUri: data.avatar_uri } : null;
}
export async function upsertProfile(userId: string, displayName: string) {
  // user_id is sent here only so the upsert can find an existing row; RLS still checks it equals auth.uid()
  const { error } = await supabase.from("profiles")
    .upsert({ user_id: userId, display_name: displayName }, { onConflict: "user_id" });
  if (error) throw new Error(error.message);
}