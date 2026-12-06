// Library: every game in the catalogue, with search.
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useBoardBase } from "@/context/BoardBaseContext";
import { EmptyState, ErrorBanner, GameRow, Loading, Screen, ScreenHeader, SearchField, styles as ui } from "@/components/ui";
import { colors, space } from "@/theme/theme";

const Library = () => {
  const { games, shelfGameIds, isInitializing, loadError, refresh } = useBoardBase();
  const [query, setQuery] = useState("");

  const q = query.trim().toLowerCase();
  const shown = q ? games.filter((g) => g.title.toLowerCase().includes(q)) : games;

  const openGame = (id: string) => {
    router.push(`/gameDetail/${id}`);
  };

  const profileButton = (
    <Pressable
      onPress={() => router.push("/profile")}
      style={styles.profileButton}
      accessibilityRole="button"
      accessibilityLabel="Profile"
    >
      <Ionicons name="person-outline" size={24} color={colors.felt} />
    </Pressable>
  );

  let content = (
    <View style={styles.list}>
      {shown.map((g) => (
        <GameRow
          key={g.id}
          game={g}
          onPress={() => openGame(g.id)}
          onShelf={shelfGameIds.includes(g.id)}
          trailing={
            shelfGameIds.includes(g.id) ? (
              <View style={ui.iconButton}>
                <Ionicons name="bookmark-outline" size={24} color={colors.felt} />
              </View>
            ) : null
          }
        />
      ))}
    </View>
  );

  if (isInitializing) {
    content = <Loading />;
  } else if (shown.length === 0 && q) {
    content = (
      <EmptyState
        icon={<Ionicons name="dice-outline" size={28} color={colors.felt} />}
        title={`No games match “${query.trim()}”`}
        actionLabel="Clear search"
        onAction={() => setQuery("")}
      />
    );
  } else if (shown.length === 0) {
    content = (
      <EmptyState
        icon={<Ionicons name="dice-outline" size={28} color={colors.felt} />}
        title="No games yet"
        message="The game catalogue is empty."
      />
    );
  }

  return (
    <Screen withTabBar>
      <ScreenHeader title="Library" right={profileButton} />
      <SearchField label="Search games" value={query} onChangeText={setQuery} />
      {loadError ? <ErrorBanner message={loadError} onRetry={refresh} /> : null}
      {content}
    </Screen>
  );
};

export default Library;

const styles = StyleSheet.create({
  profileButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.feltTint,
    alignItems: "center",
    justifyContent: "center",
  },
  list: { gap: space.cardGap },
});
