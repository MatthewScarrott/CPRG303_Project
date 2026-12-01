import { useState } from "react";
import { Button, ScrollView, Text, View } from "react-native";
import { useAuth } from "@/context/AuthContext";
import { useBoardBase } from "@/context/BoardBaseContext";
import { supabase } from "@/lib/supabase";

export default function TempTest() {
  const { session, signOut } = useAuth();
  const { games, shelfGameIds, isInitializing, loadError, toggleShelfGame } = useBoardBase();
  const [log, setLog] = useState("");

  const catan = games.find((g) => g.id === "catan");

  // Unfiltered query on purpose: RLS must return only YOUR rows.
  async function rlsCheck() {
    const { data, error } = await supabase.from("shelf_games").select("*");
    setLog(error ? `ERROR: ${error.message}` : `shelf_games rows visible to me: ${data.length}`);
  }

  // Should fail with a row-level security error (paste another user's uuid first).
  async function spoofCheck() {
    const { error } = await supabase
      .from("shelf_games")
      .insert({ game_id: "azul", user_id: "00000000-0000-0000-0000-000000000000" });
    setLog(error ? `Blocked (good): ${error.message}` : "INSERT SUCCEEDED (bad: RLS is wrong)");
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 60, gap: 10 }}>
      <Text style={{ fontSize: 22, fontWeight: "bold" }}>TEMP TEST SCREEN</Text>
      <Text>Signed in as: {session?.user.email}</Text>
      <Text>User id: {session?.user.id}</Text>
      <Text>Loading: {String(isInitializing)}  Error: {loadError ?? "none"}</Text>
      <Text>Games loaded: {games.length}</Text>
      <Text>
        Catan play time: {catan ? `${catan.minPlayMinutes} to ${catan.maxPlayMinutes} minutes` : "n/a"}
      </Text>
      <Text>On my shelf: {shelfGameIds.join(", ") || "nothing"}</Text>

      <View style={{ gap: 8 }}>
        <Button title="Toggle Catan on shelf" onPress={() => toggleShelfGame("catan").catch((e) => setLog(String(e)))} />
        <Button title="RLS check (unfiltered select)" onPress={rlsCheck} />
        <Button title="Spoof user_id insert" onPress={spoofCheck} />
        <Button title="Sign out" onPress={signOut} />
      </View>
      <Text>{log}</Text>
    </ScrollView>
  );
}