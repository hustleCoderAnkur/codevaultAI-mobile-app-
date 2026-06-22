import {
    View, Text, ScrollView, Pressable, StyleSheet,
    StatusBar, Alert, ActivityIndicator, Share, TextInput, Platform,
} from 'react-native';
import { useEffect, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme';
import {
    useSnippetStore, useSelectedSnippet, useSelectedFiles, useAIHistory,
} from '../../store/useSnippetStore';
import { LANGUAGE_COLORS, parseTags, PromptType } from '../../types';

const JS_KEYWORDS = [
    'function', 'const', 'let', 'var', 'return', 'if', 'else', 'for', 'while',
    'class', 'import', 'export', 'default', 'async', 'await', 'try', 'catch',
    'new', 'this', 'typeof', 'null', 'undefined', 'true', 'false', 'from', 'of', 'in',
];

function highlightLine(line: string, index: number, isDark: boolean) {
    const base = {
        fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
        fontSize: 13,
        color: isDark ? '#d4d4d4' : '#374151',
    };

    if (line.trimStart().startsWith('//')) {
        return (
            <Text key={`line-${index}`} style={[base, { color: '#6a9955' }]}>
                {line}{'\n'}
            </Text>
        );
    }

    if (line.includes('"') || line.includes("'") || line.includes('`')) {
        return (
            <Text key={`line-${index}`} style={base}>
                {line.split(/(".*?"|'.*?'|`.*?`)/g).map((part, i) =>
                    part.startsWith('"') || part.startsWith("'") || part.startsWith('`')
                        ? <Text key={`str-${index}-${i}`} style={{ color: '#ce9178' }}>{part}</Text>
                        : <Text key={`txt-${index}-${i}`}>{part}</Text>
                )}
                {'\n'}
            </Text>
        );
    }

    const words = line.split(/\b/);
    return (
        <Text key={`line-${index}`} style={base}>
            {words.map((word, i) =>
                JS_KEYWORDS.includes(word)
                    ? <Text key={`kw-${index}-${i}`} style={{ color: '#569cd6' }}>{word}</Text>
                    : <Text key={`w-${index}-${i}`}>{word}</Text>
            )}
            {'\n'}
        </Text>
    );
}

function CodeBlock({ code, language }: { code: string; language: string }) {
    const { theme } = useTheme();
    const lines = code.split('\n');

    return (
        <View style={[cb.block, { borderColor: theme.border }]}>
            {/* Mac-style header */}
            <View style={[cb.header, { backgroundColor: theme.codeHeaderBg }]}>
                <View style={cb.dots}>
                    <View style={[cb.dot, { backgroundColor: '#FF5F57' }]} />
                    <View style={[cb.dot, { backgroundColor: '#FEBC2E' }]} />
                    <View style={[cb.dot, { backgroundColor: '#28C840' }]} />
                </View>
                <Text style={[cb.headerLabel, { color: theme.textTertiary, position: 'absolute', left: 0, right: 0, textAlign: 'right', paddingRight: 14 }]}>
                    {language}  {lines.length} {lines.length === 1 ? 'line' : 'lines'}
                </Text>
            </View>

            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={{ backgroundColor: theme.codeBg }}
            >
                <View style={cb.body}>
                    <View style={cb.lineNums}>
                        {lines.map((_, i) => (
                            <Text key={`ln-${i}`} style={[cb.lineNum, { color: theme.textTertiary }]}>
                                {i + 1}
                            </Text>
                        ))}
                    </View>
                    <View style={[cb.divider, { backgroundColor: theme.border }]} />
                    <View style={cb.codeContent}>
                        {lines.map((line, i) => (
                            <View key={`cl-${i}`} style={cb.codeLine}>
                                {highlightLine(line, i, theme.dark)}
                            </View>
                        ))}
                    </View>
                </View>
            </ScrollView>
        </View>
    );
}

const cb = StyleSheet.create({
    block: {
        borderRadius: 14,
        overflow: 'hidden',
        borderWidth: 1,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 14,
        paddingVertical: 10,
    },
    dots: {
        flexDirection: 'row',
        gap: 6,
    },
    dot: {
        width: 11,
        height: 11,
        borderRadius: 6,
    },
    headerLabel: {
        fontSize: 11,
        fontWeight: '500',
        letterSpacing: 0.3,
    },
    body: {
        flexDirection: 'row',
        paddingVertical: 14,
        paddingHorizontal: 0,
        minWidth: '100%',
    },
    lineNums: {
        paddingHorizontal: 14,
        alignItems: 'flex-end',
        minWidth: 42,
    },
    lineNum: {
        fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
        fontSize: 13,
        lineHeight: 22,
        textAlign: 'right',
    },
    divider: {
        width: 1,
        marginRight: 14,
    },
    codeContent: {
        paddingRight: 24,
        flex: 1,
    },
    codeLine: {
        minHeight: 22,
        justifyContent: 'flex-start',
    },
});

function AIBtn({ label, icon, active, loading, onPress }: {
    label: string; icon: string; active: boolean; loading: boolean; onPress: () => void;
}) {
    const { theme } = useTheme();
    return (
        <Pressable
            style={[
                s.aiBtn,
                { borderColor: theme.border, backgroundColor: theme.bgCard },
                active && { backgroundColor: theme.greenBg, borderColor: theme.green },
            ]}
            onPress={onPress}
            disabled={loading}
        >
            {loading
                ? <ActivityIndicator size={14} color={active ? theme.green : theme.accent} />
                : <Ionicons name={icon as any} size={15} color={active ? theme.green : theme.accent} />
            }
            <Text style={[s.aiBtnText, { color: active ? theme.green : theme.accent }]}>{label}</Text>
        </Pressable>
    );
}

function AIChatInput({ onSend, loading }: { onSend: (msg: string) => void; loading: boolean }) {
    const { theme } = useTheme();
    const [msg, setMsg] = useState('');
    const handleSend = () => {
        if (!msg.trim()) return;
        onSend(msg.trim());
        setMsg('');
    };
    return (
        <View style={s.chatRow}>
            <TextInput
                style={[s.chatInput, { backgroundColor: theme.bgInput, borderColor: theme.border, color: theme.text }]}
                placeholder="Ask AI anything about this code..."
                placeholderTextColor={theme.textPlaceholder}
                value={msg}
                onChangeText={setMsg}
                returnKeyType="send"
                onSubmitEditing={handleSend}
                editable={!loading}
            />
            <Pressable
                style={[s.chatSendBtn, { backgroundColor: theme.accent }, (!msg.trim() || loading) && { opacity: 0.4 }]}
                onPress={handleSend}
                disabled={!msg.trim() || loading}
            >
                {loading
                    ? <ActivityIndicator size={16} color="#fff" />
                    : <Ionicons name="send" size={16} color="#fff" />
                }
            </Pressable>
        </View>
    );
}

export default function SnippetDetailScreen() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const snippetId = Number(id);
    const { theme } = useTheme();
    const {
        loadSnippetById, starSnippet, removeSnippet, recordAIResponse, clearSelectedSnippet,
    } = useSnippetStore();
    const snippet = useSelectedSnippet();
    const files = useSelectedFiles();
    const aiHistory = useAIHistory();

    const [activePrompt, setActivePrompt] = useState<PromptType | null>(null);
    const [aiLoading, setAiLoading] = useState(false);
    const [chatLoading, setChatLoading] = useState(false);
    const [currentResponse, setCurrentResponse] = useState<{ type: PromptType; text: string } | null>(null);
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        if (snippetId) loadSnippetById(snippetId);
        return () => clearSelectedSnippet();
    }, [snippetId]);

    useEffect(() => {
        if (aiHistory.length > 0) {
            const latest = aiHistory[0];
            setCurrentResponse({ type: latest.promptType as PromptType, text: latest.response });
            setActivePrompt(latest.promptType as PromptType);
        }
    }, [aiHistory]);

    const callAI = async (promptType: PromptType, customMsg?: string) => {
        if (!snippet) return;
        const isChat = promptType === 'chat';
        if (isChat) setChatLoading(true); else setAiLoading(true);
        setActivePrompt(promptType);

        const prompts: Record<PromptType, string> = {
            explain: `Explain this ${snippet.language} code in simple terms:\n\n${snippet.code}`,
            summarize: `Summarize this ${snippet.language} code in 3-4 bullet points:\n\n${snippet.code}`,
            improve: `Suggest improvements for this ${snippet.language} code:\n\n${snippet.code}`,
            chat: customMsg ?? '',
        };

        try {
            const response = await fetch('https://api.anthropic.com/v1/messages', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'x-api-key': 'YOUR_API_KEY_HERE',
                    'anthropic-version': '2023-06-01',
                },
                body: JSON.stringify({
                    model: 'claude-haiku-20240307',
                    max_tokens: 800,
                    messages: [{ role: 'user', content: prompts[promptType] }],
                }),
            });

            const data = await response.json();
            const text = data?.content?.[0]?.text ?? 'No response.';
            setCurrentResponse({ type: promptType, text });
            recordAIResponse?.(snippetId, promptType, text);
        } catch {
            Alert.alert('AI Error', 'Could not reach AI. Check your API key in Settings.');
            setActivePrompt(null);
        } finally {
            setAiLoading(false);
            setChatLoading(false);
        }
    };

    const handleCopy = () => {
        if (!snippet) return;
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const handleShare = async () => {
        if (!snippet) return;
        await Share.share({ message: `${snippet.title}\n\n${snippet.code}` });
    };

    const handleDelete = () => {
        Alert.alert('Delete Snippet', 'This cannot be undone.', [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'Delete', style: 'destructive',
                onPress: () => { removeSnippet(snippetId); router.back(); },
            },
        ]);
    };

    if (!snippet) {
        return (
            <View style={[s.container, { backgroundColor: theme.bg }, s.centered]}>
                <ActivityIndicator size="large" color={theme.accent} />
            </View>
        );
    }

    const tags = parseTags(snippet.tags);
    const langInfo = LANGUAGE_COLORS[snippet.language] ?? LANGUAGE_COLORS['Other'];

    const aiResponseBg =
        activePrompt === 'explain' ? theme.accentBg
            : activePrompt === 'summarize' ? theme.greenBg
                : activePrompt === 'improve' ? (theme.dark ? '#2e1a22' : '#FCE4EC')
                    : theme.bgInput;

    const aiResponseAccent =
        activePrompt === 'explain' ? theme.accent
            : activePrompt === 'summarize' ? theme.green
                : activePrompt === 'improve' ? '#AD1457'
                    : theme.textTertiary;

    return (
        <View style={[s.container, { backgroundColor: theme.bg }]}>
            <StatusBar barStyle={theme.statusBarStyle} backgroundColor={theme.bg} />

            <View style={[s.header, { backgroundColor: theme.bg, borderBottomColor: theme.border }]}>
                <Pressable style={s.headerBtn} onPress={() => router.back()}>
                    <Ionicons name="chevron-back" size={24} color={theme.text} />
                </Pressable>
                <View style={s.headerActions}>
                    <Pressable style={s.headerBtn} onPress={() => starSnippet(snippetId)}>
                        <Ionicons
                            name={snippet.favorite ? 'star' : 'star-outline'}
                            size={22}
                            color={snippet.favorite ? '#FBBC04' : theme.textTertiary}
                        />
                    </Pressable>
                    <Pressable style={s.headerBtn} onPress={() => router.push(`/snippet/edit?id=${snippetId}`)}>
                        <Ionicons name="create-outline" size={22} color={theme.textTertiary} />
                    </Pressable>
                    <Pressable style={s.headerBtn} onPress={handleShare}>
                        <Ionicons name="share-outline" size={22} color={theme.textTertiary} />
                    </Pressable>
                    <Pressable style={s.headerBtn} onPress={handleDelete}>
                        <Ionicons name="trash-outline" size={22} color="#E53935" />
                    </Pressable>
                </View>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
                <View style={[s.metaCard, { backgroundColor: theme.surface, borderLeftColor: langInfo.text }]}>
                    <Text style={[s.snippetTitle, { color: theme.text }]}>{snippet.title}</Text>
                    <View style={s.metaRow}>
                        <View style={[s.langBadge, { backgroundColor: langInfo.bg }]}>
                            <Text style={[s.langBadgeText, { color: langInfo.text }]}>{langInfo.short}</Text>
                        </View>
                        {tags.map((tag) => (
                            <View key={tag} style={[s.tagChip, { backgroundColor: theme.greenBg }]}>
                                <Text style={[s.tagChipText, { color: theme.green }]}>#{tag}</Text>
                            </View>
                        ))}
                    </View>
                    <Text style={[s.timestamp, { color: theme.textTertiary }]}>
                        Updated {new Date(snippet.updatedAt).toLocaleDateString()}
                    </Text>
                </View>

                <View style={s.section}>
                    <View style={s.sectionHeader}>
                        <Text style={[s.sectionLabel, { color: theme.textTertiary }]}>CODE</Text>
                        <Pressable style={[s.copyBtn, { backgroundColor: theme.accentBg }]} onPress={handleCopy}>
                            <Ionicons name={copied ? 'checkmark' : 'copy-outline'} size={14} color={theme.accent} />
                            <Text style={[s.copyBtnText, { color: theme.accent }]}>{copied ? 'Copied!' : 'Copy'}</Text>
                        </Pressable>
                    </View>
                    <CodeBlock code={snippet.code} language={snippet.language} />
                </View>

                <View style={s.section}>
                    <Text style={[s.sectionLabel, { color: theme.textTertiary }]}>AI TOOLS</Text>
                    <View style={s.aiActions}>
                        <AIBtn
                            label="Explain"
                            icon="information-circle-outline"
                            active={activePrompt === 'explain'}
                            loading={aiLoading && activePrompt === 'explain'}
                            onPress={() => callAI('explain')}
                        />
                        <AIBtn
                            label="Summarize"
                            icon="list-outline"
                            active={activePrompt === 'summarize'}
                            loading={aiLoading && activePrompt === 'summarize'}
                            onPress={() => callAI('summarize')}
                        />
                        <AIBtn
                            label="Improve"
                            icon="sparkles-outline"
                            active={activePrompt === 'improve'}
                            loading={aiLoading && activePrompt === 'improve'}
                            onPress={() => callAI('improve')}
                        />
                    </View>

                    {currentResponse && (
                        <View style={[s.aiCard, { backgroundColor: aiResponseBg, borderLeftColor: aiResponseAccent }]}>
                            <View style={s.aiCardHeader}>
                                <View style={s.aiCardTitleRow}>
                                    <Ionicons name="sparkles" size={14} color={aiResponseAccent} />
                                    <Text style={[s.aiCardTitle, { color: aiResponseAccent }]}>
                                        {currentResponse.type.charAt(0).toUpperCase() + currentResponse.type.slice(1)}
                                    </Text>
                                </View>
                                <Pressable onPress={() => {}}>
                                    <Ionicons name="copy-outline" size={16} color={theme.textTertiary} />
                                </Pressable>
                            </View>
                            <Text style={[s.aiCardText, { color: theme.textSecondary }]}>{currentResponse.text}</Text>
                        </View>
                    )}

                    <AIChatInput onSend={(msg) => callAI('chat', msg)} loading={chatLoading} />

                    {aiHistory.length > 0 && (
                        <View style={{ marginTop: 16 }}>
                            <Text style={[s.historyLabel, { color: theme.textTertiary }]}>HISTORY</Text>
                            {aiHistory.slice(0, 3).map((h, i) => (
                                <View key={i} style={[s.historyItem, { backgroundColor: theme.surface }]}>
                                    <Ionicons name="time-outline" size={14} color={theme.textTertiary} />
                                    <Text style={[s.historyItemText, { color: theme.textSecondary }]} numberOfLines={1}>
                                        {h.promptType.charAt(0).toUpperCase() + h.promptType.slice(1)} this code
                                    </Text>
                                    <Text style={[s.historyItemDate, { color: theme.textTertiary }]}>
                                        {new Date(h.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </Text>
                                </View>
                            ))}
                        </View>
                    )}
                </View>

                {files && files.length > 0 && (
                    <View style={s.section}>
                        <Text style={[s.sectionLabel, { color: theme.textTertiary }]}>ATTACHED FILES</Text>
                        {files.map((f: any) => (
                            <View key={f.id} style={[s.fileItem, { backgroundColor: theme.surface, borderColor: theme.borderLight }]}>
                                <Ionicons name="document-outline" size={20} color={theme.textTertiary} />
                                <View style={{ flex: 1 }}>
                                    <Text style={[s.fileName, { color: theme.text }]}>{f.name}</Text>
                                    <Text style={[s.fileDate, { color: theme.textTertiary }]}>
                                        {new Date(f.createdAt).toLocaleDateString()}
                                    </Text>
                                </View>
                            </View>
                        ))}
                    </View>
                )}
            </ScrollView>
        </View>
    );
}

const s = StyleSheet.create({
    container: { flex: 1 },
    centered: { justifyContent: 'center', alignItems: 'center' },

    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 12,
        paddingTop: 52,
        paddingBottom: 12,
        borderBottomWidth: 0.5,
    },
    headerBtn: {
        width: 38,
        height: 38,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 19,
    },
    headerActions: { flexDirection: 'row', gap: 2 },

    metaCard: {
        margin: 16,
        padding: 16,
        borderRadius: 14,
        borderLeftWidth: 4,
        gap: 10,
    },
    snippetTitle: { fontSize: 22, fontWeight: '700', lineHeight: 28, letterSpacing: -0.3 },
    metaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
    langBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
    langBadgeText: { fontSize: 12, fontWeight: '700' },
    tagChip: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
    tagChipText: { fontSize: 12, fontWeight: '500' },
    timestamp: { fontSize: 11 },

    section: { paddingHorizontal: 16, marginBottom: 24 },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    sectionLabel: { fontSize: 11, fontWeight: '700', letterSpacing: 0.8, marginBottom: 12 },
    copyBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 12,
    },
    copyBtnText: { fontSize: 12, fontWeight: '600' },

    aiActions: { flexDirection: 'row', gap: 8, marginBottom: 14 },
    aiBtn: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 5,
        paddingVertical: 10,
        borderRadius: 22,
        borderWidth: 1,
    },
    aiBtnText: { fontSize: 12, fontWeight: '700' },

    aiCard: {
        borderRadius: 12,
        padding: 14,
        borderLeftWidth: 3,
        marginBottom: 14,
    },
    aiCardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    aiCardTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    aiCardTitle: { fontSize: 12, fontWeight: '700' },
    aiCardText: { fontSize: 13, lineHeight: 20 },

    chatRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    chatInput: {
        flex: 1,
        borderWidth: 1,
        borderRadius: 24,
        paddingHorizontal: 16,
        paddingVertical: 11,
        fontSize: 13,
    },
    chatSendBtn: {
        width: 42,
        height: 42,
        borderRadius: 21,
        alignItems: 'center',
        justifyContent: 'center',
    },

    historyLabel: { fontSize: 11, fontWeight: '700', letterSpacing: 0.8, marginBottom: 8 },
    historyItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingVertical: 10,
        paddingHorizontal: 12,
        borderRadius: 10,
        marginBottom: 6,
    },
    historyItemText: { flex: 1, fontSize: 13, fontWeight: '500' },
    historyItemDate: { fontSize: 11 },

    fileItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingVertical: 12,
        paddingHorizontal: 14,
        borderRadius: 12,
        marginBottom: 8,
        borderWidth: 1,
    },
    fileName: { fontSize: 13, fontWeight: '500' },
    fileDate: { fontSize: 11, marginTop: 2 },
});