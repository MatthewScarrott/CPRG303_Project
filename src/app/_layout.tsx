import { Stack } from "expo-router";
import { ActivityIndicator, View } from "react-native";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { BoardBaseProvider } from "@/context/BoardBaseContext"; // added in the hand-over section

function RootNavigator() {
  const { session, isLoading } = useAuth();

  // Loading state, so the sign-in screen never flashes on launch
  if (isLoading) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#F4F1EA" }}>
        <ActivityIndicator size="large" color="#1E5B47" />
      </View>
    );
  }

  const signedIn = !!session;
  return (
    <Stack>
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