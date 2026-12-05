// Record Session: placeholder so the "Record Session" button on Game Detail has somewhere to go.
// HARDY: build the Record Session form here (date, players, scores, winners, notes) with
// React Hook Form + Zod, and the board-photo camera flow (C4 Plant Diary lab), saving with
// addSession() from useBoardBase(). The route id is the game id.
// Kevin's theming to reuse: gameTheme(game.title).accent for the back link and buttons,
// and the shared Screen, BackLink, Section and Button components from @/components/ui.
import { StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useBoardBase } from "@/context/BoardBaseContext";
import { BackLink, EmptyState, Loading, Screen } from "@/components/ui";
import { colors, gameTheme, type } from "@/theme/theme";

const RecordSession = () => {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { games, isInitializing } = useBoardBase();
  const game = games.find((g) => g.id === id);
  const theme = gameTheme(game?.title);

  if (!game) {
    return (
      <Screen>
        <BackLink label="Back" color={theme.accent} />
        {isInitializing ? (
          <Loading />
        ) : (
          <EmptyState icon={<Ionicons name="dice-outline" size={28} color={colors.felt} />} title="Game not found" />
        )}
      </Screen>
    );
  }

  return (
    <Screen>
      <BackLink label={game.title} color={theme.accent} />
      <View style={styles.header}>
        <Text style={type.title}>Record Session</Text>
        <Text style={type.caption}>{game.title}</Text>
      </View>
    </Screen>
  );
};

export default RecordSession;

const styles = StyleSheet.create({
  header: { gap: 2 },
});
