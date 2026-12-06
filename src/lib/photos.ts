// Board photos stay on the phone (Phase 2 storage plan): only the file path is saved in
// sessions.photo_uri. The camera writes to the cache folder, which the phone may clear,
// so on Save the photo is copied into the app's document folder.
import { Platform } from "react-native";
import { Directory, File, Paths } from "expo-file-system";

const PHOTO_FOLDER = "session-photos";

// If the copy fails, the original path is kept, so a copy problem never blocks saving the session
export async function keepPhoto(uri: string): Promise<string> {
  if (Platform.OS === "web") return uri; // no app folder on the web preview
  try {
    const folder = new Directory(Paths.document, PHOTO_FOLDER);
    if (uri.startsWith(folder.uri)) return uri; // already kept
    if (!folder.exists) folder.create({ intermediates: true, idempotent: true });

    const source = new File(uri);
    const ext = source.extension || ".jpg";
    const target = new File(folder, `session-${Date.now()}${ext}`);
    await source.copy(target);
    return target.uri;
  } catch {
    return uri;
  }
}

// A restored draft can point at a cache photo the phone has since deleted
export function photoExists(uri: string): boolean {
  if (Platform.OS === "web") return true;
  try {
    return new File(uri).exists;
  } catch {
    return false;
  }
}
