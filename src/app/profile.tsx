// Profile: the signed-in account, activity counts and Sign Out.
// The Figma mock-up showed a device ID; the app now uses accounts, so this card shows the email instead.
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "@/context/AuthContext";
import { useBoardBase } from "@/context/BoardBaseContext";
import ProfileNameForm from "@/components/ProfileNameForm";
import { BackLink, Button, ErrorBanner, Screen, ScreenHeader, Section, styles as ui } from "@/components/ui";
import { colors, type } from "@/theme/theme";

const Profile = () => {
  const { session, signOut } = useAuth();
  const { shelfGameIds, sessions, feedbackList, profile } = useBoardBase();
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSignOut = async () => {
    try {
      setSigningOut(true);
      setError(null);
      await signOut(); // the root layout sends the user to sign-in once the session is gone
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not sign out.");
      setSigningOut(false);
    }
  };

  const activity = [
    { label: "Games on your shelf", value: shelfGameIds.length },
    { label: "Sessions recorded", value: sessions.length },
    { label: "Feedback sent", value: feedbackList.length },
  ];

  return (
    <Screen>
      <BackLink label="Library" />
      <ScreenHeader title="Profile" />

      <Section label="Account">
        <View style={[ui.card, styles.account]}>
          <View style={styles.avatar}>
            <Ionicons name="person-outline" size={24} color={colors.felt} />
          </View>
          <View style={styles.accountText}>
            <Text style={type.caption}>{profile?.displayName ? profile.displayName : "Signed in as"}</Text>
            <Text style={type.bodyStrong} numberOfLines={1}>{session?.user.email ?? "Unknown email"}</Text>
            <Text style={type.caption}>Your shelf, scores and feedback are saved to this account.</Text>
          </View>
        </View>
      </Section>

      <Section label="Display name">
        <ProfileNameForm />
      </Section>

      <Section label="Your activity">
        <View style={[ui.card, styles.activity]}>
          {activity.map((a, i) => (
            <View key={a.label}>
              {i > 0 ? <View style={ui.divider} /> : null}
              <View style={[ui.rowBetween, styles.activityRow]}>
                <Text style={type.body}>{a.label}</Text>
                <Text style={type.bodyStrong}>{a.value}</Text>
              </View>
            </View>
          ))}
        </View>
      </Section>

      {error ? <ErrorBanner message={error} /> : null}
      <Button title="Sign Out" variant="secondary" onPress={onSignOut} loading={signingOut} />
    </Screen>
  );
};

export default Profile;

const styles = StyleSheet.create({
  account: { padding: 14, flexDirection: "row", alignItems: "center", gap: 14 },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.feltTint,
    alignItems: "center",
    justifyContent: "center",
  },
  accountText: { flex: 1, gap: 2 },
  activity: { paddingHorizontal: 14 },
  activityRow: { minHeight: 48 },
});
