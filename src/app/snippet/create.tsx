import {
    View, Text, TextInput, Pressable, ScrollView,
    StyleSheet, StatusBar, Alert, KeyboardAvoidingView, Platform, Modal,
} from 'react-native';
import { useState } from 'react';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme';
import { useSnippetStore } from '../../store/useSnippetStore';
import { SnippetFormData, LANGUAGES, LANGUAGE_COLORS } from '../../types';

function LanguagePicker({
    visible, selected, onSelect, onClose,
}: {
    visible: boolean; selected: string;
    onSelect: (lang: string) => void; onClose: () => void;
}) {
    const { theme } = useTheme();
    return (
        <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
            <Pressable
                style={s.modalOverlay}
                onPress={onClose}
            >
                <View style={[s.modalSheet, { backgroundColor: theme.bgCard }]}>
                    <View style={[s.modalHandle, { backgroundColor: theme.border }]} />
                    <Text style={[s.modalTitle, { color: theme.text }]}>Select Language</Text>
                    <ScrollView showsVerticalScrollIndicator={false}>
                        {LANGUAGES.map((lang) => {
                            const info = LANGUAGE_COLORS[lang] ?? LANGUAGE_COLORS['Other'];
                            const active = selected === lang;
                            return (
                                <Pressable
                                    key={lang}
                                    style={[
                                        s.langOption,
                                        active && { backgroundColor: theme.accentBg },
                                    ]}
                                    onPress={() => { onSelect(lang); onClose(); }}
                                >
                                    <View style={[s.langOptionBadge, { backgroundColor: info.bg }]}>
                                        <Text style={[s.langOptionShort, { color: info.text }]}>{info.short}</Text>
                                    </View>
                                    <Text style={[s.langOptionText, { color: active ? theme.accent : theme.text }, active && { fontWeight: '600' }]}>
                                        {lang}
                                    </Text>
                                    {active && <Ionicons name="checkmark" size={18} color={theme.accent} style={{ marginLeft: 'auto' }} />}
                                </Pressable>
                            );
                        })}
                    </ScrollView>
                </View>
            </Pressable>
        </Modal>
    );
}

function TagInput({ tags, onAdd, onRemove }: {
    tags: string[]; onAdd: (tag: string) => void; onRemove: (tag: string) => void;
}) {
    const { theme } = useTheme();
    const [inputVal, setInputVal] = useState('');

    const handleAdd = () => {
        const cleaned = inputVal.trim().toLowerCase().replace(/\s+/g, '-');
        if (!cleaned) return;
        if (tags.includes(cleaned)) { setInputVal(''); return; }
        if (tags.length >= 5) { Alert.alert('Max 5 tags allowed'); return; }
        onAdd(cleaned);
        setInputVal('');
    };

    return (
        <View style={[s.tagContainer, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            {tags.length > 0 && (
                <View style={s.tagRow}>
                    {tags.map((tag) => (
                        <Pressable
                            key={tag}
                            style={[s.tagChip, { backgroundColor: theme.accentBg }]}
                            onPress={() => onRemove(tag)}
                        >
                            <Text style={[s.tagChipText, { color: theme.accent }]}>#{tag}</Text>
                            <Ionicons name="close" size={12} color={theme.accent} />
                        </Pressable>
                    ))}
                </View>
            )}
            <View style={s.tagInputRow}>
                <TextInput
                    style={[s.tagInput, { color: theme.text }]}
                    placeholder="Type a tag and press Add..."
                    placeholderTextColor={theme.textPlaceholder}
                    value={inputVal}
                    onChangeText={setInputVal}
                    onSubmitEditing={handleAdd}
                    returnKeyType="done"
                    autoCapitalize="none"
                />
                {inputVal.trim().length > 0 && (
                    <Pressable
                        style={[s.tagAddBtn, { backgroundColor: theme.greenBg }]}
                        onPress={handleAdd}
                    >
                        <Text style={[s.tagAddBtnText, { color: theme.green }]}>Add</Text>
                    </Pressable>
                )}
            </View>
        </View>
    );
}

function CodeEditor({ value, onChange, language }: {
    value: string; onChange: (text: string) => void; language: string;
}) {
    return (
        <View style={s.editorContainer}>
            <View style={s.editorHeader}>
                <View style={s.editorDots}>
                    <View style={[s.dot, { backgroundColor: '#FF5F57' }]} />
                    <View style={[s.dot, { backgroundColor: '#FEBC2E' }]} />
                    <View style={[s.dot, { backgroundColor: '#28C840' }]} />
                </View>
                <Text style={s.editorLang}>{language}</Text>
                <Pressable onPress={() => onChange('')}>
                    <Ionicons name="trash-outline" size={14} color="#666" />
                </Pressable>
            </View>

            <TextInput
                style={s.codeInput}
                value={value}
                onChangeText={onChange}
                placeholder={`// Write your ${language} code here...`}
                placeholderTextColor="#555"
                multiline
                autoCapitalize="none"
                autoCorrect={false}
                spellCheck={false}
                keyboardType="ascii-capable"
                scrollEnabled={false}
                textAlignVertical="top"
            />

            <View style={s.editorFooter}>
                <Text style={s.editorFooterText}>
                    {value.split('\n').length} lines  {value.length} chars
                </Text>
            </View>
        </View>
    );
}

export default function CreateSnippetScreen() {
    const { theme } = useTheme();
    const { addSnippet } = useSnippetStore();

    const [title, setTitle] = useState('');
    const [code, setCode] = useState('');
    const [language, setLanguage] = useState('JavaScript');
    const [tags, setTags] = useState<string[]>([]);
    const [showLangPicker, setShowLangPicker] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [errors, setErrors] = useState<{ title?: string; code?: string }>({});

    const validate = (): boolean => {
        const e: { title?: string; code?: string } = {};
        if (!title.trim()) e.title = 'Title is required';
        else if (title.trim().length < 3) e.title = 'Title must be at least 3 characters';
        if (!code.trim()) e.code = 'Code is required';
        setErrors(e);
        return Object.keys(e).length === 0;
    };

    const handleSave = () => {
        if (!validate()) return;
        setIsSaving(true);
        const form: SnippetFormData = { title: title.trim(), code: code.trim(), language, tags };
        const newId = addSnippet(form);
        setIsSaving(false);
        if (newId === -1) { Alert.alert('Error', 'Failed to save snippet.'); return; }
        router.replace(`/snippet/${newId}`);
    };

    const handleBack = () => {
        const hasContent = title.trim() || code.trim() || tags.length > 0;
        if (hasContent) {
            Alert.alert('Discard changes?', 'Your snippet will not be saved.', [
                { text: 'Keep editing', style: 'cancel' },
                { text: 'Discard', style: 'destructive', onPress: () => router.back() },
            ]);
        } else {
            router.back();
        }
    };

    const langInfo = LANGUAGE_COLORS[language] ?? LANGUAGE_COLORS['Other'];

    return (
        <View style={[s.container, { backgroundColor: theme.bg }]}>
            <StatusBar barStyle={theme.statusBarStyle} backgroundColor={theme.bg} />

            <View style={[s.header, { backgroundColor: theme.bg, borderBottomColor: theme.border }]}>
                <Pressable style={s.headerBtn} onPress={handleBack}>
                    <Ionicons name="chevron-back" size={24} color={theme.text} />
                </Pressable>
                <Text style={[s.headerTitle, { color: theme.text }]}>New Snippet</Text>
                <Pressable
                    style={[s.saveBtn, { backgroundColor: theme.accent }, isSaving && { opacity: 0.6 }]}
                    onPress={handleSave}
                    disabled={isSaving}
                >
                    <Text style={s.saveBtnText}>{isSaving ? 'Saving...' : 'Save'}</Text>
                </Pressable>
            </View>

            <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
                <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">

                    <View style={s.fieldGroup}>
                        <Text style={[s.fieldLabel, { color: theme.textTertiary }]}>TITLE</Text>
                        <TextInput
                            style={[
                                s.titleInput,
                                { backgroundColor: theme.surface, borderColor: theme.border, color: theme.text },
                                errors.title && s.inputError,
                            ]}
                            value={title}
                            onChangeText={(t) => { setTitle(t); if (errors.title) setErrors((e) => ({ ...e, title: undefined })); }}
                            placeholder="e.g. Debounce Function"
                            placeholderTextColor={theme.textPlaceholder}
                            maxLength={80}
                            returnKeyType="next"
                        />
                        {errors.title
                            ? <Text style={s.errorText}>{errors.title}</Text>
                            : <Text style={[s.charCount, { color: theme.textTertiary }]}>{title.length}/80</Text>
                        }
                    </View>

                    <View style={s.fieldGroup}>
                        <Text style={[s.fieldLabel, { color: theme.textTertiary }]}>LANGUAGE</Text>
                        <Pressable
                            style={[s.langSelector, { backgroundColor: theme.surface, borderColor: theme.border }]}
                            onPress={() => setShowLangPicker(true)}
                        >
                            <View style={[s.langBadge, { backgroundColor: langInfo.bg }]}>
                                <Text style={[s.langBadgeText, { color: langInfo.text }]}>{langInfo.short}</Text>
                            </View>
                            <Text style={[s.langSelectorText, { color: theme.text }]}>{language}</Text>
                            <Ionicons name="chevron-down" size={18} color={theme.textTertiary} style={{ marginLeft: 'auto' }} />
                        </Pressable>
                    </View>

                    <View style={s.fieldGroup}>
                        <Text style={[s.fieldLabel, { color: theme.textTertiary }]}>
                            TAGS <Text style={[s.fieldLabelOptional, { color: theme.textPlaceholder }]}>optional</Text>
                        </Text>
                        <TagInput tags={tags} onAdd={(t) => setTags([...tags, t])} onRemove={(t) => setTags(tags.filter((x) => x !== t))} />
                    </View>

                    <View style={s.fieldGroup}>
                        <Text style={[s.fieldLabel, { color: theme.textTertiary }]}>CODE</Text>
                        {errors.code && <Text style={s.errorText}>{errors.code}</Text>}
                        <CodeEditor value={code} onChange={setCode} language={language} />
                    </View>

                    <View style={[s.tipCard, { backgroundColor: theme.dark ? '#2e2a10' : '#FFFDE7' }]}>
                        <Ionicons name="bulb-outline" size={16} color="#F57F17" />
                        <Text style={[s.tipText, { color: theme.dark ? '#c8b96e' : '#5D4037' }]}>
                            Tip: Add tags like #hook or #auth to organize snippets and find them faster.
                        </Text>
                    </View>

                    <View style={{ height: 48 }} />
                </ScrollView>
            </KeyboardAvoidingView>

            <LanguagePicker
                visible={showLangPicker}
                selected={language}
                onSelect={setLanguage}
                onClose={() => setShowLangPicker(false)}
            />
        </View>
    );
}

const s = StyleSheet.create({
    container: { flex: 1 },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingTop: 52,
        paddingBottom: 14,
        borderBottomWidth: 0.5,
    },
    headerBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
    headerTitle: { fontSize: 16, fontWeight: '700' },
    saveBtn: { paddingHorizontal: 20, paddingVertical: 9, borderRadius: 22 },
    saveBtnText: { color: '#fff', fontSize: 14, fontWeight: '700' },

    fieldGroup: { paddingHorizontal: 16, marginTop: 22 },
    fieldLabel: { fontSize: 11, fontWeight: '700', letterSpacing: 0.8, marginBottom: 8 },
    fieldLabelOptional: { fontWeight: '400', textTransform: 'none', fontSize: 11 },

    titleInput: {
        borderWidth: 1, borderRadius: 12,
        paddingHorizontal: 14, paddingVertical: 13,
        fontSize: 15,
    },
    inputError: { borderColor: '#E53935' },
    errorText: { fontSize: 11, color: '#E53935', marginTop: 5 },
    charCount: { fontSize: 11, textAlign: 'right', marginTop: 5 },

    langSelector: {
        flexDirection: 'row', alignItems: 'center',
        borderWidth: 1, borderRadius: 12,
        paddingHorizontal: 14, paddingVertical: 13, gap: 10,
    },
    langBadge: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 8 },
    langBadgeText: { fontSize: 11, fontWeight: '700' },
    langSelectorText: { fontSize: 14 },

    tagContainer: {
        borderWidth: 1, borderRadius: 12, padding: 12, gap: 8,
    },
    tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
    tagChip: {
        flexDirection: 'row', alignItems: 'center',
        paddingHorizontal: 10, paddingVertical: 5,
        borderRadius: 14, gap: 4,
    },
    tagChipText: { fontSize: 12, fontWeight: '600' },
    tagInputRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    tagInput: { flex: 1, fontSize: 13, paddingVertical: 4 },
    tagAddBtn: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 12 },
    tagAddBtnText: { fontSize: 12, fontWeight: '700' },

    editorContainer: { borderRadius: 12, overflow: 'hidden', borderWidth: 1, borderColor: '#2a2a2a' },
    editorHeader: {
        flexDirection: 'row', alignItems: 'center',
        backgroundColor: '#2d2d2d', paddingHorizontal: 12, paddingVertical: 9, gap: 8,
    },
    editorDots: { flexDirection: 'row', gap: 5 },
    dot: { width: 10, height: 10, borderRadius: 5 },
    editorLang: { fontSize: 11, color: '#888', flex: 1, textAlign: 'center' },
    codeInput: {
        backgroundColor: '#1a1a1d', color: '#d4d4d4',
        fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
        fontSize: 13, lineHeight: 22, padding: 14,
        minHeight: 220,
    },
    editorFooter: { backgroundColor: '#2d2d2d', paddingHorizontal: 12, paddingVertical: 6 },
    editorFooterText: { fontSize: 10, color: '#666' },

    tipCard: {
        flexDirection: 'row', alignItems: 'flex-start',
        marginHorizontal: 16, marginTop: 20,
        borderRadius: 12, padding: 14, gap: 8,
        borderLeftWidth: 3, borderLeftColor: '#F57F17',
    },
    tipText: { flex: 1, fontSize: 12, lineHeight: 18 },

    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
    modalSheet: {
        borderTopLeftRadius: 24, borderTopRightRadius: 24,
        paddingHorizontal: 16, paddingBottom: 40, maxHeight: '78%',
    },
    modalHandle: {
        width: 36, height: 4, borderRadius: 2,
        alignSelf: 'center', marginTop: 12, marginBottom: 16,
    },
    modalTitle: { fontSize: 16, fontWeight: '700', marginBottom: 12, textAlign: 'center' },
    langOption: {
        flexDirection: 'row', alignItems: 'center',
        paddingVertical: 12, paddingHorizontal: 8,
        borderRadius: 10, gap: 12, marginBottom: 2,
    },
    langOptionBadge: { width: 38, height: 28, borderRadius: 7, alignItems: 'center', justifyContent: 'center' },
    langOptionShort: { fontSize: 10, fontWeight: '700' },
    langOptionText: { fontSize: 14 },
});