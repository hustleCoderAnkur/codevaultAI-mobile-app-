import React, { useState, useEffect } from 'react';
import {
    View, Text, TextInput, Pressable, ScrollView,
    StyleSheet, StatusBar, KeyboardAvoidingView,
    Platform, Alert, ActivityIndicator, Modal,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme';
import { parseTags, stringifyTags, LANGUAGES, LANGUAGE_COLORS } from '../../types';
import { useSnippetStore } from '../../store/useSnippetStore';
import { SafeAreaView } from "react-native-safe-area-context";

const POPULAR_TAGS = ['utility', 'hook', 'auth', 'api', 'async', 'ui', 'performance', 'test'];

export default function EditSnippetScreen() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const router = useRouter();
    const { theme } = useTheme();
    const { snippets, editSnippet } = useSnippetStore();

    const snippet = snippets.find((s) => s.id === Number(id));

    const [title, setTitle] = useState('');
    const [language, setLanguage] = useState('JavaScript');
    const [tags, setTags] = useState<string[]>([]);
    const [code, setCode] = useState('');
    const [tagInput, setTagInput] = useState('');
    const [saving, setSaving] = useState(false);
    const [langModal, setLangModal] = useState(false);

    useEffect(() => {
        if (snippet) {
            setTitle(snippet.title);
            setLanguage(snippet.language);
            setTags(parseTags(snippet.tags));
            setCode(snippet.code);
        }
    }, [snippet]);

    if (!snippet) {
        return (
            <SafeAreaView style={[s.safe, { backgroundColor: theme.bg }]}>
                <View style={s.centered}>
                    <Text style={[s.notFound, { color: theme.textTertiary }]}>Snippet not found.</Text>
                </View>
            </SafeAreaView>
        );
    }

    const addTag = (tag: string) => {
        const t = tag.trim().toLowerCase().replace(/\s+/g, '-');
        if (t && !tags.includes(t) && tags.length < 8) setTags([...tags, t]);
        setTagInput('');
    };

    const handleSave = async () => {
        if (!title.trim()) { Alert.alert('Missing title', 'Please enter a title.'); return; }
        if (!code.trim()) { Alert.alert('Missing code', 'Please enter the code.'); return; }
        setSaving(true);
        try {
            editSnippet(Number(id), { title: title.trim(), language, tags, code: code.trim() });
            router.back();
        } catch { Alert.alert('Error', 'Failed to save changes.'); }
        finally { setSaving(false); }
    };

    const langInfo = LANGUAGE_COLORS[language] ?? LANGUAGE_COLORS['Other'];

    return (
        <SafeAreaView style={[s.safe, { backgroundColor: theme.bg }]}>
            <StatusBar barStyle={theme.statusBarStyle} backgroundColor={theme.bg} />

            <View style={[s.header, { backgroundColor: theme.bg, borderBottomColor: theme.border }]}>
                <Pressable onPress={() => router.back()} style={s.backBtn}>
                    <Ionicons name="chevron-back" size={24} color={theme.text} />
                </Pressable>
                <Text style={[s.headerTitle, { color: theme.text }]}>Edit Snippet</Text>
                <Pressable
                    style={[s.saveBtn, { backgroundColor: theme.accent }, saving && { opacity: 0.6 }]}
                    onPress={handleSave}
                    disabled={saving}
                >
                    {saving
                        ? <ActivityIndicator size="small" color="#fff" />
                        : <Text style={s.saveBtnText}>Save</Text>
                    }
                </Pressable>
            </View>

            <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
                <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">

                    <View style={s.fieldGroup}>
                        <Text style={[s.fieldLabel, { color: theme.textTertiary }]}>TITLE</Text>
                        <TextInput
                            style={[s.fieldInput, { backgroundColor: theme.surface, borderColor: theme.border, color: theme.text }]}
                            value={title}
                            onChangeText={setTitle}
                            placeholder="e.g. Debounce Function"
                            placeholderTextColor={theme.textPlaceholder}
                            returnKeyType="next"
                        />
                    </View>

                    <View style={s.fieldGroup}>
                        <Text style={[s.fieldLabel, { color: theme.textTertiary }]}>LANGUAGE</Text>
                        <Pressable
                            style={[s.langSelect, { backgroundColor: theme.surface, borderColor: theme.border }]}
                            onPress={() => setLangModal(true)}
                        >
                            <View style={[s.langBadge, { backgroundColor: langInfo.bg }]}>
                                <Text style={[s.langBadgeText, { color: langInfo.text }]}>{langInfo.short}</Text>
                            </View>
                            <Text style={[s.langText, { color: theme.text }]}>{language}</Text>
                            <Ionicons name="chevron-down" size={18} color={theme.textTertiary} style={{ marginLeft: 'auto' }} />
                        </Pressable>
                    </View>

                    <View style={s.fieldGroup}>
                        <Text style={[s.fieldLabel, { color: theme.textTertiary }]}>TAGS</Text>
                        <View style={[s.tagContainer, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                            <View style={s.tagRow}>
                                {tags.map((t) => (
                                    <Pressable
                                        key={t}
                                        style={[s.tagChip, { backgroundColor: theme.greenBg }]}
                                        onPress={() => setTags(tags.filter((x) => x !== t))}
                                    >
                                        <Text style={[s.tagChipText, { color: theme.green }]}>{t}</Text>
                                        <Ionicons name="close" size={12} color={theme.green} />
                                    </Pressable>
                                ))}
                                {tags.length < 8 && (
                                    <TextInput
                                        style={[s.tagInlineInput, { color: theme.text }]}
                                        value={tagInput}
                                        onChangeText={setTagInput}
                                        placeholder="+ tag"
                                        placeholderTextColor={theme.textPlaceholder}
                                        returnKeyType="done"
                                        onSubmitEditing={() => addTag(tagInput)}
                                        blurOnSubmit={false}
                                    />
                                )}
                            </View>
                        </View>

                        <ScrollView
                            horizontal
                            showsHorizontalScrollIndicator={false}
                            style={{ marginTop: 8 }}
                            contentContainerStyle={{ gap: 6 }}
                        >
                            {POPULAR_TAGS.filter((t) => !tags.includes(t)).map((t) => (
                                <Pressable
                                    key={t}
                                    style={[s.popularTag, { backgroundColor: theme.bgInput, borderColor: theme.border }]}
                                    onPress={() => addTag(t)}
                                >
                                    <Text style={[s.popularTagText, { color: theme.textSecondary }]}>+ {t}</Text>
                                </Pressable>
                            ))}
                        </ScrollView>
                    </View>

                    <View style={s.fieldGroup}>
                        <Text style={[s.fieldLabel, { color: theme.textTertiary }]}>CODE</Text>
                        <View style={s.codeWrapper}>
                            <View style={s.codeEditorHeader}>
                                <View style={s.editorDots}>
                                    <View style={[s.dot, { backgroundColor: '#FF5F57' }]} />
                                    <View style={[s.dot, { backgroundColor: '#FEBC2E' }]} />
                                    <View style={[s.dot, { backgroundColor: '#28C840' }]} />
                                </View>
                                <Text style={s.codeEditorLang}>{language}</Text>
                            </View>
                            <TextInput
                                style={s.codeInput}
                                value={code}
                                onChangeText={setCode}
                                placeholder="// Paste your code here..."
                                placeholderTextColor="#555"
                                multiline
                                autoCapitalize="none"
                                autoCorrect={false}
                                spellCheck={false}
                                textAlignVertical="top"
                            />
                            <View style={s.codeEditorFooter}>
                                <Text style={s.codeEditorFooterText}>
                                    {code.split('\n').length} lines  {code.length} chars
                                </Text>
                            </View>
                        </View>
                    </View>

                    <View style={{ height: 48 }} />
                </ScrollView>
            </KeyboardAvoidingView>

            <Modal visible={langModal} animationType="slide" transparent onRequestClose={() => setLangModal(false)}>
                <Pressable style={s.modalOverlay}  onPress={() => setLangModal(false)}>
                    <View style={[s.modalSheet, { backgroundColor: theme.bgCard }]}>
                        <View style={[s.modalHandle, { backgroundColor: theme.border }]} />
                        <Text style={[s.modalTitle, { color: theme.text }]}>Select Language</Text>
                        <ScrollView showsVerticalScrollIndicator={false}>
                            {LANGUAGES.map((l) => {
                                const info = LANGUAGE_COLORS[l] ?? LANGUAGE_COLORS['Other'];
                                const active = language === l;
                                return (
                                    <Pressable
                                        key={l}
                                        style={[s.langOption, active && { backgroundColor: theme.accentBg }]}
                                        onPress={() => { setLanguage(l); setLangModal(false); }}
                                    >
                                        <View style={[s.langOptionBadge, { backgroundColor: info.bg }]}>
                                            <Text style={[s.langOptionShort, { color: info.text }]}>{info.short}</Text>
                                        </View>
                                        <Text style={[s.langOptionText, { color: active ? theme.accent : theme.text }, active && { fontWeight: '600' }]}>
                                            {l}
                                        </Text>
                                        {active && <Ionicons name="checkmark" size={18} color={theme.accent} style={{ marginLeft: 'auto' }} />}
                                    </Pressable>
                                );
                            })}
                        </ScrollView>
                    </View>
                </Pressable>
            </Modal>
        </SafeAreaView>
    );
}

const s = StyleSheet.create({
    safe: { flex: 1 },
    centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    notFound: { fontSize: 16 },
    header: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 0.5,
    },
    backBtn: { padding: 2 },
    headerTitle: { fontSize: 16, fontWeight: '700' },
    saveBtn: { paddingHorizontal: 20, paddingVertical: 9, borderRadius: 22, minWidth: 64, alignItems: 'center' },
    saveBtnText: { fontSize: 14, fontWeight: '700', color: '#fff' },
    fieldGroup: { paddingHorizontal: 16, marginTop: 22 },
    fieldLabel: { fontSize: 11, fontWeight: '700', letterSpacing: 0.8, marginBottom: 8 },
    fieldInput: {
        borderWidth: 1, borderRadius: 12,
        paddingHorizontal: 14, paddingVertical: 13, fontSize: 15,
    },
    langSelect: {
        flexDirection: 'row', alignItems: 'center',
        borderWidth: 1, borderRadius: 12,
        paddingHorizontal: 14, paddingVertical: 13, gap: 10,
    },
    langBadge: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 8 },
    langBadgeText: { fontSize: 11, fontWeight: '700' },
    langText: { fontSize: 14 },
    tagContainer: { borderWidth: 1, borderRadius: 12, padding: 12 },
    tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
    tagChip: {
        flexDirection: 'row', alignItems: 'center', gap: 4,
        borderRadius: 12, paddingHorizontal: 10, paddingVertical: 5,
    },
    tagChipText: { fontSize: 12, fontWeight: '600' },
    tagInlineInput: { fontSize: 13, minWidth: 60, paddingVertical: 4 },
    popularTag: {
        paddingHorizontal: 10, paddingVertical: 6,
        borderRadius: 12, borderWidth: 1,
    },
    popularTagText: { fontSize: 12 },
    codeWrapper: { borderRadius: 12, overflow: 'hidden', borderWidth: 1, borderColor: '#2a2a2a' },
    codeEditorHeader: {
        flexDirection: 'row', alignItems: 'center',
        backgroundColor: '#2d2d2d', paddingHorizontal: 12, paddingVertical: 9, gap: 8,
    },
    editorDots: { flexDirection: 'row', gap: 5 },
    dot: { width: 10, height: 10, borderRadius: 5 },
    codeEditorLang: { fontSize: 11, color: '#888', flex: 1, textAlign: 'center' },
    codeInput: {
        backgroundColor: '#1a1a1d', color: '#d4d4d4',
        fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
        fontSize: 13, lineHeight: 22, padding: 14, minHeight: 220,
    },
    codeEditorFooter: { backgroundColor: '#2d2d2d', paddingHorizontal: 12, paddingVertical: 6 },
    codeEditorFooterText: { fontSize: 10, color: '#666' },
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
    modalSheet: {
        borderTopLeftRadius: 24, borderTopRightRadius: 24,
        paddingHorizontal: 16, paddingBottom: 40, maxHeight: '78%',
    },
    modalHandle: { width: 36, height: 4, borderRadius: 2, alignSelf: 'center', marginTop: 12, marginBottom: 16 },
    modalTitle: { fontSize: 16, fontWeight: '700', marginBottom: 12, textAlign: 'center' },
    langOption: {
        flexDirection: 'row', alignItems: 'center',
        paddingVertical: 12, paddingHorizontal: 8, borderRadius: 10, gap: 12, marginBottom: 2,
    },
    langOptionBadge: { width: 38, height: 28, borderRadius: 7, alignItems: 'center', justifyContent: 'center' },
    langOptionShort: { fontSize: 10, fontWeight: '700' },
    langOptionText: { fontSize: 14 },
});