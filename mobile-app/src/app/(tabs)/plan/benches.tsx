import { useLocalSearchParams, useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { FlatList, Pressable, StyleSheet, View } from "react-native";
import { Screen } from "../../../components/Glass";
import { AppText as Text, AppTextInput } from "../../../components/Typography";
import { Icon, IconTile, SecondaryButton } from "../../../components/ui";
import { browseLandmark, directionFrom, findBenches } from "../../../features/planner/benchFinder";
import { prefsOf, usePlanner } from "../../../features/planner/PlannerContext";
import { useCatalog } from "../../../features/planner/queries";
import { contextualPlaceLabel, placeLabel } from "../../../features/planner/viewModel";
import { fmtMiles } from "../../../services/units";
import { formatSourceDate } from "../../../../shared/sourceDates";
import { colors, fonts, minTarget, space, type } from "../../../theme/tokens";

export default function BenchFinder() {
  const router = useRouter();
  const { near } = useLocalSearchParams<{ near?: string }>();
  const { state } = usePlanner();
  const { catalog, placesById, placeContext } = useCatalog();
  const [search, setSearch] = useState("");
  const [back, setBack] = useState(false);
  const [arms, setArms] = useState(false);
  const origin = state.originId ? placesById.get(state.originId) : undefined;
  const browsed = near ? placesById.get(near) : undefined;
  const anchor = (browsed?.role === "landmark" && browsed.routingPoint ? browsed : origin) ?? (catalog ? browseLandmark(catalog.places) : undefined);
  const matches = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return findBenches(catalog?.places ?? [], prefsOf(state), anchor, { backrest: back, armrests: arms })
      .filter(({ place }) => !query ||
        [placeLabel(place), placeContext.get(place.id)].join(" ").toLocaleLowerCase().includes(query));
  }, [catalog, state, anchor, back, arms, search, placeContext]);
  const requiredBack = state.requireBackrest;
  const requiredArms = state.requireArmrests;
  return (
    <Screen mood="sage">
      <FlatList
        style={styles.screen}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        keyExtractor={(match) => match.place.id}
        data={matches}
        ListHeaderComponent={<View style={styles.header}>
          <Pressable accessibilityRole="button"
            accessibilityLabel={anchor ? `Benches near ${placeLabel(anchor)}. Choose a landmark` : "Choose a landmark"}
            onPress={() => router.push({ pathname: "/plan/start", params: { picker: "bench", near: anchor?.id } })}
            style={({ pressed }) => [styles.anchor, pressed && styles.pressed]}>
            <Icon name="compass-outline" size={24} color={colors.accentDark} />
            <View style={styles.fill}>
              <Text style={styles.caption}>Find benches near</Text>
              <Text style={styles.anchorName}>{anchor ? placeLabel(anchor) : "Choose a landmark"}</Text>
            </View>
            <Icon name="chevron-forward" size={17} color={colors.accentDark} />
          </Pressable>
          <View style={styles.search}>
            <Icon name="search-outline" size={19} color={colors.secondary} />
            <AppTextInput value={search} onChangeText={setSearch} placeholder="Filter by place or landmark"
              autoCorrect={false} accessibilityLabel="Filter benches by place or landmark"
              placeholderTextColor={colors.secondary} style={styles.input} returnKeyType="search" />
          </View>
          <View style={styles.filters}>
            <Filter label={requiredBack ? "Backrest required" : "Backrests"} selected={requiredBack || back}
              onPress={() => requiredBack ? router.push("/plan/preferences") : setBack(!back)}
              settings={requiredBack} />
            <Filter label={requiredArms ? "Armrests required" : "Armrests"} selected={requiredArms || arms}
              onPress={() => requiredArms ? router.push("/plan/preferences") : setArms(!arms)} settings={requiredArms} />
          </View>
          <View style={styles.summary}>
            <Text accessibilityLiveRegion="polite" style={styles.count}>
              {matches.length} mapped {matches.length === 1 ? "bench" : "benches"}
            </Text>
            <Text style={styles.caption}>{anchor ? "Nearest first by straight-line distance." : "Choose a landmark to sort by distance."} Seat availability is unconfirmed.</Text>
          </View>
        </View>}
        renderItem={({ item }) => {
          const p = item.place;
          const where = placeContext.get(p.id);
          const title = contextualPlaceLabel(p, where);
          const distance = anchor && item.distanceMetres !== null
            ? `${fmtMiles(item.distanceMetres)} ${directionFrom(anchor.displayCoordinate, p.displayCoordinate)}, straight line`
            : "";
          const feature = p.backrest === "yes" ? "Mapped backrest" : p.backrest === "no" ? "No backrest" : "Backrest unknown";
          return <Pressable accessibilityRole="button"
            accessibilityLabel={`${title}. ${distance ? `${distance}. ` : ""}${feature}${p.armrest === "yes" ? ". Mapped armrests" : ""}. View seat details`}
            onPress={() => router.push({ pathname: "/places/[id]", params: { id: p.id, pick: "bench", anchorId: anchor?.id } })}
            style={({ pressed }) => [styles.bench, pressed && styles.pressed]}>
            <IconTile name={p.backrest === "yes" ? "bench-back" : "bench"} palette="seat" size={38} />
            <View style={styles.fill}>
              <Text style={styles.name}>{title}</Text>
              {p.name && where ? <Text style={styles.caption}>{where}</Text> : null}
              <Text style={styles.features}>{item.distanceMetres !== null ? `${distance} · ` : ""}{feature}{p.armrest === "yes" ? " · Armrests" : ""}</Text>
            </View>
            <Icon name="chevron-forward" size={16} color={colors.secondary} />
          </Pressable>;
        }}
        ListEmptyComponent={<View style={styles.empty}>
          <Icon name="search-outline" size={26} color={colors.accentDark} />
          <Text style={styles.name}>No benches match these settings.</Text>
          {(requiredArms || arms) && !search ? <Text style={styles.caption}>Armrests must be explicitly recorded in the map to match this filter.</Text> : null}
          {back || arms || search ? <SecondaryButton label="Clear search and filters" onPress={() => { setBack(false); setArms(false); setSearch(""); }} /> : null}
          {requiredBack || requiredArms ? <SecondaryButton label="Edit rest preferences" onPress={() => router.push("/plan/preferences")} /> : null}
        </View>}
        ListFooterComponent={<Text style={styles.foot}>© OpenStreetMap contributors{catalog ? ` · Downloaded ${formatSourceDate(catalog.fetchedAt.slice(0, 10))}` : ""}</Text>}
      />
    </Screen>
  );
}

function Filter({ label, selected, onPress, settings = false }: { label: string; selected: boolean; onPress: () => void; settings?: boolean }) {
  return <Pressable onPress={onPress} accessibilityRole={settings ? "button" : "checkbox"}
    accessibilityLabel={settings ? `Edit rest preferences. ${label}` : label} aria-checked={settings ? undefined : selected}
    style={({ pressed }) => [styles.filter, selected && styles.filterOn, pressed && { opacity: 0.8 }]}>
    <Icon name={settings ? "settings-outline" : selected ? "checkmark" : "add"} size={17} color={selected ? colors.onAccent : colors.accentDark} />
    <Text style={[styles.filterLabel, selected && { color: colors.onAccent }]}>{label}</Text>
  </Pressable>;
}

const styles = StyleSheet.create({
  screen: { width: "100%", maxWidth: 720, alignSelf: "center", flex: 1 },
  content: { padding: space.lg, paddingBottom: space.xxl },
  header: { gap: space.md },
  anchor: { flexDirection: "row", alignItems: "center", gap: space.md, borderRadius: 15, padding: space.md, backgroundColor: colors.accentSoft },
  fill: { flex: 1, minWidth: 0 },
  anchorName: { fontSize: type.title, color: colors.accentDark },
  caption: { fontSize: type.caption, color: colors.secondary },
  search: { flexDirection: "row", alignItems: "center", gap: space.sm, borderRadius: 13, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, paddingHorizontal: space.md },
  input: { flex: 1, minWidth: 0, minHeight: minTarget, fontSize: type.support },
  filters: { flexDirection: "row", flexWrap: "wrap", gap: space.sm },
  filter: { maxWidth: "100%", minHeight: minTarget, paddingHorizontal: space.md, gap: 6, flexDirection: "row", alignItems: "center", borderRadius: 24, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  filterOn: { borderColor: colors.accentDark, backgroundColor: colors.accentDark },
  filterLabel: { flexShrink: 1, fontSize: type.support, fontFamily: fonts.strong, color: colors.accentDark },
  summary: { paddingVertical: space.sm, gap: 2 },
  count: { fontSize: type.cardTitle },
  bench: { flexDirection: "row", gap: space.md, alignItems: "center", borderBottomWidth: 1, borderColor: colors.hairline, paddingVertical: space.md, minHeight: 72 },
  name: { fontSize: type.body, fontFamily: fonts.strong, color: colors.text },
  features: { fontSize: type.support, color: colors.secondary },
  pressed: { backgroundColor: colors.accentSoft },
  empty: { paddingVertical: space.xl, alignItems: "flex-start", gap: space.sm },
  foot: { marginTop: space.lg, fontSize: type.caption, color: colors.secondary },
});
