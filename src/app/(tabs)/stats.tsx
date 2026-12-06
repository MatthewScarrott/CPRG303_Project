// Statistics: per-game summary tiles and two charts, worked out from the user's sessions.
import { useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useBoardBase } from "@/context/BoardBaseContext";
import {
  Chip, EmptyState, ErrorBanner, Loading, Screen, ScreenHeader, Section, StatTile, TileRow, styles as ui,
} from "@/components/ui";
import { oneDecimal, parseDay, shortDate, summarise, winners, winsByPlayer } from "@/lib/sessionStats";
import { colors, space, type } from "@/theme/theme";

const CHART_HEIGHT = 80;
const MAX_BARS = 7;

const Statistics = () => {
  const { games, sessions, shelfGameIds, isInitializing, loadError, refresh } = useBoardBase();
  const [picked, setPicked] = useState<string | null>(null);

  // Games to filter by: games with sessions (most played first), then shelf games with none yet
  const counts = new Map<string, number>();
  sessions.forEach((s) => counts.set(s.gameId, (counts.get(s.gameId) ?? 0) + 1));
  const options = games
    .filter((g) => counts.has(g.id) || shelfGameIds.includes(g.id))
    .sort((a, b) => (counts.get(b.id) ?? 0) - (counts.get(a.id) ?? 0) || a.title.localeCompare(b.title));

  const selected = options.find((g) => g.id === picked) ?? options[0] ?? null;

  const header = (
    <ScreenHeader title="Statistics" right={<Ionicons name="bar-chart-outline" size={24} color={colors.felt} />} />
  );
  const chartIcon = <Ionicons name="bar-chart-outline" size={28} color={colors.felt} />;

  if (isInitializing) {
    return (
      <Screen withTabBar>
        {header}
        <Loading />
      </Screen>
    );
  }

  if (!selected) {
    return (
      <Screen withTabBar>
        {header}
        {loadError ? <ErrorBanner message={loadError} onRetry={refresh} /> : null}
        <EmptyState
          icon={chartIcon}
          title="No statistics yet"
          message="Record a session from a game page and its charts will show up here."
          actionLabel="Browse Library"
          onAction={() => router.push("/")}
        />
      </Screen>
    );
  }

  // Oldest → newest, so the chart reads left to right
  const gameSessions = sessions
    .filter((s) => s.gameId === selected.id)
    .sort((a, b) => parseDay(a.playedOn).getTime() - parseDay(b.playedOn).getTime() || a.createdAt.localeCompare(b.createdAt));
  const sum = summarise(gameSessions);

  const bars = gameSessions.slice(-MAX_BARS).map((s) => ({
    id: s.id,
    label: shortDate(s.playedOn),
    value: winners(s).length > 0 ? winners(s)[0].score : 0,
  }));
  const maxBar = Math.max(1, ...bars.map((b) => b.value));
  const wins = winsByPlayer(gameSessions);
  const maxWins = Math.max(1, ...wins.map((w) => w.wins));

  let sessionsCaption: string | undefined;
  if (sum.firstPlayed && sum.lastSession) {
    sessionsCaption = sum.count === 1
      ? shortDate(sum.firstPlayed)
      : `${shortDate(sum.firstPlayed)} – ${shortDate(sum.lastSession.playedOn)}`;
  }

  return (
    <Screen withTabBar>
      {header}
      {loadError ? <ErrorBanner message={loadError} onRetry={refresh} /> : null}

      <Section label="Game">
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipRow}
          style={styles.bleed}
        >
          {options.map((g) => (
            <Chip key={g.id} label={g.title} selected={g.id === selected.id} onPress={() => setPicked(g.id)} />
          ))}
        </ScrollView>
      </Section>

      {gameSessions.length === 0 ? (
        <EmptyState
          icon={chartIcon}
          title={`No sessions for ${selected.title} yet`}
          message={`Record a session from the ${selected.title} game page and its charts will show up here.`}
          actionLabel={`Open ${selected.title}`}
          onAction={() => router.push(`/gameDetail/${selected.id}?from=Statistics`)}
        />
      ) : (
        <>
          <View style={styles.tiles}>
            <TileRow>
              <StatTile label="Sessions played" value={String(sum.count)} caption={sessionsCaption} />
              <StatTile
                label="Avg winning score"
                value={sum.avgWinningScore === null ? "–" : oneDecimal(sum.avgWinningScore)}
                caption="points"
              />
            </TileRow>
            <TileRow>
              <StatTile
                label="Most wins"
                value={sum.topWinner ? sum.topWinner.name : "–"}
                caption={sum.topWinner ? `${sum.topWinner.wins} of ${sum.count} sessions` : "No winners marked"}
              />
              <StatTile
                label="Avg players"
                value={sum.avgPlayers === null ? "–" : oneDecimal(sum.avgPlayers)}
                caption="per session"
              />
            </TileRow>
          </View>

          <View style={[ui.card, styles.chartCard]}>
            <View style={styles.chartTitle}>
              <Text style={type.bodyStrong}>Winning score by session</Text>
              {gameSessions.length > MAX_BARS ? <Text style={type.caption}>Last {MAX_BARS} sessions</Text> : null}
            </View>
            <View
              style={styles.bars}
              accessible
              accessibilityLabel={`Winning score by session: ${bars.map((b) => `${b.label}, ${b.value} points`).join("; ")}`}
            >
              {bars.map((b) => (
                <View key={b.id} style={styles.barColumn}>
                  <Text style={type.captionStrong}>{b.value}</Text>
                  <View style={[styles.bar, { height: Math.max(4, (b.value / maxBar) * CHART_HEIGHT) }]} />
                  <Text style={[type.caption, styles.barLabel]} numberOfLines={1}>{b.label}</Text>
                </View>
              ))}
            </View>
          </View>

          <View
            style={[ui.card, styles.winsCard]}
            accessible
            accessibilityLabel={`Wins by player: ${wins.map((w) => `${w.name}, ${w.wins} ${w.wins === 1 ? "win" : "wins"}`).join("; ")}`}
          >
            <Text style={type.bodyStrong}>Wins by player</Text>
            {wins.map((w) => (
              <View key={w.name} style={styles.winRow}>
                <Text style={[type.body, styles.winName]} numberOfLines={1}>{w.name}</Text>
                <View style={styles.track}>
                  <View style={[styles.fill, { width: `${(w.wins / maxWins) * 100}%` }]} />
                </View>
                <Text style={[type.captionStrong, styles.winCount]}>{w.wins}</Text>
              </View>
            ))}
          </View>
        </>
      )}
    </Screen>
  );
};

export default Statistics;

const styles = StyleSheet.create({
  bleed: { marginHorizontal: -space.margin },
  chipRow: { gap: 8, paddingHorizontal: space.margin },
  tiles: { gap: space.cardGap },
  chartCard: { padding: 14, gap: 12 },
  chartTitle: { gap: 2 },
  bars: { flexDirection: "row", alignItems: "flex-end", gap: 8 },
  barColumn: { flex: 1, alignItems: "center", gap: 4 },
  bar: {
    width: "100%",
    maxWidth: 28,
    backgroundColor: colors.felt,
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
  },
  barLabel: { fontSize: 12, color: colors.ink },
  winsCard: { padding: 14, gap: 10 },
  winRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  winName: { fontSize: 14, width: 74 },
  track: { flex: 1, height: 12, borderRadius: 6, backgroundColor: colors.feltTint, overflow: "hidden" },
  fill: { height: "100%", backgroundColor: colors.felt, borderRadius: 6 },
  winCount: { width: 18, textAlign: "right" },
});
