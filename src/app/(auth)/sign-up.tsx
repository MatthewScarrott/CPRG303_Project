import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { Link, type Href } from "expo-router";
import { useAuth } from "@/context/AuthContext";

export default function SignUp() {
  const { signUp } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);

  async function onSubmit() {
    const result = await signUp(email.trim(), password);
    if (!result.ok) {
      setIsError(true);
      setMessage(result.message);
    } else if (result.needsConfirmation) {
      // signUp worked but returned no session, so the user must confirm by email first
      setIsError(false);
      setMessage("Check your email to confirm your account, then sign in.");
    }
    // If a session came back, the root layout switches to the app by itself.
  }

  return (
    <View style={styles.screen}>
      <Text style={styles.title}>Create account</Text>
      <TextInput style={styles.input} placeholder="Email" placeholderTextColor="#5B6762"
        autoCapitalize="none" keyboardType="email-address" value={email} onChangeText={setEmail} />
      <TextInput style={styles.input} placeholder="Password (min 6 characters)" placeholderTextColor="#5B6762"
        secureTextEntry value={password} onChangeText={setPassword} />
      <Pressable style={styles.button} onPress={onSubmit}>
        <Text style={styles.buttonText}>Sign up</Text>
      </Pressable>
      {message ? <Text style={isError ? styles.error : styles.info}>{message}</Text> : null}
      <Link style={styles.link} href={"/sign-in" as Href}>I already have an account</Link>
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
  info: { color: "#1E5B47" },
  link: { color: "#1E5B47", fontSize: 16, textAlign: "center", paddingVertical: 12 },
});