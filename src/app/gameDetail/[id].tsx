// Game Detail: themed with the game's accent colour.
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useBoardBase } from "@/context/BoardBaseContext";
import GameArt from "@/components/GameArt";
import {
  BackLink, Button, EmptyState, ErrorBanner, Loading, MetaPills, Screen, Section, StatTile, TileRow, styles as ui,
} from "@/components/ui";
import { shortDate, summarise } from "@/lib/sessionStats";
import { colors, gameTheme, radius, space, type } from "@/theme/theme";

// Splits instructions into steps, one per line, dropping any "1." the text already has
const steps = (text: string) => {
  return text
    .split("\n")
    .map((line) => line.replace(/^\s*\d+[.)]\s*/, "").trim())
    .filter((line) => line.length > 0);
};

const GameDetail = () => {
  // `from` names the screen that opened this one, for the back link ("Library", "Shelf", "Statistics")
  const { id, from } = useLocalSearchParams<{ id: string; from?: string }>();
  const {
    games, sessions, shelfGameIds, favouriteGameIds, toggleShelfGame, toggleFavourite, isInitializing, loadError, refresh,
  } = useBoardBase();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const game = games.find((g) => g.id === id);
  const theme = gameTheme(game?.title);
  const back = <BackLink label={from ?? "Library"} color={theme.accent} />;

  if (!game) {
    let state = (
      <EmptyState
        icon={<Ionicons name="dice-outline" size={28} color={colors.felt} />}
        title="Game not found"
        message="It may have been removed from the catalogue."
      />
    );
    if (isInitializing) {
      state = <Loading />;
    } else if (loadError) {
      state = <ErrorBanner message={loadError} onRetry={refresh} />;
    }
    return (
      <Screen>
        {back}
        {state}
      </Screen>
    );
  }

  const onShelf = shelfGameIds.includes(game.id);
  const fav = favouriteGameIds.includes(game.id);
  const sum = summarise(sessions.filter((s) => s.gameId === game.id));
  const howTo = steps(game.instructions ?? "");

  const toggleShelf = async () => {
    try {
      setBusy(true);
      setError(null);
      await toggleShelfGame(game.id);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not update your shelf.");
    } finally {
      setBusy(false);
    }
  };

  const toggleStar = async () => {
    try {
      setBusy(true);
      setError(null);
      await toggleFavourite(game.id);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not update favourites.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      {back}

      <View style={[styles.gameCard, { backgroundColor: theme.tint }]}>
        <GameArt title={game.title} size={56} />
        <View style={styles.gameCardText}>
          <Text style={type.heading}>{game.title}</Text>
          <MetaPills game={game} accent={theme.accent} onTint />
        </View>
        {onShelf ? (
          <Pressable
            onPress={toggleStar}
            disabled={busy}
            style={ui.iconButton}
            accessibilityRole="button"
            accessibilityLabel={fav ? `Remove ${game.title} from favourites` : `Add ${game.title} to favourites`}
            accessibilityState={{ disabled: busy }}
          >
            <Ionicons name={fav ? "star" : "star-outline"} size={24} color={fav ? colors.gold : colors.slate} />
          </Pressable>
        ) : null}
      </View>

      <View style={styles.buttons}>
        <Button
          title="Record Session"
          icon={<Ionicons name="clipboard-outline" size={20} color={colors.onAccent} />}
          accent={theme.accent}
          onPress={() => router.push(`/recordSession/${game.id}`)}
        />
        <Button
          title={onShelf ? "Remove from Shelf" : "Add to Shelf"}
          variant="secondary"
          accent={theme.accent}
          loading={busy}
          onPress={toggleShelf}
        />
        {error ? <ErrorBanner message={error} /> : null}
      </View>

      <Section label="About this game">
        <View style={[ui.card, styles.cardBody]}>
          <Text style={type.body}>{game.description}</Text>
        </View>
      </Section>

      <Section label="Your sessions">
        {sum.count === 0 ? (
          <View style={[ui.card, styles.emptyCard]}>
            <EmptyState
              icon={<Ionicons name="trophy-outline" size={28} color={colors.felt} />}
              title="No sessions yet"
              message="Tap Record Session to save your first result."
            />
          </View>
        ) : (
          <View style={styles.tiles}>
            <TileRow>
              <StatTile
                label="Sessions played"
                value={String(sum.count)}
                caption={sum.firstPlayed ? `since ${shortDate(sum.firstPlayed)}` : undefined}
                accent={theme.accent}
              />
              <StatTile
                label="Highest score"
                value={sum.highest ? String(sum.highest.score) : "–"}
                caption={sum.highest ? `${sum.highest.name}, ${shortDate(sum.highest.playedOn)}` : undefined}
                accent={theme.accent}
              />
            </TileRow>
            <TileRow>
              <StatTile
                label="Most wins"
                value={sum.topWinner ? sum.topWinner.name : "–"}
                caption={sum.topWinner ? `${sum.topWinner.wins} of ${sum.count} sessions` : "No winners marked"}
                accent={theme.accent}
              />
              <StatTile
                label="Last played"
                value={sum.lastSession ? shortDate(sum.lastSession.playedOn) : "–"}
                caption={sum.lastSession ? `${sum.lastSession.playerCount} players` : undefined}
                accent={theme.accent}
              />
            </TileRow>
          </View>
        )}
      </Section>

      {howTo.length > 0 ? (
        <Section label="How to play">
          <View style={[ui.card, styles.cardBody, styles.steps]}>
            {howTo.map((step, i) => (
              <Text key={i} style={type.body}>{`${i + 1}. ${step}`}</Text>
            ))}
          </View>
        </Section>
      ) : null}

      <Section label="Extra components">
        <View style={[ui.card, styles.cardBody]}>
          <Text style={type.body}>
            {game.externalComponents.trim() || "Nothing extra. Everything you need is in the box."}
          </Text>
        </View>
      </Section>
    </Screen>
  );
};

export default GameDetail;

const styles = StyleSheet.create({
  gameCard: {
    borderRadius: radius.card,
    padding: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  gameCardText: { flex: 1, gap: 4 },
  buttons: { gap: space.cardGap },
  cardBody: { padding: 14 },
  emptyCard: { paddingBottom: 20 },
  tiles: { gap: space.cardGap },
  steps: { gap: 8 },
});
