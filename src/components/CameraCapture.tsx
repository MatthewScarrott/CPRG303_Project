// Full-screen camera shown inside BoardBase itself (expo-camera), used by Record Session.
// We used to hand off to Android's camera app (expo-image-picker), but Android would often
// close BoardBase in the background while that app was open, so the photo and the form
// were lost. Keeping the camera inside our own screen means nothing is left in the background.
import { useRef, useState } from "react";
import { ActivityIndicator, Image, Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { CameraView } from "expo-camera";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { Button } from "@/components/ui";
import { colors, size, type } from "@/theme/theme";

type CameraCaptureProps = {
  visible: boolean;
  accent: string;
  onCaptured: (uri: string) => void; // the user chose "Use Photo"
  onCancel: () => void; // closed without a photo
  onFailed: () => void; // the camera couldn't start or the capture failed
};

const CameraCapture = ({ visible, accent, onCaptured, onCancel, onFailed }: CameraCaptureProps) => {
  const insets = useSafeAreaInsets();
  const camera = useRef<CameraView>(null);
  const [ready, setReady] = useState(false);
  const [taking, setTaking] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);

  const reset = () => {
    setReady(false);
    setTaking(false);
    setPreview(null);
  };

  const close = (then: () => void) => {
    reset();
    then();
  };

  const shoot = async () => {
    if (!camera.current || !ready || taking) return;
    setTaking(true);
    try {
      // A lower quality keeps the file small; it only needs to show the board clearly
      const picture = await camera.current.takePictureAsync({ quality: 0.5 });
      if (picture?.uri) setPreview(picture.uri);
      else close(onFailed);
    } catch {
      close(onFailed);
    } finally {
      setTaking(false);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      statusBarTranslucent
      onRequestClose={() => (preview ? setPreview(null) : close(onCancel))} // Android back button
    >
      <View style={styles.screen}>
        {preview ? (
          <Image
            source={{ uri: preview }}
            style={styles.fill}
            resizeMode="contain"
            accessibilityLabel="The photo you just took"
          />
        ) : (
          <CameraView
            ref={camera}
            style={styles.fill}
            facing="back"
            onCameraReady={() => setReady(true)}
            onMountError={() => close(onFailed)}
          />
        )}

        {/* Top bar: close */}
        <View style={[styles.topBar, { paddingTop: insets.top + 8 }]}>
          <Pressable
            onPress={() => close(onCancel)}
            style={styles.iconButton}
            accessibilityRole="button"
            accessibilityLabel="Close camera without a photo"
            hitSlop={8}
          >
            <Ionicons name="close" size={28} color={colors.onAccent} />
          </Pressable>
          <Text style={[type.bodyStrong, styles.topTitle]}>Board photo</Text>
          <View style={styles.iconButton} />
        </View>

        {/* Bottom bar: shutter, or Retake / Use Photo */}
        <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 20 }]}>
          {preview ? (
            <View style={styles.choiceRow}>
              <View style={styles.grow}>
                <Button title="Retake" variant="secondary" accent={accent} onPress={() => setPreview(null)} />
              </View>
              <View style={styles.grow}>
                <Button
                  title="Use Photo"
                  accent={accent}
                  onPress={() => {
                    const uri = preview;
                    close(() => onCaptured(uri));
                  }}
                />
              </View>
            </View>
          ) : (
            <Pressable
              onPress={shoot}
              disabled={!ready || taking}
              style={[styles.shutter, (!ready || taking) && styles.shutterBusy]}
              accessibilityRole="button"
              accessibilityLabel="Take photo"
              accessibilityState={{ disabled: !ready || taking, busy: taking }}
            >
              {!ready || taking ? <ActivityIndicator color={colors.ink} /> : <View style={styles.shutterInner} />}
            </Pressable>
          )}
        </View>
      </View>
    </Modal>
  );
};

export default CameraCapture;

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#000" },
  fill: { flex: 1 },
  grow: { flex: 1 },
  topBar: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
  },
  topTitle: { color: colors.onAccent },
  iconButton: {
    width: size.tap,
    height: size.tap,
    borderRadius: size.tap / 2,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.35)",
  },
  bottomBar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: "center",
    paddingTop: 20,
    paddingHorizontal: 20,
    backgroundColor: "rgba(0,0,0,0.35)",
  },
  choiceRow: { flexDirection: "row", gap: 12, alignSelf: "stretch" },
  shutter: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 4,
    borderColor: colors.onAccent,
    alignItems: "center",
    justifyContent: "center",
  },
  shutterBusy: { opacity: 0.6 },
  shutterInner: { width: 58, height: 58, borderRadius: 29, backgroundColor: colors.onAccent },
});
