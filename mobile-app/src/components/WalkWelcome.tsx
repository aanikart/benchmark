import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { Image, StyleSheet, View, useWindowDimensions } from "react-native";
import { colors, fonts, space, type } from "../theme/tokens";
import { TaskSheet } from "./TaskSheet";
import { AppText } from "./Typography";
import { Icon, PrimaryButton, SecondaryButton, TextButton, type IonName } from "./ui";

const seenKey = "benchmark.walking-introduction.v1";
let dismissedThisSession = false;

export function WalkWelcome() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [returning, setReturning] = useState(false);
  const { height, fontScale } = useWindowDimensions();
  useFocusEffect(useCallback(() => {
    let focused = true;
    if (!dismissedThisSession) {
      void AsyncStorage.getItem(seenKey).then(seen => {
        if (!focused || dismissedThisSession) return;
        if (seen === "seen") dismissedThisSession = true;
        else setOpen(true);
      }).catch(() => { if (focused && !dismissedThisSession) setOpen(true); });
    }
    return () => { focused = false; setOpen(false); };
  }, []));

  function finish(path?: "/plan/preferences" | "/plan/benches" | "/plan/help") {
    dismissedThisSession = true;
    setOpen(false);
    void AsyncStorage.setItem(seenKey, "seen").catch(() => {});
    if (path) router.push(path);
  }
  const actions = <>
    <PrimaryButton label="Set my rest preferences" icon="options-outline" onPress={() => finish("/plan/preferences")} />
    <SecondaryButton label="Browse nearby benches" icon="location-outline" onPress={() => finish("/plan/benches")} />
  </>;
  // Keep actions reachable when a large font or landscape keyboard leaves little room to scroll.
  const pinActions = height / fontScale >= 450;
  return <>
    <TextButton label="How it works" icon="help-circle-outline" onPress={() => { setReturning(true); setOpen(true); }} />
    {open && <TaskSheet title="Welcome to Benchmark" closeLabel={returning ? "Close" : "Skip for now"}
      onClose={() => finish()} footer={pinActions ? actions : undefined}>
      {!pinActions && actions}
      <View style={styles.art}>
        <Image source={require("../../assets/images/onboarding-route.png")} resizeMode="contain" accessible={false}
          importantForAccessibility="no" style={styles.image} />
      </View>
      <AppText accessibilityRole="header" style={styles.heading}>Plan around the rests you need.</AppText>
      <WalkTip icon="options-outline" title="Set your walking preferences"
        detail="Choose a distance in miles between rests and the seat features you need." />
      <WalkTip icon="map-outline" title="Compare paths on the map"
        detail="See the longest stretch without a planned rest and the extra distance to a bench." />
      <WalkTip icon="footsteps-outline" title="Follow at your pace"
        detail="Advance one step at a time. Mapped benches may be occupied or hard to reach." />
      {returning && <TextButton label="Walk through an example" icon="play-circle-outline" onPress={() => finish("/plan/help")} />}
    </TaskSheet>}
  </>;
}
function WalkTip({ icon, title, detail }: { icon: IonName; title: string; detail: string }) {
  return <View style={styles.row}>
    <View style={styles.icon}><Icon name={icon} size={22} color={colors.accentDark} /></View>
    <View style={styles.copy}><AppText style={styles.tip}>{title}</AppText><AppText style={styles.detail}>{detail}</AppText></View>
  </View>;
}
const styles = StyleSheet.create({
  art: { width: "100%", aspectRatio: 160 / 49, borderRadius: 14, overflow: "hidden" },
  image: { width: "100%", height: "100%" },
  heading: { fontSize: type.title, color: colors.text },
  icon: { width: 36, height: 36, borderRadius: 11, alignItems: "center", justifyContent: "center", backgroundColor: colors.accentSoft },
  row: { flexDirection: "row", alignItems: "flex-start", gap: space.md },
  copy: { flex: 1, minWidth: 0 },
  tip: { fontFamily: fonts.strong, fontSize: type.body, color: colors.text },
  detail: { fontSize: type.support, color: colors.secondary },
});
