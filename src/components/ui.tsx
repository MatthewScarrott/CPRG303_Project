// Shared building blocks for every BoardBase screen, matching the Figma components.
import type { ReactNode } from "react";
import {
  ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import GameArt from "@/components/GameArt";
import { playTimeLabel, playTimeText } from "@/lib/format";
import { colors, radius, size, space, type } from "@/theme/theme";
import type { Game } from "@/types";

// Room left under scrolling content for the floating tab bar
export const TAB_BAR_SPACE = 104;

// ---- Layout ----------------------------------------------------------------

type ScreenProps = {
  children: ReactNode;
  withTabBar?: boolean;
  footer?: ReactNode;
};

// Screen background, safe-area padding (W3D2) and scrolling content with the 20pt side margin.
// A screen with a footer (Record Session's Cancel/Save bar) lets the footer handle the bottom inset.
// KeyboardAvoidingView (C1 step 7) lifts the content when the keyboard opens on iOS, so the field
// being typed in and the footer's Save button stay above it. Android already resizes the window
// for the keyboard, and "height" there shrank the screen a second time (a blank gap above the keys).
export const Screen = ({ children, withTabBar = false, footer }: ScreenProps) => {
  const insets = useSafeAreaInsets();

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={[styles.screen, { paddingTop: insets.top, paddingBottom: footer ? 0 : insets.bottom }]}
    >
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: withTabBar ? TAB_BAR_SPACE : 24 }]}
        keyboardShouldPersistTaps="handled"
      >
        {children}
      </ScrollView>
      {footer}
    </KeyboardAvoidingView>
  );
};

type ScreenHeaderProps = {
  title: string;
  right?: ReactNode;
};

// Screen title with an optional icon or button on the right
export const ScreenHeader = ({ title, right }: ScreenHeaderProps) => {
  return (
    <View style={styles.header}>
      <Text style={type.title}>{title}</Text>
      {right}
    </View>
  );
};

type BackLinkProps = {
  label: string;
  color?: string;
};

// "‹ Library" link at the top of detail screens
export const BackLink = ({ label, color = colors.felt }: BackLinkProps) => {
  return (
    <Pressable
      onPress={() => router.back()}
      hitSlop={8}
      style={styles.backLink}
      accessibilityRole="button"
      accessibilityLabel={`Back to ${label}`}
    >
      <Ionicons name="chevron-back" size={20} color={color} />
      <Text style={[type.bodyStrong, { color }]}>{label}</Text>
    </Pressable>
  );
};

type SectionProps = {
  label: string;
  children: ReactNode;
};

// A labelled block such as "About this game" or "Results"
export const Section = ({ label, children }: SectionProps) => {
  return (
    <View style={styles.section}>
      <Text style={type.label}>{label}</Text>
      {children}
    </View>
  );
};

// ---- Controls --------------------------------------------------------------

type ButtonProps = {
  title: string;
  onPress: () => void;
  variant?: "primary" | "secondary";
  accent?: string;
  icon?: ReactNode;
  disabled?: boolean;
  loading?: boolean;
};

export const Button = ({
  title, onPress, variant = "primary", accent = colors.felt, icon, disabled = false, loading = false,
}: ButtonProps) => {
  const primary = variant === "primary";
  let textColor = accent;
  if (disabled) {
    textColor = colors.disabledText;
  } else if (primary) {
    textColor = colors.onAccent;
  }

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      style={({ pressed }) => [
        styles.button,
        primary ? { backgroundColor: disabled ? colors.disabled : accent } : styles.buttonSecondary,
        !primary && { borderColor: disabled ? colors.line : accent },
        pressed && styles.pressed,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={textColor} />
      ) : (
        <>
          {icon}
          <Text style={[type.bodyStrong, styles.centered, { color: textColor }]}>{title}</Text>
        </>
      )}
    </Pressable>
  );
};

type ChipProps = {
  label: string;
  selected: boolean;
  onPress: () => void;
  compact?: boolean;
};

// Round filter chip (Statistics game filter, Feedback category)
export const Chip = ({ label, selected, onPress, compact = false }: ChipProps) => {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.chip, compact && styles.chipCompact, selected && styles.chipSelected]}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
    >
      <Text
        style={[compact ? type.captionStrong : type.label, { color: selected ? colors.onAccent : colors.ink }]}
        numberOfLines={1}
      >
        {label}
      </Text>
    </Pressable>
  );
};

type SearchFieldProps = {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
};

export const SearchField = ({ label, value, onChangeText }: SearchFieldProps) => {
  return (
    <View style={styles.field}>
      <Text style={type.label}>{label}</Text>
      <View style={styles.inputRow}>
        <Ionicons name="search" size={24} color={colors.slate} />
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder="Search by title"
          placeholderTextColor={colors.slate}
          style={[type.body, styles.searchInput]}
          autoCorrect={false}
          returnKeyType="search"
          clearButtonMode="while-editing"
        />
      </View>
    </View>
  );
};

// ---- Game pieces -----------------------------------------------------------

type MetaPillsProps = {
  game: Game;
  accent?: string;
  onTint?: boolean;
};

// Players and play-time pills. `onTint` = white pills for the tinted game card.
// The label reads "3 to 4 players, 60 to 120 minutes" (the Figma "Meta pill" note asks for it).
export const MetaPills = ({ game, accent = colors.felt, onTint = false }: MetaPillsProps) => {
  const samePlayers = game.minPlayers === game.maxPlayers;
  const players = samePlayers ? `${game.minPlayers}` : `${game.minPlayers}–${game.maxPlayers}`;
  const playersLabel = samePlayers ? `${game.minPlayers} players` : `${game.minPlayers} to ${game.maxPlayers} players`;
  const background = onTint ? colors.card : colors.feltTint;

  return (
    <View style={styles.metaRow} accessibilityLabel={`${playersLabel}, ${playTimeLabel(game)}`}>
      <View style={[styles.metaPill, { backgroundColor: background }]}>
        <Ionicons name="people-outline" size={14} color={accent} />
        <Text style={[type.caption, { color: accent }]}>{players}</Text>
      </View>
      <View style={[styles.metaPill, { backgroundColor: background }]}>
        <Ionicons name="time-outline" size={14} color={accent} />
        <Text style={[type.caption, { color: accent }]}>{playTimeText(game)}</Text>
      </View>
    </View>
  );
};

type GameRowProps = {
  game: Game;
  onPress: () => void;
  trailing?: ReactNode;
  onShelf?: boolean;
  favourite?: boolean;
};

// The spoken label from the Phase 2 accessibility plan (B.2):
// "Catan, on your shelf, 3 to 4 players, 60 to 120 minutes"
export const gameRowLabel = (game: Game, onShelf = false, favourite = false) => {
  const players = game.minPlayers === game.maxPlayers
    ? `${game.minPlayers} players`
    : `${game.minPlayers} to ${game.maxPlayers} players`;
  const status = [favourite ? "favourite" : null, onShelf ? "on your shelf" : null].filter(Boolean);
  return [game.title, ...status, players, playTimeLabel(game)].join(", ");
};

// One game in a list (Library and Shelf). `trailing` is the shelf marker or favourite star.
export const GameRow = ({ game, onPress, trailing, onShelf = false, favourite = false }: GameRowProps) => {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.card, styles.gameRow, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel={gameRowLabel(game, onShelf, favourite)}
      accessibilityHint="Opens the game"
    >
      <GameArt title={game.title} />
      <View style={styles.gameRowText}>
        <Text style={type.bodyStrong} numberOfLines={1}>{game.title}</Text>
        <MetaPills game={game} />
      </View>
      {trailing}
      <Ionicons name="chevron-forward" size={24} color={colors.slate} />
    </Pressable>
  );
};

// ---- States ----------------------------------------------------------------

type EmptyStateProps = {
  icon: ReactNode;
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
};

export const EmptyState = ({ icon, title, message, actionLabel, onAction }: EmptyStateProps) => {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyIcon}>{icon}</View>
      <Text style={[type.bodyStrong, styles.centered]}>{title}</Text>
      {message ? <Text style={[type.body, styles.centered, { color: colors.slate }]}>{message}</Text> : null}
      {actionLabel && onAction ? (
        <View style={styles.emptyAction}>
          <Button title={actionLabel} onPress={onAction} variant={message ? "primary" : "secondary"} />
        </View>
      ) : null}
    </View>
  );
};

export const Loading = () => {
  return (
    <View style={styles.loading}>
      <ActivityIndicator size="large" color={colors.felt} />
    </View>
  );
};

type ErrorBannerProps = {
  message: string;
  onRetry?: () => void;
};

// Shows error.message from a failed load or save, with an optional retry
export const ErrorBanner = ({ message, onRetry }: ErrorBannerProps) => {
  return (
    <View style={styles.errorBanner} accessibilityRole="alert" accessibilityLiveRegion="polite">
      <Text style={[type.body, styles.errorText]}>{message}</Text>
      {onRetry ? (
        <Pressable onPress={onRetry} hitSlop={12} accessibilityRole="button" accessibilityLabel="Retry">
          <Text style={[type.bodyStrong, { color: colors.error }]}>Retry</Text>
        </Pressable>
      ) : null}
    </View>
  );
};

// ---- Data display ----------------------------------------------------------

type StatTileProps = {
  label: string;
  value: string;
  caption?: string;
  accent?: string;
};

export const StatTile = ({ label, value, caption, accent = colors.ink }: StatTileProps) => {
  return (
    <View style={[styles.card, styles.statTile]}>
      <Text style={[type.caption, { fontSize: 14 }]}>{label}</Text>
      <Text style={[type.stat, { color: accent }]} numberOfLines={1}>{value}</Text>
      {caption ? <Text style={type.caption} numberOfLines={1}>{caption}</Text> : null}
    </View>
  );
};

// Two tiles side by side
export const TileRow = ({ children }: { children: ReactNode }) => {
  return <View style={styles.tileRow}>{children}</View>;
};

type DateBlockProps = {
  month: string;
  day: string;
};

// The green NOV / 21 block on score rows
export const DateBlock = ({ month, day }: DateBlockProps) => {
  return (
    <View style={styles.dateBlock}>
      <Text style={[type.small, { letterSpacing: 0.5 }]}>{month}</Text>
      <Text style={[type.heading, { color: colors.felt }]}>{day}</Text>
    </View>
  );
};

type PillProps = {
  label: string;
  color?: string;
  background?: string;
  icon?: ReactNode;
};

// Small rounded label: feedback category, Winner badge
export const Pill = ({ label, color = colors.felt, background = colors.feltTint, icon }: PillProps) => {
  return (
    <View style={[styles.pill, { backgroundColor: background }]}>
      {icon}
      <Text style={[type.captionStrong, { color }]}>{label}</Text>
    </View>
  );
};

export const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.table },
  content: { paddingHorizontal: space.margin, paddingTop: 16, gap: space.sectionGap },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 44 },
  rowBetween: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  backLink: { flexDirection: "row", alignItems: "center", gap: 4, height: 44, alignSelf: "flex-start" },
  section: { gap: 8 },
  card: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.card,
  },
  pressed: { opacity: 0.85 },
  grow: { flex: 1 },
  gameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 72,
    paddingLeft: 12,
    paddingRight: 8,
    paddingVertical: 12,
  },
  gameRowText: { flex: 1, gap: 4 },
  iconButton: { width: size.tap, height: size.tap, alignItems: "center", justifyContent: "center" },
  // minHeight (not height) so a label that wraps at a large font size makes the button taller
  button: {
    minHeight: size.button,
    borderRadius: radius.button,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  buttonSecondary: { backgroundColor: colors.card, borderWidth: 1.5 },
  chip: {
    minHeight: size.tap,
    paddingHorizontal: 16,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.card,
    alignItems: "center",
    justifyContent: "center",
  },
  chipCompact: { paddingHorizontal: 6, flexGrow: 1 },
  chipSelected: { backgroundColor: colors.felt, borderColor: colors.felt },
  field: { gap: 6 },
  inputRow: {
    height: size.input,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.input,
  },
  searchInput: { flex: 1, paddingVertical: 0 },
  input: {
    minHeight: size.input,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.input,
  },
  inputError: { borderColor: colors.error, borderWidth: 1.5 },
  metaRow: { flexDirection: "row", gap: 6 },
  metaPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingLeft: 8,
    paddingRight: 10,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  empty: { alignItems: "center", gap: 8, paddingTop: 48, paddingHorizontal: 12 },
  emptyIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.feltTint,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  emptyAction: { alignSelf: "stretch", marginHorizontal: 50, marginTop: 12 },
  centered: { textAlign: "center" },
  loading: { paddingVertical: 48, alignItems: "center" },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.error,
    backgroundColor: colors.errorTint,
  },
  errorText: { color: colors.error, flex: 1 },
  statTile: { flex: 1, padding: 14, gap: 2 },
  tileRow: { flexDirection: "row", gap: space.cardGap },
  dateBlock: {
    width: 48,
    height: 52,
    borderRadius: 10,
    backgroundColor: colors.feltTint,
    alignItems: "center",
    justifyContent: "center",
  },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  divider: { height: 1, backgroundColor: colors.line },
});
