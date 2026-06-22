import {
    View,
    Text,
    ScrollView,
    TextInput,
    Pressable,
    StyleSheet,
    StatusBar,
    RefreshControl,
    Platform,
    LayoutAnimation,
    UIManager,
} from 'react-native';
import { useEffect, useState, useCallback } from 'react';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, getCardColor } from '../../theme';
import {
    useSnippetStore,
    useRecentSnippets,
    useSnippets,
    useFilter,
    useIsLoading,
} from '../../store/useSnippetStore';
import { Snippet, LANGUAGE_COLORS, parseTags } from '../../types';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
    UIManager.setLayoutAnimationEnabledExperimental(true);
}

const LANGUAGE_CHIPS = [
    'All', 'JavaScript', 'TypeScript', 'Python', 'Go', 'Rust',
    'Java', 'C++', 'C', 'Swift', 'Kotlin', 'Ruby', 'PHP',
    'CSS', 'HTML', 'SQL', 'Bash', 'Dart',
];

function SnippetMiniCard({
    snippet, onPress, onStar,
}: {
    snippet: Snippet; onPress: () => void; onStar: () => void;
}) {
    const { theme } = useTheme();
    const tags = parseTags(snippet.tags);
    const langInfo = LANGUAGE_COLORS[snippet.language] ?? LANGUAGE_COLORS['Other'];
    const cardBg = getCardColor(snippet.id, theme.dark);
    const codePreview = snippet.code.split('\n').slice(0, 4).join('\n');

    return (
        <Pressable style={[s.card, { backgroundColor: cardBg }]} onPress={onPress}>
            <Text style={[s.cardTitle, { color: theme.text }]} numberOfLines={2}>
                {snippet.title}
            </Text>
            <View style={[s.codeBox, { backgroundColor: theme.dark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)' }]}>
                <Text style={[s.codeText, { color: theme.textSecondary }]} numberOfLines={4}>
                    {codePreview}
                </Text>
            </View>
            {tags.length > 0 && (
                <View style={s.tagRow}>
                    {tags.slice(0, 2).map((tag) => (
                        <View key={tag} style={[s.tag, { backgroundColor: theme.dark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)' }]}>
                            <Text style={[s.tagText, { color: theme.textTertiary }]}>#{tag}</Text>
                        </View>
                    ))}
                    {tags.length > 2 && (
                        <Text style={[s.tagMore, { color: theme.textTertiary }]}>+{tags.length - 2}</Text>
                    )}
                </View>
            )}
            <View style={s.cardFooter}>
                <View style={[s.langBadge, { backgroundColor: langInfo.bg }]}>
                    <Text style={[s.langBadgeText, { color: langInfo.text }]}>{langInfo.short}</Text>
                </View>
                <Pressable onPress={onStar} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                    <Ionicons
                        name={snippet.favorite ? 'star' : 'star-outline'}
                        size={16}
                        color={snippet.favorite ? '#FBBC04' : theme.textTertiary}
                    />
                </Pressable>
            </View>
        </Pressable>
    );
}

function RecentSnippetRow({
    snippet, onPress, onStar,
}: {
    snippet: Snippet; onPress: () => void; onStar: () => void;
}) {
    const { theme } = useTheme();
    const langInfo = LANGUAGE_COLORS[snippet.language] ?? LANGUAGE_COLORS['Other'];
    const diff = Date.now() - new Date(snippet.updatedAt).getTime();
    const h = Math.floor(diff / 3_600_000);
    const d = Math.floor(diff / 86_400_000);
    const timeLabel = d > 0 ? `${d}d ago` : h > 0 ? `${h}h ago` : 'just now';

    return (
        <Pressable
            style={[s.recentRow, { backgroundColor: theme.surface, borderColor: theme.border }]}
            onPress={onPress}
        >
            <View style={[s.recentLangDot, { backgroundColor: langInfo.bg }]}>
                <Text style={[s.recentLangShort, { color: langInfo.text }]}>{langInfo.short}</Text>
            </View>
            <View style={s.recentInfo}>
                <Text style={[s.recentTitle, { color: theme.text }]} numberOfLines={1}>
                    {snippet.title}
                </Text>
                <Text style={[s.recentMeta, { color: theme.textTertiary }]}>
                    {snippet.language}  {timeLabel}
                </Text>
            </View>
            <Pressable onPress={onStar} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <Ionicons
                    name={snippet.favorite ? 'star' : 'star-outline'}
                    size={18}
                    color={snippet.favorite ? '#FBBC04' : theme.border}
                />
            </Pressable>
            <Ionicons name="chevron-forward" size={15} color={theme.borderLight} />
        </Pressable>
    );
}

function EmptyState({ hasFilter }: { hasFilter: boolean }) {
    const { theme } = useTheme();
    return (
        <View style={s.emptyContainer}>
            <View style={[s.emptyIconWrap, { backgroundColor: theme.bgInput }]}>
                <Ionicons name="code-slash-outline" size={36} color={theme.textTertiary} />
            </View>
            <Text style={[s.emptyTitle, { color: theme.textSecondary }]}>
                {hasFilter ? 'No results found' : 'No snippets yet'}
            </Text>
            <Text style={[s.emptySubtitle, { color: theme.textTertiary }]}>
                {hasFilter
                    ? 'Try a different search or clear the filter'
                    : 'Tap + to create your first snippet'}
            </Text>
        </View>
    );
}

export default function HomeScreen() {
    const { theme } = useTheme();
    const {
        loadSnippets, loadRecentSnippets, loadStats,
        setSearch, setLanguageFilter, starSnippet, resetFilters,
    } = useSnippetStore();

    const snippets = useSnippets();
    const recentSnippets = useRecentSnippets();
    const filter = useFilter();
    const isLoading = useIsLoading();

    const [refreshing, setRefreshing] = useState(false);
    const [selectedChip, setSelectedChip] = useState('All');
    const [searchText, setSearchText] = useState('');
    const [showChips, setShowChips] = useState(false);

    useEffect(() => {
        loadRecentSnippets();
        loadSnippets();
        loadStats();
    }, []);

    const onRefresh = useCallback(() => {
        setRefreshing(true);
        loadRecentSnippets();
        loadSnippets();
        setRefreshing(false);
    }, []);

    const handleSearch = (text: string) => {
        setSearchText(text);
        setSearch(text);
    };

    const handleChip = (chip: string) => {
        setSelectedChip(chip);
        setLanguageFilter(chip === 'All' ? null : chip);
    };

    const handleClearSearch = () => {
        setSearchText('');
        setSelectedChip('All');
        resetFilters();
    };

    const toggleChips = () => {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setShowChips((prev) => !prev);
    };

    const isFiltered =
        filter.search !== '' ||
        filter.language !== null ||
        filter.tag !== null ||
        filter.onlyFavorites;

    const activeFilterCount = [
        filter.search !== '',
        filter.language !== null,
        filter.tag !== null,
        filter.onlyFavorites,
    ].filter(Boolean).length;

    return (
        <View style={[s.container, { backgroundColor: theme.bg }]}>
            <StatusBar barStyle={theme.statusBarStyle} backgroundColor={theme.bg} />

            <ScrollView
                showsVerticalScrollIndicator={false}
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.accent} />
                }
            >
                {/* Header */}
                <View style={[s.header, { backgroundColor: theme.bg }]}>
                    <View>
                        <Text style={[s.appName, { color: theme.text }]}>CodeVault AI</Text>
                        <Text style={[s.appSub, { color: theme.textTertiary }]}>Your snippet vault</Text>
                    </View>
                    <View style={s.headerIcons}>
                        <Pressable style={[s.iconBtn, { backgroundColor: theme.bgInput }]}>
                            <Ionicons name="code-slash-outline" size={21} color={theme.accent} />
                        </Pressable>
                    </View>
                </View>

                {/* Search + Filter */}
                <View style={s.searchContainer}>
                    <View style={[s.searchBar, { backgroundColor: theme.bgInput, borderColor: theme.border }]}>
                        <Ionicons name="search-outline" size={18} color={theme.textTertiary} />
                        <TextInput
                            style={[s.searchInput, { color: theme.text }]}
                            placeholder="Search snippets..."
                            placeholderTextColor={theme.textPlaceholder}
                            value={searchText}
                            onChangeText={handleSearch}
                            returnKeyType="search"
                        />
                        {searchText.length > 0 && (
                            <Pressable onPress={handleClearSearch}>
                                <Ionicons name="close-circle" size={18} color={theme.textTertiary} />
                            </Pressable>
                        )}
                    </View>

                    <Pressable
                        style={[
                            s.filterBtn,
                            {
                                backgroundColor: showChips ? theme.accent : theme.accentBg,
                                borderWidth: 1,
                                borderColor: showChips ? theme.accent : theme.border,
                            },
                        ]}
                        onPress={toggleChips}
                    >
                        <Ionicons
                            name="options-outline"
                            size={19}
                            color={showChips ? '#fff' : theme.accent}
                        />
                        {activeFilterCount > 0 && (
                            <View style={[s.filterDot, { backgroundColor: showChips ? '#fff' : theme.accent }]} />
                        )}
                    </Pressable>
                </View>

                {/* Chips — toggled by filter button */}
                {showChips && (
                    <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={s.chipScroll}
                    >
                        {LANGUAGE_CHIPS.map((chip) => {
                            const active = selectedChip === chip;
                            return (
                                <Pressable
                                    key={chip}
                                    style={[
                                        s.chip,
                                        active
                                            ? { backgroundColor: theme.greenBg, borderColor: theme.green }
                                            : { backgroundColor: theme.bgChip, borderColor: theme.border },
                                    ]}
                                    onPress={() => handleChip(chip)}
                                >
                                    <Text style={[s.chipText, { color: active ? theme.green : theme.textTertiary }]}>
                                        {chip}
                                    </Text>
                                </Pressable>
                            );
                        })}
                    </ScrollView>
                )}

                {isFiltered ? (
                    <View>
                        <View style={s.sectionHeader}>
                            <Text style={[s.sectionLabel, { color: theme.textTertiary }]}>
                                {snippets.length} result{snippets.length !== 1 ? 's' : ''}
                            </Text>
                            <Pressable onPress={handleClearSearch}>
                                <Text style={s.clearText}>Clear</Text>
                            </Pressable>
                        </View>
                        {snippets.length === 0 ? (
                            <EmptyState hasFilter />
                        ) : (
                            <View style={s.grid}>
                                {snippets.map((item) => (
                                    <SnippetMiniCard
                                        key={item.id}
                                        snippet={item}
                                        onPress={() => router.push(`/snippet/${item.id}`)}
                                        onStar={() => starSnippet(item.id)}
                                    />
                                ))}
                            </View>
                        )}
                    </View>
                ) : (
                    <View>
                        {recentSnippets.length > 0 && (
                            <View style={s.section}>
                                <View style={s.sectionHeader}>
                                    <Text style={[s.sectionLabel, { color: theme.textTertiary }]}>RECENT</Text>
                                    <Pressable onPress={() => { setSelectedChip('All'); setSearch(''); }}>
                                        <Text style={[s.viewAllText, { color: theme.accent }]}>View all</Text>
                                    </Pressable>
                                </View>
                                {recentSnippets.slice(0, 4).map((item) => (
                                    <RecentSnippetRow
                                        key={item.id}
                                        snippet={item}
                                        onPress={() => router.push(`/snippet/${item.id}`)}
                                        onStar={() => starSnippet(item.id)}
                                    />
                                ))}
                            </View>
                        )}

                        {snippets.length > 0 && (
                            <View style={s.section}>
                                <View style={s.sectionHeader}>
                                    <Text style={[s.sectionLabel, { color: theme.textTertiary }]}>ALL SNIPPETS</Text>
                                    <Text style={[s.countBadge, { color: theme.textTertiary, backgroundColor: theme.bgInput }]}>
                                        {snippets.length}
                                    </Text>
                                </View>
                                <View style={s.grid}>
                                    {snippets.map((item) => (
                                        <SnippetMiniCard
                                            key={item.id}
                                            snippet={item}
                                            onPress={() => router.push(`/snippet/${item.id}`)}
                                            onStar={() => starSnippet(item.id)}
                                        />
                                    ))}
                                </View>
                            </View>
                        )}

                        {snippets.length === 0 && recentSnippets.length === 0 && (
                            <EmptyState hasFilter={false} />
                        )}
                    </View>
                )}

                <View style={{ height: 100 }} />
            </ScrollView>

            {/* FAB */}
            <Pressable
                style={[s.fab, { backgroundColor: theme.accent }]}
                onPress={() => router.push('/snippet/create')}
            >
                <Ionicons name="add" size={28} color="#fff" />
            </Pressable>
        </View>
    );
}

const s = StyleSheet.create({
    container: { flex: 1 },

    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingTop: 56,
        paddingBottom: 14,
    },
    appName: { fontSize: 24, fontWeight: '700', letterSpacing: -0.3 },
    appSub: { fontSize: 12, marginTop: 2 },
    headerIcons: { flexDirection: 'row', gap: 8 },
    iconBtn: {
        width: 38, height: 38, borderRadius: 19,
        alignItems: 'center', justifyContent: 'center',
    },

    searchContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        gap: 10,
        marginBottom: 10,
    },
    searchBar: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: 14,
        paddingHorizontal: 14,
        paddingVertical: 11,
        gap: 8,
        borderWidth: 1,
    },
    searchInput: { flex: 1, fontSize: 14, padding: 0 },
    filterBtn: {
        width: 42, height: 42, borderRadius: 12,
        alignItems: 'center', justifyContent: 'center',
    },
    filterDot: {
        position: 'absolute',
        top: 8, right: 8,
        width: 6, height: 6, borderRadius: 3,
    },

    chipScroll: { paddingHorizontal: 16, paddingBottom: 12, paddingTop: 4, gap: 8 },
    chip: {
        paddingVertical: 7,
        paddingHorizontal: 14,
        borderRadius: 20,
        borderWidth: 1,
    },
    chipText: { fontSize: 12, fontWeight: '600' },

    section: { paddingHorizontal: 16, marginBottom: 20 },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
        paddingHorizontal: 16,
    },
    sectionLabel: { fontSize: 11, fontWeight: '700', letterSpacing: 0.8 },
    viewAllText: { fontSize: 13, fontWeight: '500' },
    clearText: { fontSize: 13, color: '#E53935', fontWeight: '500', paddingRight: 10 },
    countBadge: {
        fontSize: 11, fontWeight: '600',
        paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8,
    },

    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, paddingHorizontal: 16 },
    card: {
        width: '47.5%',
        borderRadius: 14,
        padding: 12,
        borderWidth: 1,
        borderColor: 'rgba(0,0,0,0.05)',
    },
    cardTitle: { fontSize: 13, fontWeight: '600', marginBottom: 8, lineHeight: 18 },
    codeBox: { borderRadius: 7, padding: 7, marginBottom: 8 },
    codeText: {
        fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
        fontSize: 10, lineHeight: 16,
    },
    tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginBottom: 8 },
    tag: { borderRadius: 8, paddingHorizontal: 6, paddingVertical: 2 },
    tagText: { fontSize: 10, fontWeight: '500' },
    tagMore: { fontSize: 10, alignSelf: 'center' },
    cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    langBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 },
    langBadgeText: { fontSize: 10, fontWeight: '700' },

    recentRow: {
        flexDirection: 'row', alignItems: 'center', gap: 12,
        paddingHorizontal: 14, paddingVertical: 12,
        borderRadius: 12, borderWidth: 1, marginBottom: 8,
    },
    recentLangDot: {
        width: 38, height: 32, borderRadius: 8,
        alignItems: 'center', justifyContent: 'center',
    },
    recentLangShort: { fontSize: 10, fontWeight: '700' },
    recentInfo: { flex: 1 },
    recentTitle: { fontSize: 13, fontWeight: '600' },
    recentMeta: { fontSize: 11, marginTop: 2 },

    emptyContainer: { alignItems: 'center', paddingVertical: 48, gap: 12 },
    emptyIconWrap: { width: 72, height: 72, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
    emptyTitle: { fontSize: 15, fontWeight: '600' },
    emptySubtitle: { fontSize: 13, textAlign: 'center', paddingHorizontal: 32, lineHeight: 20 },

    fab: {
        position: 'absolute',
        bottom: 24, right: 20,
        width: 54, height: 54, borderRadius: 27,
        alignItems: 'center', justifyContent: 'center',
        elevation: 6,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.25,
        shadowRadius: 8,
    },
});