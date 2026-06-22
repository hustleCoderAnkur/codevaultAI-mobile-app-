import React, { useState, useCallback } from 'react';
import {
    View, Text, FlatList, TextInput,
    Pressable, StyleSheet, StatusBar,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme';
import { useSnippetStore } from '../../store/useSnippetStore';
import { SnippetCard } from '../../components/SnippetCard';
import { SafeAreaView } from "react-native-safe-area-context";

export default function FavoritesScreen() {
    const router = useRouter();
    const { theme } = useTheme();
    const { snippets, starSnippet } = useSnippetStore();
    const [searchQuery, setSearchQuery] = useState('');

    useFocusEffect(
        useCallback(() => {
            useSnippetStore.getState().loadSnippets();
        }, [])
    );

    const favorites = snippets.filter((s) => s.favorite);

    const filtered = favorites.filter((s) => {
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return (
            s.title.toLowerCase().includes(q) ||
            s.language.toLowerCase().includes(q) ||
            s.tags.toLowerCase().includes(q)
        );
    });

    const renderEmpty = () => (
        <View style={s.emptyContainer}>
            <View style={[s.emptyIconWrap, { backgroundColor: theme.bgInput }]}>
                <Ionicons name="star-outline" size={36} color={theme.textTertiary} />
            </View>
            <Text style={[s.emptyTitle, { color: theme.textSecondary }]}>No favorites yet</Text>
            <Text style={[s.emptySubtitle, { color: theme.textTertiary }]}>
                Star snippets on the Home screen to save them here
            </Text>
        </View>
    );

    return (
        <SafeAreaView style={[s.safe, { backgroundColor: theme.bg }]}>
            <StatusBar barStyle={theme.statusBarStyle} backgroundColor={theme.bg} />

            <View style={[s.header, { backgroundColor: theme.bg, borderBottomColor: theme.border }]}>
                <Text style={[s.headerTitle, { color: theme.text }]}>Favorites</Text>
                {favorites.length > 0 && (
                    <View style={[s.countBadge, { backgroundColor: theme.greenBg }]}>
                        <Text style={[s.countText, { color: theme.green }]}>{favorites.length}</Text>
                    </View>
                )}
            </View>

            {favorites.length > 0 && (
                <View style={[s.searchRow, { backgroundColor: theme.bgInput }]}>
                    <Ionicons name="search-outline" size={18} color={theme.textTertiary} />
                    <TextInput
                        style={[s.searchInput, { color: theme.text }]}
                        placeholder="Search favorites..."
                        placeholderTextColor={theme.textPlaceholder}
                        value={searchQuery}
                        onChangeText={setSearchQuery}
                        returnKeyType="search"
                    />
                    {searchQuery.length > 0 && (
                        <Pressable onPress={() => setSearchQuery('')}>
                            <Ionicons name="close-circle" size={18} color={theme.textTertiary} />
                        </Pressable>
                    )}
                </View>
            )}

            <FlatList
                data={filtered}
                keyExtractor={(item) => item.id.toString()}
                renderItem={({ item }) => (
                    <SnippetCard
                        snippet={item}
                        onPress={() => router.push(`/snippet/${item.id}`)}
                        onToggleFavorite={() => starSnippet(item.id)}
                    />
                )}
                ListEmptyComponent={renderEmpty}
                contentContainerStyle={filtered.length === 0 ? s.emptyList : s.listContent}
                showsVerticalScrollIndicator={false}
            />
        </SafeAreaView>
    );
}

const s = StyleSheet.create({
    safe: { flex: 1 },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        paddingHorizontal: 16,
        paddingTop: 12,
        paddingBottom: 12,
        borderBottomWidth: 0.5,
    },
    headerTitle: { fontSize: 24, fontWeight: '700', letterSpacing: -0.3 },
    countBadge: { borderRadius: 12, paddingHorizontal: 9, paddingVertical: 3 },
    countText: { fontSize: 12, fontWeight: '700' },
    searchRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        borderRadius: 14,
        paddingHorizontal: 14,
        paddingVertical: 11,
        marginHorizontal: 16,
        marginVertical: 10,
    },
    searchInput: { flex: 1, fontSize: 14 },
    listContent: { padding: 14, gap: 10 },
    emptyList: { flex: 1 },
    emptyContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 32 },
    emptyIconWrap: { width: 72, height: 72, borderRadius: 20, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
    emptyTitle: { fontSize: 17, fontWeight: '600' },
    emptySubtitle: { fontSize: 14, textAlign: 'center', lineHeight: 20 },
});