import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { Link, type Href } from "expo-router";
import { useAuth } from "@/context/AuthContext";

export default function SignIn() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");

  async function onSubmit() {
    const result = await signIn(email.trim(), password);
    if (!result.ok) setMessage(result.message);
  }

  return (
    <View style={styles.screen}>
      <Text style={styles.title}>Sign in</Text>
      <TextInput style={styles.input} placeholder="Email" placeholderTextColor="#5B6762"
        autoCapitalize="none" keyboardType="email-address" value={email} onChangeText={setEmail} />
      <TextInput style={styles.input} placeholder="Password" placeholderTextColor="#5B6762"
        secureTextEntry value={password} onChangeText={setPassword} />
      <Pressable style={styles.button} onPress={onSubmit}>
        <Text style={styles.buttonText}>Sign in</Text>
      </Pressable>
      {message ? <Text style={styles.error}>{message}</Text> : null}
      <Link style={styles.link} href={"/sign-up" as Href}>Create an account</Link>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, justifyContent: "center", padding: 20, gap: 14, backgroundColor: "#F4F1EA" },
  title: { fontSize: 28, fontWeight: "bold", color: "#1B2420" },
  input: {
    height: 48, borderWidth: 1, borderColor: "#E1DBCD", borderRadius: 10,
    paddingHorizontal: 14, fontSize: 16, backgroundColor: "#FFFFFF", color: "#1B2420",
  },
  button: { height: 52, borderRadius: 12, backgroundColor: "#1E5B47", alignItems: "center", justifyContent: "center" },
  buttonText: { color: "#FFFFFF", fontSize: 16, fontWeight: "600" },
  error: { color: "#B3261E" },
  link: { color: "#1E5B47", fontSize: 16, textAlign: "center", paddingVertical: 12 },
});