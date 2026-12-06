"use no memo"; // React Hook Form updates its own state; the React Compiler must not memoize this component
// The Feedback form card (Figma "Feedback submission form card"): category chips,
// message box and Submit. Validated with Zod; Submit stays disabled while invalid.
// An unfinished message is kept in AsyncStorage until it is sent or discarded.
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "@/context/AuthContext";
import { useBoardBase } from "@/context/BoardBaseContext";
import { Button, Chip, ErrorBanner, styles as ui } from "@/components/ui";
import { DraftNotice, FieldError, Notice, SubmitHint, TextField } from "@/components/FormField";
import { draftKey, useFormDraft } from "@/lib/drafts";
import { FEEDBACK_CATEGORIES, LIMITS, feedbackDraftShape, feedbackSchema, type FeedbackValues } from "@/lib/schemas";
import { colors, type } from "@/theme/theme";

const EMPTY: FeedbackValues = { category: "Game Suggestion", message: "" };

const FeedbackForm = () => {
  const { session } = useAuth();
  const { submitFeedback } = useBoardBase();
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const form = useForm<FeedbackValues>({
    resolver: zodResolver(feedbackSchema),
    defaultValues: EMPTY,
    mode: "onTouched", // a message appears once the user leaves the field, then updates as they type
  });
  const { control, handleSubmit, reset, formState } = form;
  const { isValid, isSubmitting } = formState;

  const userId = session?.user.id ?? null;
  const draft = useFormDraft({
    key: userId ? draftKey(userId, "feedback") : null,
    form,
    shape: feedbackDraftShape,
    isEmpty: (v) => !v.message?.trim(),
  });

  const onSubmit = async (values: FeedbackValues) => {
    try {
      setError(null);
      setSent(false);
      await submitFeedback({ category: values.category, message: values.message });
      await draft.discard();
      reset(EMPTY);
      setSent(true);
    } catch (e) {
      // The draft is kept, so nothing typed is lost when sending fails
      setError(e instanceof Error ? e.message : "Your feedback couldn't be sent. Please try again.");
    }
  };

  const onDiscard = async () => {
    await draft.discard();
    reset(EMPTY);
  };

  return (
    <View style={[ui.card, styles.card]}>
      {draft.restored ? <DraftNotice onDiscard={onDiscard} /> : null}
      {sent ? (
        <Notice
          icon={<Ionicons name="checkmark-circle-outline" size={22} color={colors.felt} />}
          title="Thanks, your feedback was sent."
          message="You'll find it under Past submissions."
        />
      ) : null}

      <Controller
        control={control}
        name="category"
        render={({ field, fieldState }) => (
          <View style={styles.field} accessibilityRole="radiogroup" accessibilityLabel="Category">
            <Text style={type.label}>Category</Text>
            <View style={styles.chips}>
              {FEEDBACK_CATEGORIES.map((c) => (
                <View
                  key={c}
                  style={styles.chip}
                  accessible
                  accessibilityRole="radio"
                  accessibilityState={{ checked: field.value === c }}
                  accessibilityLabel={c}
                >
                  <Chip compact label={c} selected={field.value === c} onPress={() => field.onChange(c)} />
                </View>
              ))}
            </View>
            <FieldError message={fieldState.error?.message} />
          </View>
        )}
      />

      <TextField
        control={control}
        name="message"
        label="Message"
        placeholder="Suggest a game, report an issue, or ask a question"
        multiline
        counterMax={LIMITS.feedbackMax}
        maxLength={LIMITS.feedbackMax + 50}
        onFocus={() => setSent(false)}
      />

      {error ? <ErrorBanner message={error} /> : null}
      {draft.draftError ? <ErrorBanner message={draft.draftError} /> : null}

      <Button
        title="Submit Feedback"
        onPress={handleSubmit(onSubmit)}
        disabled={!isValid || !draft.ready}
        loading={isSubmitting}
      />
      {/* Shown whenever Submit is disabled, not only after a change: "Game Suggestion" is already
          selected when the form opens, so choosing it doesn't count as a change */}
      <SubmitHint
        show={!isValid && draft.ready && !sent}
        text={`Write a message of at least ${LIMITS.feedbackMin} characters to enable Submit.`}
      />
    </View>
  );
};

export default FeedbackForm;

const styles = StyleSheet.create({
  card: { padding: 16, gap: 12 },
  field: { gap: 6 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { flexShrink: 0 }, // sized to the label, so "Game Suggestion" is never cut off
});
