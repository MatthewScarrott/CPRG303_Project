// The five tabs, styled as the floating capsule from the Figma "Tab bar" component.
// On iOS 26+ the capsule is real Liquid Glass; elsewhere a near-white capsule with a soft shadow.
import { Platform, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { GlassView, isLiquidGlassAvailable } from "expo-glass-effect";
import { colors } from "@/theme/theme";

const useGlass = Platform.OS === "ios" && isLiquidGlassAvailable();

const TabLayout = () => {
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.felt,
        tabBarInactiveTintColor: colors.slate,
        // On real glass the white lens stands out. On the near-white fallback a white lens
        // disappears, so the fallback marks the selected tab with the Felt tint instead.
        tabBarActiveBackgroundColor: useGlass ? colors.glassLens : colors.feltTint,
        tabBarStyle: [styles.bar, { bottom: Math.max(insets.bottom, 20) }],
        tabBarItemStyle: styles.item,
        tabBarLabelStyle: styles.label,
        // The bar is a fixed 64 tall, so its labels stay at 11pt like the system tab bars do
        tabBarAllowFontScaling: false,
        // Android lifts the screen above the keyboard; without this the bar rides up with it over the form
        tabBarHideOnKeyboard: true,
        tabBarBackground: () =>
          useGlass ? (
            <GlassView glassEffectStyle="regular" style={[styles.capsule, styles.clip]} />
          ) : (
            <View style={[styles.capsule, styles.fallback]} />
          ),
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Library",
          tabBarIcon: ({ size, focused }) => (
            <Ionicons name={focused ? "grid" : "grid-outline"} size={size} color={focused ? colors.felt : colors.slate} />
          ),
        }}
      />
      <Tabs.Screen
        name="shelf"
        options={{
          title: "Shelf",
          tabBarIcon: ({ size, focused }) => (
            <Ionicons name={focused ? "bookmark" : "bookmark-outline"} size={size} color={focused ? colors.felt : colors.slate} />
          ),
        }}
      />
      <Tabs.Screen
        name="scoreMenu"
        options={{
          title: "Scores",
          tabBarIcon: ({ size, focused }) => (
            <Ionicons name={focused ? "trophy" : "trophy-outline"} size={size} color={focused ? colors.felt : colors.slate} />
          ),
        }}
      />
      <Tabs.Screen
        name="stats"
        options={{
          title: "Statistics",
          tabBarIcon: ({ size, focused }) => (
            <Ionicons name={focused ? "bar-chart" : "bar-chart-outline"} size={size} color={focused ? colors.felt : colors.slate} />
          ),
        }}
      />
      <Tabs.Screen
        name="feedback"
        options={{
          title: "Feedback",
          tabBarIcon: ({ size, focused }) => (
            <Ionicons name={focused ? "chatbubble" : "chatbubble-outline"} size={size} color={focused ? colors.felt : colors.slate} />
          ),
        }}
      />
    </Tabs>
  );
};

export default TabLayout;

const styles = StyleSheet.create({
  // 64 tall, 16 in from each side, corner 32. Transparent, so the capsule
  // drawn by tabBarBackground shows through. The tab bar's own style pins it with
  // start: 0 / end: 0 (which win over left / right), so the 16pt inset is a margin.
  bar: {
    position: "absolute",
    marginHorizontal: 16,
    height: 64,
    paddingTop: 0,
    paddingBottom: 0,
    paddingHorizontal: 0,
    borderRadius: 32,
    borderTopWidth: 0,
    backgroundColor: "transparent",
    elevation: 0,
    shadowOpacity: 0,
  },
  // The selected tab is a 52-tall white "lens": 6 in from the capsule's edge, corner 26
  item: {
    flex: 1,
    margin: 6,
    borderRadius: 26,
    overflow: "hidden",
  },
  label: {
    fontSize: 11,
    fontWeight: "600",
  },
  capsule: {
    flex: 1,
    borderRadius: 32,
  },
  // Glass needs clipping to the corners; the fallback doesn't, and clipping it would cut off its shadow on iOS
  clip: { overflow: "hidden" },
  fallback: {
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.line,
    shadowColor: colors.ink,
    shadowOpacity: 0.12,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
});
