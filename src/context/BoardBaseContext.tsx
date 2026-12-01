import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { useAuth } from "@/context/AuthContext";
import * as api from "@/lib/api";
import type { FeedbackEntry, Game, GameSession, NewFeedback, NewSession, Profile } from "@/types";

type BoardBaseContextValue = {
  isInitializing: boolean;
  loadError: string | null;
  games: Game[];
  shelfGameIds: string[];
  favouriteGameIds: string[];
  sessions: GameSession[];
  feedbackList: FeedbackEntry[];
  profile: Profile | null;
  toggleShelfGame: (gameId: string) => Promise<void>;
  toggleFavourite: (gameId: string) => Promise<void>;
  addSession: (s: NewSession) => Promise<GameSession>;
  submitFeedback: (f: NewFeedback) => Promise<FeedbackEntry>;
  saveProfile: (displayName: string) => Promise<void>;
  refresh: () => Promise<void>;
};

const BoardBaseContext = createContext<BoardBaseContextValue | null>(null);

export function BoardBaseProvider({ children }: { children: ReactNode }) {
  const { session } = useAuth();
  const userId = session?.user.id ?? null;

  const [isInitializing, setIsInitializing] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [games, setGames] = useState<Game[]>([]);
  const [shelf, setShelf] = useState<api.ShelfRow[]>([]);
  const [sessions, setSessions] = useState<GameSession[]>([]);
  const [feedbackList, setFeedbackList] = useState<FeedbackEntry[]>([]);
  const [profile, setProfile] = useState<Profile | null>(null);

  const refresh = useCallback(async () => {
    try {
      setLoadError(null);
      const [g, sh, se, fb, pr] = await Promise.all([
        api.fetchGames(), api.fetchShelf(), api.fetchSessions(),
        api.fetchFeedback(), api.fetchProfile(),
      ]);
      setGames(g); setShelf(sh); setSessions(se); setFeedbackList(fb); setProfile(pr);
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : "Could not load your data.");
    }
  }, []);

  // Load when someone signs in; clear everything when they sign out
  useEffect(() => {
    if (!userId) {
      setGames([]); setShelf([]); setSessions([]); setFeedbackList([]); setProfile(null);
      setIsInitializing(false);
      return;
    }
    setIsInitializing(true);
    refresh().finally(() => setIsInitializing(false));
  }, [userId, refresh]);

  const shelfGameIds = shelf.map((r) => r.gameId);
  const favouriteGameIds = shelf.filter((r) => r.isFavourite).map((r) => r.gameId);

  async function toggleShelfGame(gameId: string) {
    if (shelfGameIds.includes(gameId)) {
      await api.removeShelfGame(gameId);
      setShelf((prev) => prev.filter((r) => r.gameId !== gameId)); // removing also drops the favourite
    } else {
      await api.addShelfGame(gameId);
      setShelf((prev) => [...prev, { gameId, isFavourite: false }]);
    }
  }

  async function toggleFavourite(gameId: string) {
    const row = shelf.find((r) => r.gameId === gameId);
    if (!row) return; // only shelf games can be favourites
    await api.setFavourite(gameId, !row.isFavourite);
    setShelf((prev) => prev.map((r) => (r.gameId === gameId ? { ...r, isFavourite: !r.isFavourite } : r)));
  }

  async function addSession(s: NewSession) {
    const created = await api.insertSession(s);
    setSessions((prev) => [created, ...prev]);
    return created;
  }

  async function submitFeedback(f: NewFeedback) {
    const created = await api.insertFeedback(f);
    setFeedbackList((prev) => [created, ...prev]);
    return created;
  }

  async function saveProfile(displayName: string) {
    if (!userId) return;
    await api.upsertProfile(userId, displayName);
    setProfile({ userId, displayName, avatarUri: profile?.avatarUri ?? null });
  }

  return (
    <BoardBaseContext.Provider value={{
      isInitializing, loadError, games, shelfGameIds, favouriteGameIds, sessions,
      feedbackList, profile, toggleShelfGame, toggleFavourite, addSession,
      submitFeedback, saveProfile, refresh,
    }}>
      {children}
    </BoardBaseContext.Provider>
  );
}

export function useBoardBase() {
  const ctx = useContext(BoardBaseContext);
  if (!ctx) throw new Error("useBoardBase must be used inside BoardBaseProvider");
  return ctx;
}