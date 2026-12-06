// My Shelf: the games the user saved, favourites first.
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useBoardBase } from "@/context/BoardBaseContext";
import GameArt from "@/components/GameArt";
import {
  EmptyState, ErrorBanner, GameRow, Loading, Screen, ScreenHeader, SearchField, Section, styles as ui,
} from "@/components/ui";
import { colors, space, type } from "@/theme/theme";

const Shelf = () => {
  const { games, shelfGameIds, favouriteGameIds, toggleFavourite, isInitializing, loadError, refresh } = useBoardBase();
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);

  const shelfGames = games.filter((g) => shelfGameIds.includes(g.id));
  const favourites = shelfGames.filter((g) => favouriteGameIds.includes(g.id));
  const q = query.trim().toLowerCase();
  const shown = q ? shelfGames.filter((g) => g.title.toLowerCase().includes(q)) : shelfGames;

  // ?from=Shelf makes Game Detail's back link say "Shelf"
  const openGame = (id: string) => {
    router.push(`/gameDetail/${id}?from=Shelf`);
  };

  const onStar = async (id: string) => {
    try {
      setError(null);
      await toggleFavourite(id);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not update favourites.");
    }
  };

  const header = (
    <ScreenHeader title="My Shelf" right={<Ionicons name="bookmark-outline" size={24} color={colors.felt} />} />
  );

  if (isInitializing) {
    return (
      <Screen withTabBar>
        {header}
        <Loading />
      </Screen>
    );
  }

  if (shelfGames.length === 0) {
    return (
      <Screen withTabBar>
        {header}
        {loadError ? <ErrorBanner message={loadError} onRetry={refresh} /> : null}
        <EmptyState
          icon={<Ionicons name="bookmark-outline" size={28} color={colors.felt} />}
          title="Your shelf is empty"
          message="Open a game in the Library and tap Add to Shelf to keep it here."
          actionLabel="Browse Library"
          onAction={() => router.push("/")}
        />
      </Screen>
    );
  }

  return (
    <Screen withTabBar>
      {header}
      {loadError ? <ErrorBanner message={loadError} onRetry={refresh} /> : null}
      {error ? <ErrorBanner message={error} /> : null}

      {favourites.length > 0 ? (
        <Section label="Favourites">
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.favouriteRow}
            style={styles.bleed}
          >
            <View style={styles.edgeSpacer} />
            {favourites.map((g) => (
              <Pressable
                key={g.id}
                onPress={() => openGame(g.id)}
                style={({ pressed }) => [ui.card, styles.favouriteCard, pressed && ui.pressed]}
                accessibilityRole="button"
                accessibilityLabel={`${g.title}, favourite`}
                accessibilityHint="Opens the game"
              >
                <View style={ui.rowBetween}>
                  <GameArt title={g.title} />
                  <Ionicons name="star" size={20} color={colors.gold} />
                </View>
                <Text style={type.bodyStrong} numberOfLines={1}>{g.title}</Text>
              </Pressable>
            ))}
            <View style={styles.edgeSpacer} />
          </ScrollView>
        </Section>
      ) : null}

      <SearchField label="Search your shelf" value={query} onChangeText={setQuery} />

      <Section label={`All saved games (${shelfGames.length})`}>
        {shown.length === 0 ? (
          <Text style={[type.body, styles.noMatch]}>No saved games match “{query.trim()}”.</Text>
        ) : (
          <View style={styles.list}>
            {shown.map((g) => {
              const fav = favouriteGameIds.includes(g.id);
              return (
                <GameRow
                  key={g.id}
                  game={g}
                  onPress={() => openGame(g.id)}
                  onShelf
                  favourite={fav}
                  trailing={
                    <Pressable
                      onPress={() => onStar(g.id)}
                      style={ui.iconButton}
                      accessibilityRole="button"
                      accessibilityLabel={fav ? `Remove ${g.title} from favourites` : `Add ${g.title} to favourites`}
                    >
                      <Ionicons name={fav ? "star" : "star-outline"} size={24} color={fav ? colors.gold : colors.slate} />
                    </Pressable>
                  }
                />
              );
            })}
          </View>
        )}
      </Section>
    </Screen>
  );
};

export default Shelf;

const styles = StyleSheet.create({
  // The favourites row scrolls edge to edge, but its first card still lines up with the 20pt margin
  bleed: { marginHorizontal: -space.margin },
  favouriteRow: { gap: 10 },
  edgeSpacer: { width: space.margin - 10 },
  favouriteCard: { width: 114, padding: 10, gap: 8 },
  noMatch: { color: colors.slate, paddingVertical: 12 },
  list: { gap: space.cardGap },
});
