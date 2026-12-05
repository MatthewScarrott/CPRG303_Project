import { Stack } from "expo-router";
import { ActivityIndicator, View } from "react-native";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { BoardBaseProvider } from "@/context/BoardBaseContext"; // added in the hand-over section
import { colors } from "@/theme/theme";

function RootNavigator() {
  const { session, isLoading } = useAuth();

  // Loading state, so the sign-in screen never flashes on launch
  if (isLoading) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.table }}>
        <ActivityIndicator size="large" color={colors.felt} />
      </View>
    );
  }

  const signedIn = !!session;
  return (
    // Kevin: headers off, every screen draws its own title and back link from the Figma design
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={signedIn}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="gameDetail/[id]" />
        <Stack.Screen name="recordSession/[id]" />
        <Stack.Screen name="scoreDetail/[id]" />
        <Stack.Screen name="feedbackDetail/[id]" />
        <Stack.Screen name="profile" />
      </Stack.Protected>
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <BoardBaseProvider>
        <RootNavigator />
      </BoardBaseProvider>
    </AuthProvider>
  );
}
