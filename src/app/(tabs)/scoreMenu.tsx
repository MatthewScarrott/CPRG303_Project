// Scores: every recorded session, newest first.
import { Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useBoardBase } from "@/context/BoardBaseContext";
import { DateBlock, EmptyState, ErrorBanner, Loading, Screen, ScreenHeader, styles as ui } from "@/components/ui";
import { dayOfMonth, longDate, monthAbbr, sortNewestFirst, winners, winnerText } from "@/lib/sessionStats";
import { colors, space, type } from "@/theme/theme";
import type { GameSession } from "@/types";

// "Catan, Dec 5, 2026, winner Maya with 10 points, 3 players" (no "·" or "pts" read aloud)
const sessionLabel = (s: GameSession) => {
  const w = winners(s);
  const result = w.length === 0
    ? "no winner marked"
    : `winner ${w.map((p) => p.playerName).join(" and ")} with ${w[0].score} points`;
  return `${s.gameTitle}, ${longDate(s.playedOn)}, ${result}, ${s.playerCount} players`;
};

const Scores = () => {
  const { sessions, isInitializing, loadError, refresh } = useBoardBase();
  const list = sortNewestFirst(sessions);

  const openSession = (id: string) => {
    router.push(`/scoreDetail/${id}`);
  };

  let content = (
    <View style={styles.list}>
      {list.map((s) => (
        <Pressable
          key={s.id}
          onPress={() => openSession(s.id)}
          style={({ pressed }) => [ui.card, styles.row, pressed && ui.pressed]}
          accessibilityRole="button"
          accessibilityLabel={sessionLabel(s)}
          accessibilityHint="Opens the session"
        >
          <DateBlock month={monthAbbr(s.playedOn)} day={dayOfMonth(s.playedOn)} />
          <View style={styles.rowText}>
            <Text style={type.bodyStrong} numberOfLines={1}>{s.gameTitle}</Text>
            <Text style={[type.caption, styles.winner]} numberOfLines={1}>Winner: {winnerText(s)}</Text>
            <Text style={[type.caption, styles.players]}>{s.playerCount} players</Text>
          </View>
          <Ionicons name="chevron-forward" size={24} color={colors.slate} />
        </Pressable>
      ))}
    </View>
  );

  if (isInitializing) {
    content = <Loading />;
  } else if (list.length === 0) {
    content = (
      <EmptyState
        icon={<Ionicons name="trophy-outline" size={28} color={colors.felt} />}
        title="No scores yet"
        message="Open a game and tap Record Session to save your first result."
        actionLabel="Browse Library"
        onAction={() => router.push("/")}
      />
    );
  }

  return (
    <Screen withTabBar>
      <ScreenHeader title="Scores" right={<Ionicons name="trophy-outline" size={24} color={colors.felt} />} />
      {loadError ? <ErrorBanner message={loadError} onRetry={refresh} /> : null}
      {content}
    </Screen>
  );
};

export default Scores;

const styles = StyleSheet.create({
  list: { gap: space.cardGap },
  row: { flexDirection: "row", alignItems: "center", gap: 12, padding: 12, paddingRight: 8 },
  rowText: { flex: 1, gap: 2 },
  winner: { fontSize: 14, color: colors.ink },
  players: { fontSize: 14 },
});
