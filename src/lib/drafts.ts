// Unfinished-form drafts kept in AsyncStorage, so a half-filled Record Session or
// Feedback form is still there after the app is fully closed and reopened.
//
// Keys:  boardbase:draft:<userId>:feedback
//        boardbase:draft:<userId>:recordSession:<gameId>
// The user id is part of the key, so two accounts on one phone never see each other's drafts.
import { useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { FieldValues, UseFormReturn } from "react-hook-form";
import type { z } from "zod";

const PREFIX = "boardbase:draft";
const SAVE_DELAY_MS = 400;

export const draftKey = (userId: string, form: "feedback" | "recordSession", id?: string) =>
  [PREFIX, userId, form, id].filter(Boolean).join(":");

// Returns the saved draft, or null when there is none (the empty state).
// A draft that can't be read or no longer fits the form's shape is deleted and ignored.
export async function loadDraft<T>(key: string, shape: z.ZodType<T>): Promise<T | null> {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (raw === null) return null;
    const parsed = shape.safeParse(JSON.parse(raw));
    if (parsed.success) return parsed.data;
    await AsyncStorage.removeItem(key);
    return null;
  } catch {
    await AsyncStorage.removeItem(key).catch(() => undefined);
    return null;
  }
}

export async function saveDraft(key: string, value: unknown) {
  await AsyncStorage.setItem(key, JSON.stringify(value));
}

export async function clearDraft(key: string) {
  await AsyncStorage.removeItem(key);
}

// Clears every draft for one user (for example after signing out)
export async function clearAllDrafts(userId: string) {
  const keys = await AsyncStorage.getAllKeys();
  const mine = keys.filter((k) => k.startsWith(`${PREFIX}:${userId}:`));
  if (mine.length) await AsyncStorage.multiRemove(mine);
}

type UseFormDraftOptions<T extends FieldValues> = {
  key: string | null; // null while there's no signed-in user: nothing is loaded or saved
  form: UseFormReturn<T>;
  shape: z.ZodType<T>;
  isEmpty: (values: T) => boolean; // an empty form deletes the draft instead of saving it
  prepare?: (draft: T) => Promise<T> | T; // fix up a restored draft before it is shown
};

// Loads the draft once, then saves the form as the user types (and right away when the
// app goes to the background, so closing the app straight after typing keeps it too).
export function useFormDraft<T extends FieldValues>({ key, form, shape, isEmpty, prepare }: UseFormDraftOptions<T>) {
  const [ready, setReady] = useState(false);
  const [restored, setRestored] = useState(false);
  const [draftError, setDraftError] = useState<string | null>(null);
  const latest = useRef<T | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Keep the latest options in refs so the effects below only re-run when the key changes
  const opts = useRef({ form, shape, isEmpty, prepare });
  opts.current = { form, shape, isEmpty, prepare };

  // 1. Load. Saving stays off until this finishes, so the empty starting form can't
  //    overwrite a saved draft.
  useEffect(() => {
    let active = true;
    setReady(false);
    setRestored(false);
    if (!key) return;
    (async () => {
      try {
        let draft = await loadDraft(key, opts.current.shape);
        if (draft && opts.current.prepare) draft = await opts.current.prepare(draft);
        if (!active) return;
        if (draft && !opts.current.isEmpty(draft)) {
          opts.current.form.reset(draft);
          setRestored(true);
          // Show what is still missing in the restored form
          await opts.current.form.trigger();
        }
      } catch (e) {
        if (active) setDraftError(e instanceof Error ? e.message : "Could not load your saved draft.");
      } finally {
        if (active) setReady(true);
      }
    })();
    return () => {
      active = false;
    };
  }, [key]);

  // 2. Save as the user types
  useEffect(() => {
    if (!key || !ready) return;

    const write = async (values: T) => {
      try {
        if (opts.current.isEmpty(values)) await clearDraft(key);
        else await saveDraft(key, values);
      } catch (e) {
        setDraftError(e instanceof Error ? e.message : "Could not save your draft.");
      }
    };
    const flush = () => {
      if (timer.current) clearTimeout(timer.current);
      timer.current = null;
      if (latest.current) {
        const values = latest.current;
        latest.current = null;
        void write(values);
      }
    };

    const sub = opts.current.form.watch((values) => {
      latest.current = values as T;
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(flush, SAVE_DELAY_MS);
    });
    const appState = AppState.addEventListener("change", (state) => {
      if (state !== "active") flush();
    });

    return () => {
      sub.unsubscribe();
      appState.remove();
      flush(); // leaving the screen saves the last few keystrokes too
    };
  }, [key, ready]);

  // Stop any pending save and delete the stored draft (after a successful submit, or Discard)
  const discard = async () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    latest.current = null;
    setRestored(false);
    if (key) {
      try {
        await clearDraft(key);
      } catch (e) {
        setDraftError(e instanceof Error ? e.message : "Could not delete your draft.");
      }
    }
  };

  return { ready, restored, draftError, discard };
}
