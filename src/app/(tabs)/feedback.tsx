// Feedback: send a suggestion, improvement or question, and see past submissions.
// Kevin: screen layout, header and the "Past submissions" list.
// Hardy: the feedback form (Category chips, Message, Submit) with React Hook Form + Zod.
import { Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useBoardBase } from "@/context/BoardBaseContext";
import { EmptyState, ErrorBanner, Loading, Pill, Screen, ScreenHeader, Section, styles as ui } from "@/components/ui";
import { longDate } from "@/lib/sessionStats";
import { colors, space, type } from "@/theme/theme";

const Feedback = () => {
  const { feedbackList, isInitializing, loadError, refresh } = useBoardBase();

  const openFeedback = (id: string) => {
    router.push(`/feedbackDetail/${id}`);
  };

  let pastList = (
    <View style={styles.list}>
      {feedbackList.map((f) => (
        <Pressable
          key={f.id}
          onPress={() => openFeedback(f.id)}
          style={({ pressed }) => [ui.card, styles.pastCard, pressed && ui.pressed]}
        >
          <View style={[ui.rowBetween, styles.pastTop]}>
            <Pill label={f.category} />
            <Text style={type.caption}>{longDate(f.submittedAt)}</Text>
          </View>
          <View style={styles.pastMessageRow}>
            <Text style={[type.body, ui.grow]} numberOfLines={3}>{f.message}</Text>
            <Ionicons name="chevron-forward" size={24} color={colors.slate} />
          </View>
        </Pressable>
      ))}
    </View>
  );

  if (isInitializing) {
    pastList = <Loading />;
  } else if (feedbackList.length === 0) {
    pastList = (
      <EmptyState
        icon={<Ionicons name="chatbubble-outline" size={28} color={colors.felt} />}
        title="No feedback sent yet"
        message="Use the form above to suggest a board game or share feedback."
      />
    );
  }

  return (
    <Screen withTabBar>
      <ScreenHeader title="Feedback" />

      {/* HARDY: the feedback form card goes here (Figma "Feedback submission form card").
          Card style: [ui.card, { padding: 16, gap: 12 }]. Use ui.input for the Message box,
          ui.inputError for the red border, <Chip compact /> for categories and <Button /> for Submit.
          Send it with submitFeedback({ category, message }) from useBoardBase(). */}

      <Section label="Past submissions">
        {loadError ? <ErrorBanner message={loadError} onRetry={refresh} /> : null}
        {pastList}
      </Section>
    </Screen>
  );
};

export default Feedback;

const styles = StyleSheet.create({
  list: { gap: space.cardGap },
  pastCard: { padding: 14, gap: 8 },
  // At large font sizes the date drops under the category pill instead of running into it
  pastTop: { flexWrap: "wrap", gap: 8 },
  pastMessageRow: { flexDirection: "row", alignItems: "center", gap: 8 },
});
