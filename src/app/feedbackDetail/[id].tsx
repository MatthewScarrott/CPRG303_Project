// Feedback Detail: one past submission.
import { StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useBoardBase } from "@/context/BoardBaseContext";
import { BackLink, EmptyState, ErrorBanner, Loading, Screen, Section, styles as ui } from "@/components/ui";
import { longDate } from "@/lib/sessionStats";
import { colors, radius, type } from "@/theme/theme";

const FeedbackDetail = () => {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { feedbackList, isInitializing, loadError, refresh } = useBoardBase();
  const item = feedbackList.find((f) => f.id === id);
  const back = <BackLink label="Feedback" />;

  if (!item) {
    let state = <EmptyState icon={<Ionicons name="chatbubble-outline" size={28} color={colors.felt} />} title="Feedback not found" />;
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

  return (
    <Screen>
      {back}
      <View style={styles.top}>
        <View style={styles.category}>
          <Text style={type.bodyStrong}>{item.category}</Text>
        </View>
        <Text style={type.caption}>Submitted {longDate(item.submittedAt)}</Text>
      </View>
      <Section label="Message">
        <View style={[ui.card, styles.message]}>
          <Text style={type.body}>{item.message}</Text>
        </View>
      </Section>
    </Screen>
  );
};

export default FeedbackDetail;

const styles = StyleSheet.create({
  top: { gap: 8 },
  category: {
    alignSelf: "flex-start",
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  message: { padding: 14 },
});
