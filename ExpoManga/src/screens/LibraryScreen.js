import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  StatusBar,
  Platform,
  Alert,
  ActivityIndicator,
  Image,
} from "react-native";
import * as DocumentPicker from "expo-document-picker";
import { Colors, Typography, Spacing, Radius, Shadow } from "../theme";
import { getMangaList, uploadManga, deleteManga } from "../services/api";
import { useFocusEffect } from "@react-navigation/native";

export default function LibraryScreen({ navigation }) {
  const [library, setLibrary] = useState([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);

  const loadLibrary = async () => {
    setLoading(true);
    try {
      const data = await getMangaList();
      setLibrary(data);
    } catch (err) {
      Alert.alert("Error", err.message);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadLibrary();
    }, []),
  );

  const handleUpload = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ["application/pdf", "image/*"],
        copyToCacheDirectory: true,
      });
      if (result.canceled || !result.assets?.length) return;

      const file = result.assets[0];
      setUploading(true);
      const data = await uploadManga(file.uri, file.name, file.mimeType);
      setUploading(false);
      loadLibrary();
      navigation.navigate("Viewer", {
        manga_id: data.manga_id,
        totalPages: data.total_pages,
        title: data.title,
        last_page: 0,
      });
    } catch (err) {
      setUploading(false);
      Alert.alert("Upload Failed", err.message);
    }
  };

  const handleDelete = (manga) => {
    Alert.alert("Delete Manga", `Delete "${manga.title}"?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          await deleteManga(manga.id);
          loadLibrary();
        },
      },
    ]);
  };

  const handleOpen = (manga) => {
    navigation.navigate("Viewer", {
      manga_id: manga.id,
      totalPages: manga.total_pages,
      title: manga.title,
      last_page: manga.last_page,
    });
  };

  const renderItem = ({ item }) => {
    const progress =
      item.total_pages > 0
        ? Math.round((item.last_page / item.total_pages) * 100)
        : 0;
    
    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => handleOpen(item)}
        activeOpacity={0.8}
      >
        <View style={styles.cardCover}>
          {item.cover ? (
            <Image
              source={{ uri: `data:image/jpeg;base64,${item.cover}` }}
              style={styles.coverImage}
              resizeMode="cover"
            />
          ) : (
            <Text style={styles.cardIconText}>漫</Text>
          )}
        </View>
        <View style={styles.cardBody}>
          <Text style={styles.cardTitle} numberOfLines={2}>
            {item.title}
          </Text>
          <Text style={styles.cardMeta}>{item.total_pages} pages</Text>
          <View style={styles.progressRow}>
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${progress}%` }]} />
            </View>
            <Text style={styles.progressText}>
              {item.last_page + 1}/{item.total_pages}
            </Text>
          </View>
        </View>
        <TouchableOpacity
          onPress={() => handleDelete(item)}
          style={styles.deleteBtn}
        >
          <Text style={styles.deleteIcon}>✕</Text>
        </TouchableOpacity>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.bg} />

      <View style={styles.header}>
        <View style={styles.logoRow}>
          <Text style={styles.logoIcon}>漫</Text>
          <View>
            <Text style={styles.logoTitle}>MangaLens</Text>
            <Text style={styles.logoSub}>Your Library</Text>
          </View>
        </View>
        <TouchableOpacity
          style={styles.addBtn}
          onPress={handleUpload}
          disabled={uploading}
          activeOpacity={0.8}
        >
          {uploading ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <Text style={styles.addBtnText}>+ Add</Text>
          )}
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.accent} />
        </View>
      ) : library.length === 0 ? (
        <View style={styles.center}>
          <Text style={styles.emptyIcon}>📚</Text>
          <Text style={styles.emptyTitle}>Library is empty</Text>
          <Text style={styles.emptyHint}>
            Tap + Add to upload your first manga
          </Text>
        </View>
      ) : (
        <FlatList
          data={library}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.bg },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: Platform.OS === "android" ? StatusBar.currentHeight + 12 : 56,
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  logoRow: { flexDirection: "row", alignItems: "center", gap: Spacing.md },
  logoIcon: {
    fontSize: 32,
    color: Colors.accent,
    fontWeight: Typography.bold,
    marginRight: Spacing.sm,
  },
  logoTitle: {
    fontSize: Typography.xl,
    fontWeight: Typography.extrabold,
    color: Colors.textPrimary,
  },
  logoSub: { fontSize: Typography.sm, color: Colors.textSecondary },
  addBtn: {
    backgroundColor: Colors.accent,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    minWidth: 70,
    alignItems: "center",
  },
  addBtnText: {
    color: "#fff",
    fontWeight: Typography.semibold,
    fontSize: Typography.base,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.md,
  },
  emptyIcon: { fontSize: 56 },
  emptyTitle: {
    fontSize: Typography.lg,
    fontWeight: Typography.semibold,
    color: Colors.textPrimary,
  },
  emptyHint: { fontSize: Typography.sm, color: Colors.textMuted },
  list: { padding: Spacing.xl, gap: Spacing.md },
  card: {
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.md,
    gap: Spacing.md,
    ...Shadow.card,
  },
  cardCover: {
    width: 52,
    height: 72,
    borderRadius: Radius.md,
    backgroundColor: Colors.accentGlow,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  coverImage: {
    width: "100%",
    height: "100%",
  },
  cardIconText: { fontSize: 24 },
  cardBody: { flex: 1, gap: 4 },
  cardTitle: {
    fontSize: Typography.base,
    fontWeight: Typography.semibold,
    color: Colors.textPrimary,
  },
  cardMeta: { fontSize: Typography.sm, color: Colors.textMuted },
  progressRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    marginTop: 4,
  },
  progressTrack: {
    flex: 1,
    height: 3,
    backgroundColor: Colors.bgElevated,
    borderRadius: Radius.full,
  },
  progressFill: {
    height: "100%",
    backgroundColor: Colors.accent,
    borderRadius: Radius.full,
  },
  progressText: {
    fontSize: Typography.xs,
    color: Colors.textSecondary,
    minWidth: 35,
  },
  deleteBtn: { padding: Spacing.sm },
  deleteIcon: { fontSize: 14, color: Colors.textMuted },
});
