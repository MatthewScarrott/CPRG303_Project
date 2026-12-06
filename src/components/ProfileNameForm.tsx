"use no memo"; // React Hook Form updates its own state; the React Compiler must not memoize this component
// Profile name card: the display name shown on Profile, saved with saveProfile().
import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Ionicons } from "@expo/vector-icons";
import { useBoardBase } from "@/context/BoardBaseContext";
import { Button, ErrorBanner, styles as ui } from "@/components/ui";
import { Notice, TextField } from "@/components/FormField";
import { LIMITS, profileNameSchema, type ProfileNameValues } from "@/lib/schemas";
import { colors } from "@/theme/theme";

const ProfileNameForm = () => {
  const { profile, saveProfile } = useBoardBase();
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const { control, handleSubmit, reset, formState } = useForm<ProfileNameValues>({
    resolver: zodResolver(profileNameSchema),
    defaultValues: { displayName: profile?.displayName ?? "" },
    mode: "onTouched",
  });
  const { isValid, isDirty, isSubmitting } = formState;

  // The profile loads after sign-in; fill the field once it arrives (unless the user is already typing)
  const savedName = profile?.displayName ?? "";
  useEffect(() => {
    if (!isDirty) reset({ displayName: savedName });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [savedName]);

  const onSubmit = async ({ displayName }: ProfileNameValues) => {
    try {
      setError(null);
      setSaved(false);
      await saveProfile(displayName);
      reset({ displayName }); // the saved name becomes the new starting value
      setSaved(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Your name couldn't be saved. Please try again.");
    }
  };

  return (
    <View style={[ui.card, styles.card]}>
      <TextField
        control={control}
        name="displayName"
        label="Your name"
        placeholder="For example, Maya"
        autoCapitalize="words"
        autoComplete="name"
        maxLength={LIMITS.nameMax + 10}
        returnKeyType="done"
        onFocus={() => setSaved(false)}
      />
      {error ? <ErrorBanner message={error} /> : null}
      {saved ? (
        <Notice icon={<Ionicons name="checkmark-circle-outline" size={22} color={colors.felt} />} title="Name saved." />
      ) : null}
      <Button
        title="Save Name"
        onPress={handleSubmit(onSubmit)}
        disabled={!isValid || !isDirty}
        loading={isSubmitting}
      />
    </View>
  );
};

export default ProfileNameForm;

const styles = StyleSheet.create({
  card: { padding: 16, gap: 12 },
});
