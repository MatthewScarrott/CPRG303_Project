"use no memo"; // React Hook Form updates its own state; the React Compiler must not memoize this screen
// Record Session: one form for one game (the route id is the game id).
// - React Hook Form + Zod: date, number of players, a row per player (name, score, Winner), notes.
//   Save stays disabled while the form is invalid.
// - Board photo with an in-app camera (expo-camera), following the Phase 2 permission flow
//   (section 4.2), including refusal.
// - The unfinished form is kept in AsyncStorage per game, so it survives closing the app.
// - Save adds the session with addSession() and returns to the Scores tab.
import { useEffect, useMemo, useState } from "react";
import { AppState, Image, Linking, Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { router, useLocalSearchParams, type Href } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Controller, useFieldArray, useForm, useFormState, type Control } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import DateTimePicker, { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import { Camera, PermissionStatus } from "expo-camera";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useAuth } from "@/context/AuthContext";
import { useBoardBase } from "@/context/BoardBaseContext";
import CameraCapture from "@/components/CameraCapture";
import { BackLink, Button, EmptyState, ErrorBanner, Loading, Screen, Section, styles as ui } from "@/components/ui";
import { DraftNotice, FieldError, Notice, SubmitHint, TextField } from "@/components/FormField";
import { draftKey, useFormDraft } from "@/lib/drafts";
import { keepPhoto, photoExists } from "@/lib/photos";
import { LIMITS, makeRecordSessionSchema, recordSessionDraftShape, type RecordSessionValues } from "@/lib/schemas";
import { longDate, parseDay, toDayString } from "@/lib/sessionStats";
import { colors, gameTheme, radius, size, space, type, type GameTheme } from "@/theme/theme";
import type { Game } from "@/types";

type CameraStatus = "unknown" | "granted" | "denied";

const emptyPlayer = () => ({ playerName: "", score: "", isWinner: false });

const blankForm = (game: Game): RecordSessionValues => ({
  playedOn: toDayString(new Date()),
  playerCount: game.minPlayers,
  players: Array.from({ length: game.minPlayers }, emptyPlayer),
  notes: "",
  photoUri: null,
});

// ---- Screen: finds the game, then shows the form --------------------------------

const RecordSession = () => {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { games, isInitializing, loadError, refresh } = useBoardBase();
  const game = games.find((g) => g.id === id);
  const theme = gameTheme(game?.title);

  if (!game) {
    let state = <EmptyState icon={<Ionicons name="dice-outline" size={28} color={colors.felt} />} title="Game not found" />;
    if (isInitializing) state = <Loading />;
    else if (loadError) state = <ErrorBanner message={loadError} onRetry={refresh} />;
    return (
      <Screen>
        <BackLink label="Back" color={theme.accent} />
        {state}
      </Screen>
    );
  }

  return <RecordSessionForm key={game.id} game={game} theme={theme} />;
};

export default RecordSession;

// ---- The form ---------------------------------------------------------------------

type FormProps = { game: Game; theme: GameTheme };

const RecordSessionForm = ({ game, theme }: FormProps) => {
  const insets = useSafeAreaInsets();
  const { session } = useAuth();
  const { addSession } = useBoardBase();
  const [saveError, setSaveError] = useState<string | null>(null);
  const [showIosDate, setShowIosDate] = useState(false);

  const schema = useMemo(() => makeRecordSessionSchema(game), [game]);
  const form = useForm<RecordSessionValues>({
    resolver: zodResolver(schema),
    defaultValues: blankForm(game),
    mode: "onTouched",
  });
  const { control, handleSubmit, reset, setValue, watch, trigger, getFieldState, formState } = form;
  const { isValid, isSubmitting, isSubmitted, isDirty } = formState;
  const { fields, append, remove } = useFieldArray({ control, name: "players" });

  const userId = session?.user.id ?? null;
  const draft = useFormDraft({
    key: userId ? draftKey(userId, "recordSession", game.id) : null,
    form,
    shape: recordSessionDraftShape,
    isEmpty: (v) =>
      !v.notes?.trim() &&
      !v.photoUri &&
      (v.players ?? []).every((p) => !p?.playerName?.trim() && !p?.score?.trim() && !p?.isWinner),
    // Drop a photo the phone has deleted, and keep the player count inside this game's limits
    prepare: (d) => {
      const count = Math.min(Math.max(d.players.length, game.minPlayers), game.maxPlayers);
      const players = d.players.slice(0, count);
      while (players.length < count) players.push(emptyPlayer());
      return {
        ...d,
        playerCount: count,
        players,
        photoUri: d.photoUri && photoExists(d.photoUri) ? d.photoUri : null,
      };
    },
  });

  const players = watch("players");
  const playerCount = watch("playerCount");
  const photoUri = watch("photoUri");

  // Duplicate-name messages depend on other rows, so re-check rows the user has already filled in
  const nameKey = players.map((p) => p.playerName.trim().toLowerCase()).join("|");
  useEffect(() => {
    const touched = players
      .map((_, i) => `players.${i}.playerName` as const)
      .filter((n) => getFieldState(n).isTouched);
    if (touched.length) void trigger(touched);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nameKey]);

  // ---- Number of players (stepper) ----
  const changeCount = (delta: 1 | -1) => {
    const next = playerCount + delta;
    if (next < game.minPlayers || next > game.maxPlayers) return;
    if (delta === 1) append(emptyPlayer(), { shouldFocus: false });
    else remove(fields.length - 1);
    setValue("playerCount", next, { shouldDirty: true, shouldValidate: true });
  };

  // ---- Date ----
  const openDate = (value: string, onChange: (v: string) => void) => {
    if (Platform.OS === "android") {
      DateTimePickerAndroid.open({
        value: parseDay(value),
        mode: "date",
        maximumDate: new Date(),
        onChange: (event, date) => {
          if (event.type === "set" && date) onChange(toDayString(date));
        },
      });
    } else {
      setShowIosDate((s) => !s);
    }
  };

  // ---- Save / Cancel ----
  const onSave = async (values: RecordSessionValues) => {
    try {
      setSaveError(null);
      const keptPhoto = values.photoUri ? await keepPhoto(values.photoUri) : null;
      await addSession({
        gameId: game.id,
        gameTitle: game.title,
        playedOn: values.playedOn,
        playerCount: values.playerCount,
        playerScores: values.players.map((p) => ({
          playerName: p.playerName.trim(),
          score: Number(p.score),
          isWinner: p.isWinner,
        })),
        notes: values.notes.trim(),
        photoUri: keptPhoto,
      });
      await draft.discard();
      // Phase 2 plan: Save returns to the Scores tab, where the new session is at the top
      router.dismissAll();
      router.navigate("/scoreMenu" as Href);
    } catch (e) {
      // The draft is still saved, so nothing is lost if saving fails
      setSaveError(e instanceof Error ? e.message : "This session couldn't be saved. Please try again.");
    }
  };

  const onDiscard = async () => {
    await draft.discard();
    reset(blankForm(game));
  };

  const noWinner = players.length > 0 && players.every((p) => !p.isWinner);
  const rowsFilled = players.every((p) => p.playerName.trim() && p.score.trim());
  const winnerError = noWinner && (isSubmitted || rowsFilled) ? "Tick Winner for at least one player." : undefined;
  const busy = isSubmitting || !draft.ready;

  const footer = (
    <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 12) }]}>
      <View style={styles.grow}>
        <Button title="Cancel" variant="secondary" accent={theme.accent} onPress={() => router.back()} />
      </View>
      <View style={styles.grow}>
        <Button
          title="Save"
          accent={theme.accent}
          onPress={handleSubmit(onSave)}
          disabled={!isValid || busy}
          loading={isSubmitting}
        />
      </View>
    </View>
  );

  return (
    <Screen footer={footer}>
      <BackLink label={game.title} color={theme.accent} />
      <View style={ui.rowBetween}>
        <View style={styles.titleBlock}>
          <Text style={type.title} accessibilityRole="header">Record Session</Text>
          <Text style={type.caption}>{game.title}</Text>
        </View>
        <Ionicons name="clipboard-outline" size={26} color={theme.accent} />
      </View>

      {draft.restored ? <DraftNotice onDiscard={onDiscard} /> : null}

      {/* Date and number of players */}
      <View style={styles.twoCols}>
        <Controller
          control={control}
          name="playedOn"
          render={({ field, fieldState }) => (
            <View style={[styles.field, styles.grow]}>
              <Text style={type.label}>Date</Text>
              <Pressable
                onPress={() => openDate(field.value, field.onChange)}
                style={[ui.inputRow, styles.dateButton, fieldState.error && ui.inputError]}
                accessibilityRole="button"
                accessibilityLabel={`Date played, ${longDate(field.value)}`}
                accessibilityHint="Opens a calendar to change the date"
              >
                <Text style={[type.body, styles.grow]}>{longDate(field.value)}</Text>
                <Ionicons name="chevron-down" size={20} color={colors.slate} />
              </Pressable>
              {Platform.OS === "ios" && showIosDate ? (
                <View style={[ui.card, styles.iosPicker]}>
                  <DateTimePicker
                    value={parseDay(field.value)}
                    mode="date"
                    display="inline"
                    maximumDate={new Date()}
                    accentColor={theme.accent}
                    onChange={(_, date) => {
                      if (date) field.onChange(toDayString(date));
                    }}
                  />
                  <Button title="Done" variant="secondary" accent={theme.accent} onPress={() => setShowIosDate(false)} />
                </View>
              ) : null}
              <FieldError message={fieldState.error?.message} />
            </View>
          )}
        />

        <View style={[styles.field, styles.grow]}>
          <Text style={type.label}>Number of players</Text>
          <View
            style={styles.stepper}
            accessible
            accessibilityRole="adjustable"
            accessibilityLabel="Number of players"
            accessibilityValue={{ min: game.minPlayers, max: game.maxPlayers, now: playerCount }}
            accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
            onAccessibilityAction={(e) => changeCount(e.nativeEvent.actionName === "increment" ? 1 : -1)}
          >
            <StepButton
              icon="remove"
              label="Remove a player"
              disabled={playerCount <= game.minPlayers}
              onPress={() => changeCount(-1)}
              theme={theme}
            />
            <Text style={[type.bodyStrong, styles.stepValue]}>{playerCount}</Text>
            <StepButton
              icon="add"
              label="Add a player"
              disabled={playerCount >= game.maxPlayers}
              onPress={() => changeCount(1)}
              theme={theme}
            />
          </View>
          <Text style={type.caption}>
            {game.minPlayers === game.maxPlayers
              ? `${game.title} is for ${game.minPlayers} players.`
              : `${game.title} is for ${game.minPlayers} to ${game.maxPlayers} players.`}
          </Text>
        </View>
      </View>

      {/* Players and scores */}
      <Section label="Players and scores">
        <View style={styles.columnLabels} importantForAccessibility="no-hide-descendants">
          <Text style={[type.caption, styles.grow]}>Player name</Text>
          <Text style={[type.caption, styles.scoreCol]}>Score</Text>
          <Text style={[type.caption, styles.winnerCol]}>Winner?</Text>
        </View>
        {fields.map((f, i) => (
          <PlayerRow key={f.id} index={i} control={control} theme={theme} />
        ))}
        <FieldError message={winnerError} />
      </Section>

      {/* Notes */}
      <TextField
        control={control}
        name="notes"
        label="Notes (optional)"
        placeholder="Anything worth remembering about this game?"
        multiline
        counterMax={LIMITS.notesMax}
        maxLength={LIMITS.notesMax + 50}
      />

      {/* Board photo */}
      <Section label="Board photo">
        <BoardPhoto
          photoUri={photoUri}
          theme={theme}
          onChange={(uri) => setValue("photoUri", uri, { shouldDirty: true })}
        />
      </Section>

      {saveError ? <ErrorBanner message={saveError} /> : null}
      {draft.draftError ? <ErrorBanner message={draft.draftError} /> : null}
      <SubmitHint
        show={!isValid && (isDirty || isSubmitted)}
        text="Fill in every player's name and score and tick a winner to enable Save."
      />
    </Screen>
  );
};

// ---- One player row: name, score, Winner -------------------------------------------

type PlayerRowProps = { index: number; control: Control<RecordSessionValues>; theme: GameTheme };

const PlayerRow = ({ index, control, theme }: PlayerRowProps) => {
  const n = index + 1;
  // This row's messages, shown under the row so the three inputs stay lined up
  const { errors } = useFormState({ control, name: `players.${index}` });
  const rowErrors = errors.players?.[index];
  return (
    <View style={styles.playerRow}>
      <View style={styles.playerInputs}>
        <Controller
          control={control}
          name={`players.${index}.playerName`}
          render={({ field, fieldState }) => (
            <TextInput
              ref={field.ref}
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              placeholder={`Player ${n}`}
              placeholderTextColor={colors.slate}
              autoCapitalize="words"
              maxLength={LIMITS.playerNameMax + 10}
              accessibilityLabel={`Player ${n} name`}
              accessibilityHint={fieldState.error?.message}
              style={[type.body, ui.input, styles.nameInput, fieldState.error && ui.inputError]}
            />
          )}
        />
        <Controller
          control={control}
          name={`players.${index}.score`}
          render={({ field, fieldState }) => (
            <TextInput
              ref={field.ref}
              value={field.value}
              onChangeText={(t) => field.onChange(t.replace(/[^0-9]/g, ""))}
              onBlur={field.onBlur}
              placeholder="0"
              placeholderTextColor={colors.slate}
              keyboardType="number-pad"
              maxLength={4}
              accessibilityLabel={`Player ${n} score`}
              accessibilityHint={fieldState.error?.message}
              style={[type.body, ui.input, styles.scoreCol, styles.scoreInput, fieldState.error && ui.inputError]}
            />
          )}
        />
        <Controller
          control={control}
          name={`players.${index}.isWinner`}
          render={({ field }) => (
            <Pressable
              onPress={() => field.onChange(!field.value)}
              style={[styles.winner, styles.winnerCol, field.value && { borderColor: theme.accent, borderWidth: 1.5 }]}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: field.value }}
              accessibilityLabel={`Player ${n} is a winner`}
            >
              <View style={[styles.checkbox, field.value && { backgroundColor: theme.tint, borderColor: theme.accent }]}>
                {field.value ? <Ionicons name="checkmark" size={16} color={theme.accent} /> : null}
              </View>
              <Text style={type.bodyStrong}>Winner</Text>
            </Pressable>
          )}
        />
      </View>
      <FieldError message={rowErrors?.playerName?.message} />
      <FieldError message={rowErrors?.score?.message} />
    </View>
  );
};

type StepButtonProps = {
  icon: "add" | "remove";
  label: string;
  disabled: boolean;
  onPress: () => void;
  theme: GameTheme;
};

const StepButton = ({ icon, label, disabled, onPress, theme }: StepButtonProps) => (
  <Pressable
    onPress={onPress}
    disabled={disabled}
    style={[styles.stepButton, { backgroundColor: theme.tint }, disabled && styles.stepDisabled]}
    accessibilityRole="button"
    accessibilityLabel={label}
    accessibilityState={{ disabled }}
  >
    <Ionicons name={icon} size={20} color={disabled ? colors.slate : theme.accent} />
  </Pressable>
);

// ---- Board photo: camera with the Phase 2 permission flow -----------------------------
//
//  Situation (Phase 2, 4.2)                    What this shows
//  First visit, nothing asked yet              Helper text + "Take Board Photo"
//  Taps the button                             System permission dialog (asked only here, never on launch)
//  Allows                                      In-app camera opens (shutter, then Retake / Use Photo);
//                                              then a thumbnail + "Remove Photo"
//  Refuses                                     Gold notice; the dialog is not shown again
//  Opens Record Session again after refusing   Same notice + "enable it in Settings" (checked without a pop-up)
//  Cancels the camera / capture fails          "No photo captured…" and the form still saves

type BoardPhotoProps = { photoUri: string | null; theme: GameTheme; onChange: (uri: string | null) => void };

const BoardPhoto = ({ photoUri, theme, onChange }: BoardPhotoProps) => {
  const [status, setStatus] = useState<CameraStatus>("unknown");
  const [refusedBefore, setRefusedBefore] = useState(false); // refused on an earlier visit
  const [noCapture, setNoCapture] = useState(false);
  const [working, setWorking] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);

  // Read the current permission without asking, on open and whenever the app comes back
  // to the front (the user may have turned the camera on in Settings meanwhile)
  useEffect(() => {
    let active = true;
    const check = async (firstCheck: boolean) => {
      try {
        const p = await Camera.getCameraPermissionsAsync();
        if (!active) return;
        if (p.granted) setStatus("granted");
        else if (p.status === PermissionStatus.DENIED) {
          setStatus("denied");
          if (firstCheck) setRefusedBefore(true);
        } else setStatus("unknown");
      } catch {
        // If the status can't be read, the button still asks when tapped
      }
    };
    void check(true);
    const sub = AppState.addEventListener("change", (s) => {
      if (s === "active") void check(false);
    });
    return () => {
      active = false;
      sub.remove();
    };
  }, []);

  const takePhoto = async () => {
    setNoCapture(false);
    setWorking(true);
    try {
      if (status !== "granted") {
        const p = await Camera.requestCameraPermissionsAsync(); // the system dialog appears only here
        if (!p.granted) {
          setStatus("denied");
          onChange(null);
          return;
        }
        setStatus("granted");
      }
      setCameraOpen(true);
    } catch {
      setNoCapture(true);
    } finally {
      setWorking(false);
    }
  };

  const camera = (
    <CameraCapture
      visible={cameraOpen}
      accent={theme.accent}
      onCaptured={(uri) => {
        setCameraOpen(false);
        onChange(uri);
      }}
      onCancel={() => {
        setCameraOpen(false);
        setNoCapture(true);
      }}
      onFailed={() => {
        setCameraOpen(false);
        setNoCapture(true); // the session can still be saved without a photo
      }}
    />
  );

  if (photoUri) {
    return (
      <View style={styles.photoBlock}>
        <Image
          source={{ uri: photoUri }}
          style={[styles.photo, { backgroundColor: theme.tint }]}
          resizeMode="cover"
          accessibilityLabel="Photo of the board for this session"
        />
        <Text style={type.caption}>Photo added. It will be saved with this session.</Text>
        <Button title="Remove Photo" variant="secondary" accent={theme.accent} onPress={() => onChange(null)} />
      </View>
    );
  }

  if (status === "denied") {
    return (
      <Notice
        tone="gold"
        icon={<MaterialCommunityIcons name="camera-off-outline" size={24} color={colors.goldInk} />}
        title="Camera permission is off, this session will be saved without a photo."
        message={refusedBefore ? "You can enable camera access anytime in your phone's Settings." : undefined}
        action={refusedBefore ? { label: "Open Settings", onPress: () => void Linking.openSettings() } : undefined}
      />
    );
  }

  return (
    <View style={styles.photoBlock}>
      {camera}
      <Text style={type.caption}>
        {noCapture
          ? "No photo captured, tap Take Board Photo to try again, or save without a photo."
          : "Optional: snap a photo of your board setup or score sheet to save with this session."}
      </Text>
      <Button
        title="Take Board Photo"
        variant="secondary"
        accent={theme.accent}
        icon={<Ionicons name="camera-outline" size={20} color={theme.accent} />}
        onPress={takePhoto}
        loading={working}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  grow: { flex: 1 },
  titleBlock: { gap: 2, flex: 1 },
  field: { gap: 6 },
  twoCols: { flexDirection: "row", gap: space.cardGap, alignItems: "flex-start" },
  dateButton: { justifyContent: "space-between" },
  iosPicker: { padding: 8, gap: 8 },
  stepper: {
    height: size.input,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.input,
    overflow: "hidden",
  },
  stepButton: { width: size.tap + 4, height: "100%", alignItems: "center", justifyContent: "center" },
  stepDisabled: { opacity: 0.5 },
  stepValue: { flex: 1, textAlign: "center" },
  columnLabels: { flexDirection: "row", gap: 8 },
  playerRow: { gap: 4 },
  playerInputs: { flexDirection: "row", gap: 8, alignItems: "center" },
  nameInput: { flex: 1, minWidth: 0 }, // minWidth 0 lets the name box shrink so Winner stays on screen
  scoreCol: { width: 64 },
  scoreInput: { textAlign: "center" },
  winnerCol: { width: 104 },
  winner: {
    minHeight: size.input,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 10,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.input,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: radius.checkbox,
    borderWidth: 1.5,
    borderColor: colors.slate,
    alignItems: "center",
    justifyContent: "center",
  },
  photoBlock: { gap: 8 },
  photo: { width: "100%", height: 200, borderRadius: radius.card },
  footer: {
    flexDirection: "row",
    gap: space.cardGap,
    paddingHorizontal: space.margin,
    paddingTop: 12,
    backgroundColor: colors.card,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
});
