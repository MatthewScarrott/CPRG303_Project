// Square cover tile for a game: the game's colour with its white mark,
// or the title's initials on Felt green if the game is not in the design.
import { Image, StyleSheet, Text, View } from "react-native";
import { colors, gameTheme, radius } from "@/theme/theme";

type Props = {
  title: string;
  size?: number;
};

const GameArt = ({ title, size = 48 }: Props) => {
  const theme = gameTheme(title);
  const initials = title
    .split(" ")
    .filter((word) => word.length > 0)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join("");

  return (
    <View style={[styles.tile, { width: size, height: size, backgroundColor: theme.art }]}>
      {theme.image ? (
        <Image source={theme.image} style={{ width: size, height: size }} />
      ) : (
        <Text style={[styles.initials, { fontSize: size * 0.4 }]}>{initials}</Text>
      )}
    </View>
  );
};

export default GameArt;

const styles = StyleSheet.create({
  tile: {
    borderRadius: radius.button,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  initials: {
    fontWeight: "800",
    color: colors.onAccent,
  },
});
