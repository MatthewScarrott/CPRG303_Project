"use no memo"; // React Hook Form updates its own state; the React Compiler must not memoize this screen
// Sign Up: email, password and confirm password, validated with Zod.
// If signUp returns no session (email confirmation is on), the user stays here and is
// told to check their email. If a session does come back, Stack.Protected opens the app.
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { router, type Href } from "expo-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "@/context/AuthContext";
import AuthHeader from "@/components/AuthHeader";
import { Button, ErrorBanner, Screen, styles as ui } from "@/components/ui";
import { Notice, SubmitHint, TextField } from "@/components/FormField";
import { LIMITS, signUpSchema, type SignUpValues } from "@/lib/schemas";
import { colors, size, type } from "@/theme/theme";

const CONFIRM_MESSAGE = "Check your email to confirm your account";

const SignUp = () => {
  const { signUp } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [confirmFor, setConfirmFor] = useState<string | null>(null); // the email waiting to be confirmed

  const { control, handleSubmit, reset, watch, trigger, getFieldState, formState } = useForm<SignUpValues>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { email: "", password: "", confirmPassword: "" },
    mode: "onTouched",
  });
  const { isValid, isSubmitting } = formState;

  // The "don't match" message sits on Confirm password, so re-check it when the first password changes
  const password = watch("password");
  useEffect(() => {
    if (getFieldState("confirmPassword").isTouched) void trigger("confirmPassword");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [password]);

  const onSubmit = async ({ email, password }: SignUpValues) => {
    try {
      setError(null);
      setConfirmFor(null);
      const result = await signUp(email, password);
      if (!result.ok) {
        setError(result.message);
      } else if (result.needsConfirmation) {
        // No session yet: stay on this screen. Keep the email, clear the passwords.
        setConfirmFor(email);
        reset({ email, password: "", confirmPassword: "" });
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't create your account. Check your connection and try again.");
    }
  };

  return (
    <Screen>
      <AuthHeader title="Create account" subtitle="Save your shelf, scores and feedback to your own account." />

      {confirmFor ? (
        <Notice
          icon={<Ionicons name="mail-outline" size={22} color={colors.felt} />}
          title={CONFIRM_MESSAGE}
          message={`We sent a link to ${confirmFor}. Open it, then come back and sign in.`}
        />
      ) : null}

      <View style={[ui.card, styles.card]}>
        <TextField
          control={control}
          name="email"
          label="Email"
          placeholder="you@example.com"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          keyboardType="email-address"
          textContentType="emailAddress"
          returnKeyType="next"
        />
        <TextField
          control={control}
          name="password"
          label="Password"
          hint={`At least ${LIMITS.passwordMin} characters.`}
          placeholder="Choose a password"
          password
          autoCapitalize="none"
          autoComplete="new-password"
          textContentType="newPassword"
          returnKeyType="next"
        />
        <TextField
          control={control}
          name="confirmPassword"
          label="Confirm password"
          placeholder="Type it again"
          password
          autoCapitalize="none"
          autoComplete="new-password"
          textContentType="newPassword"
          returnKeyType="done"
        />

        {error ? <ErrorBanner message={error} /> : null}

        <Button title="Create Account" onPress={handleSubmit(onSubmit)} disabled={!isValid} loading={isSubmitting} />
        <SubmitHint show={!isValid} text="Fill in every field to create your account." />
      </View>

      <View style={styles.switchRow}>
        <Text style={[type.body, { color: colors.slate }]}>Already have an account?</Text>
        <Pressable
          onPress={() => router.replace("/sign-in" as Href)}
          style={styles.link}
          accessibilityRole="link"
          hitSlop={8}
        >
          <Text style={[type.bodyStrong, { color: colors.felt }]}>Sign in</Text>
        </Pressable>
      </View>
    </Screen>
  );
};

export default SignUp;

const styles = StyleSheet.create({
  card: { padding: 16, gap: 14 },
  switchRow: { flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 6, flexWrap: "wrap" },
  link: { minHeight: size.tap, justifyContent: "center" },
});
