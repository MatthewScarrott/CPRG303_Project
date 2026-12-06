// BoardBase mark and title at the top of Sign In and Sign Up
import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors, type } from "@/theme/theme";

type AuthHeaderProps = { title: string; subtitle: string };

const AuthHeader = ({ title, subtitle }: AuthHeaderProps) => (
  <View style={styles.wrap}>
    <View style={styles.brandRow} accessible accessibilityRole="header" accessibilityLabel="BoardBase">
      <View style={styles.logo}>
        <Ionicons name="dice-outline" size={26} color={colors.onAccent} />
      </View>
      <Text style={[type.heading, { color: colors.felt }]}>BoardBase</Text>
    </View>
    <Text style={type.title} accessibilityRole="header">{title}</Text>
    <Text style={[type.body, { color: colors.slate }]}>{subtitle}</Text>
  </View>
);

export default AuthHeader;

const styles = StyleSheet.create({
  wrap: { gap: 6, paddingTop: 32, paddingBottom: 8 },
  brandRow: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 18 },
  logo: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.felt,
    alignItems: "center",
    justifyContent: "center",
  },
});
