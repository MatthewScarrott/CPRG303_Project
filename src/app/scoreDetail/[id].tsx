// Score Detail: one recorded session, themed with the game's accent.
import { Image, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useBoardBase } from "@/context/BoardBaseContext";
import { BackLink, EmptyState, ErrorBanner, Loading, Pill, Screen, Section, styles as ui } from "@/components/ui";
import { photoExists } from "@/lib/photos";
import { fullDate, ranked } from "@/lib/sessionStats";
import { colors, gameTheme, radius, type } from "@/theme/theme";

const ScoreDetail = () => {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { sessions, isInitializing, loadError, refresh } = useBoardBase();
  const session = sessions.find((s) => s.id === id);
  const theme = gameTheme(session?.gameTitle);
  const back = <BackLink label="Scores" color={theme.accent} />;

  if (!session) {
    let state = <EmptyState icon={<Ionicons name="trophy-outline" size={28} color={colors.felt} />} title="Session not found" />;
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

  const rows = ranked(session);
  // Photos stay on the phone that took them (Phase 2 storage plan), so after signing in on
  // another phone, or reinstalling, the saved path may point at a file that isn't here
  const photoHere = !!session.photoUri && photoExists(session.photoUri);

  return (
    <Screen>
      {back}
      <View style={styles.titleBlock}>
        <Text style={type.heading}>{session.gameTitle}</Text>
        <Text style={[type.caption, styles.subtitle]}>
          {fullDate(session.playedOn)} · {session.playerCount} players
        </Text>
      </View>

      <Section label="Board photo">
        {photoHere && session.photoUri ? (
          <Image
            source={{ uri: session.photoUri }}
            style={[styles.photo, { backgroundColor: theme.tint }]}
            resizeMode="cover"
            accessibilityLabel={`Board photo from ${session.gameTitle} on ${fullDate(session.playedOn)}`}
          />
        ) : (
          <View style={styles.noPhoto}>
            <Ionicons name="camera-outline" size={24} color={colors.slate} />
            <Text style={[type.bodyStrong, styles.noPhotoText]}>
              {session.photoUri ? "This photo is saved on another phone" : "No board photo saved"}
            </Text>
          </View>
        )}
      </Section>

      <Section label="Results">
        <View style={[ui.card, styles.results]}>
          {rows.map((p, i) => {
            const first = p.rank === 1;
            return (
              <View key={`${p.playerName}-${i}`}>
                {i > 0 ? <View style={ui.divider} /> : null}
                <View style={styles.resultRow}>
                  <View style={[styles.rank, { backgroundColor: first ? colors.goldTint : colors.feltTint }]}>
                    <Text style={[type.captionStrong, styles.rankText, { color: first ? colors.goldInk : colors.felt }]}>
                      {p.rank}
                    </Text>
                  </View>
                  <Text style={[type.body, ui.grow]} numberOfLines={1}>{p.playerName}</Text>
                  {p.isWinner ? (
                    <Pill
                      label="Winner"
                      icon={<Ionicons name="trophy-outline" size={14} color={colors.goldInk} />}
                      color={colors.goldInk}
                      background={colors.goldTint}
                    />
                  ) : null}
                  <Text style={type.bodyStrong}>{p.score} pts</Text>
                </View>
              </View>
            );
          })}
        </View>
      </Section>

      {session.notes.trim() ? (
        <Section label="Notes">
          <View style={[ui.card, styles.notes]}>
            <Text style={type.body}>{session.notes}</Text>
          </View>
        </Section>
      ) : null}
    </Screen>
  );
};

export default ScoreDetail;

const styles = StyleSheet.create({
  titleBlock: { gap: 2 },
  subtitle: { fontSize: 14 },
  photo: { width: "100%", height: 200, borderRadius: radius.card },
  noPhoto: {
    height: 120,
    borderRadius: radius.card,
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: colors.line,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  noPhotoText: { color: colors.slate, textAlign: "center", paddingHorizontal: 16 },
  results: { paddingHorizontal: 14 },
  resultRow: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 52 },
  rank: { width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  rankText: { fontSize: 14 },
  notes: { padding: 14 },
});
