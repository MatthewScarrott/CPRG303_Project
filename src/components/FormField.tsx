"use no memo"; // React Hook Form updates its own state; the React Compiler must not memoize these components
// Form building blocks shared by every BoardBase form (Feedback, Record Session,
// Sign In, Sign Up, Profile name), drawn to match the Figma inputs.
import { useState, type ReactNode } from "react";
import { Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from "react-native";
import { Controller, type Control, type FieldPath, type FieldValues } from "react-hook-form";
import { Ionicons } from "@expo/vector-icons";
import { styles as ui } from "@/components/ui";
import { colors, radius, size, type } from "@/theme/theme";

type FieldErrorProps = { message?: string };

// Red text under a field. Announced by screen readers as soon as it appears.
export const FieldError = ({ message }: FieldErrorProps) => {
  if (!message) return null;
  return (
    <Text style={styles.error} accessibilityRole="alert" accessibilityLiveRegion="polite">
      {message}
    </Text>
  );
};

type TextFieldProps<T extends FieldValues> = {
  control: Control<T>;
  name: FieldPath<T>;
  label?: string;
  hint?: string; // small slate text under the label
  counterMax?: number; // shows "12/500" under the field
  password?: boolean; // hides the text and adds a Show/Hide button
  inputStyle?: TextInputProps["style"];
} & Omit<TextInputProps, "value" | "onChangeText" | "onBlur" | "style" | "secureTextEntry">;

// A labelled text input wired to React Hook Form. Red border and message when invalid.
export function TextField<T extends FieldValues>({
  control, name, label, hint, counterMax, password = false, inputStyle, multiline, ...inputProps
}: TextFieldProps<T>) {
  const [hidden, setHidden] = useState(true);

  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => {
        const error = fieldState.error?.message;
        const text = typeof field.value === "string" ? field.value : String(field.value ?? "");
        return (
          <View style={styles.field}>
            {label ? <Text style={type.label}>{label}</Text> : null}
            {hint ? <Text style={type.caption}>{hint}</Text> : null}
            <View style={styles.inputWrap}>
              <TextInput
                {...inputProps}
                ref={field.ref}
                value={text}
                onChangeText={field.onChange}
                onBlur={field.onBlur}
                multiline={multiline}
                secureTextEntry={password && hidden}
                placeholderTextColor={colors.slate}
                accessibilityLabel={inputProps.accessibilityLabel ?? label}
                accessibilityHint={error ?? inputProps.accessibilityHint}
                style={[
                  type.body,
                  ui.input,
                  multiline && styles.multiline,
                  password && styles.withToggle,
                  error ? ui.inputError : null,
                  inputStyle,
                ]}
              />
              {password ? (
                <Pressable
                  onPress={() => setHidden((h) => !h)}
                  style={styles.toggle}
                  accessibilityRole="button"
                  accessibilityLabel={hidden ? "Show password" : "Hide password"}
                >
                  <Ionicons name={hidden ? "eye-outline" : "eye-off-outline"} size={22} color={colors.slate} />
                </Pressable>
              ) : null}
            </View>
            <View style={styles.below}>
              <View style={styles.grow}>
                <FieldError message={error} />
              </View>
              {counterMax ? (
                <Text style={[type.caption, text.length > counterMax && { color: colors.error }]}>
                  {text.length}/{counterMax}
                </Text>
              ) : null}
            </View>
          </View>
        );
      }}
    />
  );
}

type NoticeProps = {
  icon: ReactNode;
  title: string;
  message?: string;
  tone?: "info" | "gold";
  action?: { label: string; onPress: () => void };
};

// A soft card for non-error messages: "Check your email…", a restored draft,
// or the camera-refused notice (gold, as in the Figma mock-up).
export const Notice = ({ icon, title, message, tone = "info", action }: NoticeProps) => {
  const gold = tone === "gold";
  return (
    <View
      style={[styles.notice, gold ? styles.noticeGold : styles.noticeInfo]}
      accessibilityRole="summary"
      accessibilityLiveRegion="polite"
    >
      {icon}
      <View style={styles.grow}>
        <Text style={[type.bodyStrong, { color: colors.ink }]}>{title}</Text>
        {/* ink, not slate: slate on the green tint is only 4.96:1, under the 5.2:1 in our Phase 2 plan */}
        {message ? <Text style={[type.caption, { color: gold ? colors.goldInk : colors.ink }]}>{message}</Text> : null}
        {action && gold ? (
          <Pressable onPress={action.onPress} style={styles.noticeLink} accessibilityRole="button" hitSlop={8}>
            <Text style={[type.bodyStrong, { color: colors.goldInk, textDecorationLine: "underline" }]}>{action.label}</Text>
          </Pressable>
        ) : null}
      </View>
      {action && !gold ? (
        <Pressable onPress={action.onPress} style={styles.noticeAction} accessibilityRole="button" hitSlop={8}>
          <Text style={[type.bodyStrong, { color: colors.felt }]}>{action.label}</Text>
        </Pressable>
      ) : null}
    </View>
  );
};

type DraftNoticeProps = { onDiscard: () => void };

export const DraftNotice = ({ onDiscard }: DraftNoticeProps) => (
  <Notice
    icon={<Ionicons name="document-text-outline" size={22} color={colors.felt} />}
    title="Draft restored"
    message="We kept what you typed last time."
    action={{ label: "Discard", onPress: onDiscard }}
  />
);

// Small text under a disabled Submit button saying why it can't be pressed yet
export const SubmitHint = ({ show, text = "Fix the highlighted fields to continue." }: { show: boolean; text?: string }) =>
  show ? <Text style={[type.caption, styles.centered]}>{text}</Text> : null;

export const styles = StyleSheet.create({
  field: { gap: 6 },
  inputWrap: { justifyContent: "center" },
  multiline: { minHeight: 112, textAlignVertical: "top" },
  withToggle: { paddingRight: size.tap + 4 },
  toggle: {
    position: "absolute",
    right: 2,
    width: size.tap,
    height: size.tap,
    alignItems: "center",
    justifyContent: "center",
  },
  below: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  grow: { flex: 1 },
  error: { fontSize: 13, lineHeight: 18, color: colors.error },
  centered: { textAlign: "center" },
  notice: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: radius.card,
    borderWidth: 1,
  },
  noticeInfo: { backgroundColor: colors.feltTint, borderColor: colors.feltTint },
  noticeGold: { backgroundColor: colors.goldTint, borderColor: colors.gold },
  noticeAction: { minHeight: size.tap, justifyContent: "center" },
  noticeLink: { minHeight: size.tap, justifyContent: "center", alignSelf: "flex-start" },
});
