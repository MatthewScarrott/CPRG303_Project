"use no memo"; // React Hook Form updates its own state; the React Compiler must not memoize this screen
// Sign In: email and password, validated with Zod. Submit stays disabled while the form is invalid.
// When sign-in works, the root layout's Stack.Protected switches to the app by itself.
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { router, type Href } from "expo-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useAuth } from "@/context/AuthContext";
import AuthHeader from "@/components/AuthHeader";
import { Button, ErrorBanner, Screen, styles as ui } from "@/components/ui";
import { SubmitHint, TextField } from "@/components/FormField";
import { signInSchema, type SignInValues } from "@/lib/schemas";
import { colors, size, type } from "@/theme/theme";

const SignIn = () => {
  const { signIn } = useAuth();
  const [error, setError] = useState<string | null>(null);

  const { control, handleSubmit, formState } = useForm<SignInValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: "", password: "" },
    mode: "onTouched",
  });
  const { isValid, isSubmitting, isDirty } = formState;

  const onSubmit = async ({ email, password }: SignInValues) => {
    try {
      setError(null);
      const result = await signIn(email, password);
      if (!result.ok) setError(result.message);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't sign in. Check your connection and try again.");
    }
  };

  return (
    <Screen>
      <AuthHeader title="Sign in" subtitle="Welcome back. Sign in to see your shelf, scores and feedback." />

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
          placeholder="Your password"
          password
          autoCapitalize="none"
          autoComplete="current-password"
          textContentType="password"
          returnKeyType="go"
          onSubmitEditing={() => {
            if (isValid) void handleSubmit(onSubmit)();
          }}
        />

        {error ? <ErrorBanner message={error} /> : null}

        <Button title="Sign In" onPress={handleSubmit(onSubmit)} disabled={!isValid} loading={isSubmitting} />
        <SubmitHint show={!isValid && isDirty} text="Enter your email and password to sign in." />
      </View>

      <View style={styles.switchRow}>
        <Text style={[type.body, { color: colors.slate }]}>New to BoardBase?</Text>
        <Pressable
          onPress={() => router.replace("/sign-up" as Href)}
          style={styles.link}
          accessibilityRole="link"
          hitSlop={8}
        >
          <Text style={[type.bodyStrong, { color: colors.felt }]}>Create an account</Text>
        </Pressable>
      </View>
    </Screen>
  );
};

export default SignIn;

const styles = StyleSheet.create({
  card: { padding: 16, gap: 14 },
  switchRow: { flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 6, flexWrap: "wrap" },
  link: { minHeight: size.tap, justifyContent: "center" },
});
