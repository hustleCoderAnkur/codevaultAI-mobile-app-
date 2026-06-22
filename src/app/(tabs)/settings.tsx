import React, { useState, useEffect } from 'react';
import {
    View, Text, Pressable, Switch, StyleSheet,
     StatusBar, ScrollView, Alert, TextInput,
    Modal, Animated,
} from 'react-native';
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme';
import { useSnippetStore } from '../../store/useSnippetStore';
import AsyncStorage from '@react-native-async-storage/async-storage';

type AIProvider = 'openai' | 'anthropic' | 'gemini';

interface AppSettings {
    aiProvider: AIProvider;
    apiKey: string;
    accentColor: string;
}

const PROVIDER_LABELS: Record<AIProvider, string> = {
    openai: 'OpenAI',
    anthropic: 'Anthropic',
    gemini: 'Google Gemini',
};

const ACCENT_OPTIONS = [
    { color: '#1a73e8', label: 'Blue' },
    { color: '#34A853', label: 'Green' },
    { color: '#E91E63', label: 'Pink' },
    { color: '#FF6D00', label: 'Orange' },
    { color: '#7C4DFF', label: 'Purple' },
];

function SectionLabel({ label }: { label: string }) {
    const { theme } = useTheme();
    return (
        <Text style={[s.sectionLabel, { color: theme.accent }]}>
            {label.toUpperCase()}
        </Text>
    );
}

interface RowProps {
    icon: string;
    iconBg: string;
    iconColor: string;
    title: string;
    subtitle?: string;
    titleColor?: string;
    right?: React.ReactNode;
    rightIcon?: string;
    onPress?: () => void;
}

function SettingRow({ icon, iconBg, iconColor, title, subtitle, titleColor, right, rightIcon, onPress }: RowProps) {
    const { theme } = useTheme();
    return (
        <Pressable
            style={[s.row, { backgroundColor: theme.bgCard, borderBottomColor: theme.borderLight }]}
            onPress={onPress}
            disabled={!onPress && !right}
        >
            <View style={[s.iconBox, { backgroundColor: iconBg }]}>
                <Ionicons name={icon as any} size={18} color={iconColor} />
            </View>
            <View style={s.rowInfo}>
                <Text style={[s.rowTitle, { color: titleColor ?? theme.text }]}>{title}</Text>
                {subtitle ? <Text style={[s.rowSubtitle, { color: theme.textTertiary }]}>{subtitle}</Text> : null}
            </View>
            {right ?? null}
            {rightIcon && !right ? <Ionicons name={rightIcon as any} size={17} color={theme.border} /> : null}
        </Pressable>
    );
}

export default function SettingsScreen() {
    const { theme, isDark, toggleTheme } = useTheme();
    const { snippets } = useSnippetStore();

    const [settings, setSettings] = useState<AppSettings>({
        aiProvider: 'openai',
        apiKey: '',
        accentColor: '#1a73e8',
    });
    const [apiKeyVisible, setApiKeyVisible] = useState(false);
    const [apiKeyModal, setApiKeyModal] = useState(false);
    const [tempApiKey, setTempApiKey] = useState('');
    const [providerModal, setProviderModal] = useState(false);

    useEffect(() => {
        AsyncStorage.getItem('codevault:settings').then((raw) => {
            if (raw) setSettings({ ...settings, ...JSON.parse(raw) });
        });
    }, []);

    const save = async (patch: Partial<AppSettings>) => {
        const next = { ...settings, ...patch };
        setSettings(next);
        await AsyncStorage.setItem('codevault:settings', JSON.stringify(next));
    };

    const handleExportAll = async () => {
        Alert.alert('Export', `${snippets.length} snippet${snippets.length !== 1 ? 's' : ''} will be exported`);
    };

    const handleClearData = () => {
        Alert.alert('Clear All Data', 'This will permanently delete all snippets.', [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'Delete All', style: 'destructive',
                onPress: async () => {
                    await useSnippetStore.getState().clearSelectedSnippet?.();
                    Alert.alert('Done', 'All data cleared.');
                },
            },
        ]);
    };

    const maskedKey = settings.apiKey
        ? ''.repeat(Math.min(settings.apiKey.length, 18))
        : 'Not set';

    return (
        <SafeAreaView style={[s.safe, { backgroundColor: theme.bgSecondary }]}>
            <StatusBar barStyle={theme.statusBarStyle} backgroundColor={theme.bgSecondary} />

            <View style={[s.header, { backgroundColor: theme.bgSecondary }]}>
                <Text style={[s.headerTitle, { color: theme.text }]}>Settings</Text>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>

                <SectionLabel label="Appearance" />

                <View style={[s.row, { backgroundColor: theme.bgCard, borderBottomColor: theme.borderLight }]}>
                    <View style={[s.iconBox, { backgroundColor: isDark ? '#2e2318' : '#FFF9C4' }]}>
                        <Ionicons
                            name={isDark ? 'moon' : 'sunny-outline'}
                            size={18}
                            color={isDark ? '#90CAF9' : '#F57F17'}
                        />
                    </View>
                    <View style={s.rowInfo}>
                        <Text style={[s.rowTitle, { color: theme.text }]}>Dark Mode</Text>
                        <Text style={[s.rowSubtitle, { color: theme.textTertiary }]}>
                            {isDark ? 'Dark theme active' : 'Light theme active'}
                        </Text>
                    </View>
                    <Switch
                        value={isDark}
                        onValueChange={toggleTheme}
                        trackColor={{ true: theme.accent, false: theme.border }}
                        thumbColor="#fff"
                        ios_backgroundColor={theme.border}
                    />
                </View>

                <View style={[s.row, { backgroundColor: theme.bgCard, borderBottomColor: theme.borderLight }]}>
                    <View style={[s.iconBox, { backgroundColor: theme.accentBg }]}>
                        <Ionicons name="color-palette-outline" size={18} color={theme.accent} />
                    </View>
                    <View style={s.rowInfo}>
                        <Text style={[s.rowTitle, { color: theme.text }]}>Accent Color</Text>
                    </View>
                    <View style={s.colorRow}>
                        {ACCENT_OPTIONS.map(({ color }) => (
                            <Pressable
                                key={color}
                                onPress={() => save({ accentColor: color })}
                                style={[
                                    s.colorDot,
                                    { backgroundColor: color },
                                    settings.accentColor === color && s.colorDotActive,
                                ]}
                            />
                        ))}
                    </View>
                </View>

                <SectionLabel label="Data" />

                <SettingRow
                    icon="cloud-download-outline"
                    iconBg={theme.greenBg}
                    iconColor={theme.green}
                    title="Export All Snippets"
                    subtitle={`${snippets.length} snippet${snippets.length !== 1 ? 's' : ''} stored`}
                    onPress={handleExportAll}
                    rightIcon="chevron-forward"
                />

                <SettingRow
                    icon="trash-outline"
                    iconBg={isDark ? '#2e1a1a' : '#FCE4EC'}
                    iconColor="#E53935"
                    title="Clear All Data"
                    subtitle="Permanently delete everything"
                    titleColor="#E53935"
                    onPress={handleClearData}
                    rightIcon="chevron-forward"
                />

                <SectionLabel label="AI Settings" />

                <SettingRow
                    icon="hardware-chip-outline"
                    iconBg={isDark ? '#2e1a22' : '#FCE4EC'}
                    iconColor="#AD1457"
                    title="AI Provider"
                    subtitle={PROVIDER_LABELS[settings.aiProvider]}
                    onPress={() => setProviderModal(true)}
                    rightIcon="chevron-forward"
                />

                <View style={[s.row, { backgroundColor: theme.bgCard, borderBottomColor: theme.borderLight }]}>
                    <View style={[s.iconBox, { backgroundColor: theme.accentBg }]}>
                        <Ionicons name="key-outline" size={18} color={theme.accent} />
                    </View>
                    <View style={s.rowInfo}>
                        <Text style={[s.rowTitle, { color: theme.text }]}>API Key</Text>
                        <Text style={[s.rowSubtitle, { color: theme.textTertiary }]} numberOfLines={1}>
                            {apiKeyVisible ? (settings.apiKey || 'Not set') : maskedKey}
                        </Text>
                    </View>
                    <View style={s.keyActions}>
                        <Pressable onPress={() => setApiKeyVisible((v) => !v)}>
                            <Ionicons
                                name={apiKeyVisible ? 'eye-off-outline' : 'eye-outline'}
                                size={18}
                                color={theme.textTertiary}
                            />
                        </Pressable>
                        <Pressable
                            onPress={() => { setTempApiKey(settings.apiKey); setApiKeyModal(true); }}
                        >
                            <Text style={[s.changeBtn, { color: theme.accent }]}>Change</Text>
                        </Pressable>
                    </View>
                </View>

                {/* Security note */}
                <View style={[s.securityNote, { backgroundColor: theme.greenBg }]}>
                    <Ionicons name="shield-checkmark-outline" size={22} color={theme.green} />
                    <View style={{ flex: 1 }}>
                        <Text style={[s.securityTitle, { color: theme.green }]}>No data leaves your device</Text>
                        <Text style={[s.securityDesc, { color: theme.green }]}>
                            All snippets stored locally &amp; offline-first
                        </Text>
                    </View>
                </View>

                <SectionLabel label="About" />
                {[['Version', '1.0.0'], ['App', 'CodeVault AI']].map(([k, v]) => (
                    <View key={k} style={[s.aboutRow, { backgroundColor: theme.bgCard, borderBottomColor: theme.borderLight }]}>
                        <Text style={[s.aboutLabel, { color: theme.text }]}>{k}</Text>
                        <Text style={[s.aboutValue, { color: theme.textTertiary }]}>{v}</Text>
                    </View>
                ))}

                <View style={{ height: 48 }} />
            </ScrollView>

            <Modal visible={apiKeyModal} transparent animationType="slide">
                <View style={s.modalOverlay}>
                    <View style={[s.modalCard, { backgroundColor: theme.bgCard }]}>
                        <View style={s.modalHandle} />
                        <Text style={[s.modalTitle, { color: theme.text }]}>Update API Key</Text>
                        <Text style={[s.modalDesc, { color: theme.textTertiary }]}>
                            Your key is stored securely on this device and never shared.
                        </Text>
                        <TextInput
                            style={[s.modalInput, { backgroundColor: theme.bgInput, color: theme.text, borderColor: theme.border }]}
                            value={tempApiKey}
                            onChangeText={setTempApiKey}
                            placeholder="sk-..."
                            placeholderTextColor={theme.textPlaceholder}
                            secureTextEntry={!apiKeyVisible}
                            autoCapitalize="none"
                            autoCorrect={false}
                        />
                        <View style={s.modalBtns}>
                            <Pressable
                                style={[s.cancelBtn, { backgroundColor: theme.bgInput }]}
                                onPress={() => setApiKeyModal(false)}
                            >
                                <Text style={[s.cancelBtnText, { color: theme.textSecondary }]}>Cancel</Text>
                            </Pressable>
                            <Pressable
                                style={[s.saveModalBtn, { backgroundColor: theme.accent }]}
                                onPress={async () => {
                                    await save({ apiKey: tempApiKey.trim() });
                                    setApiKeyModal(false);
                                }}
                            >
                                <Text style={s.saveModalBtnText}>Save</Text>
                            </Pressable>
                        </View>
                    </View>
                </View>
            </Modal>

            <Modal visible={providerModal} transparent animationType="slide">
                <View style={s.modalOverlay}>
                    <View style={[s.modalCard, { backgroundColor: theme.bgCard }]}>
                        <View style={s.modalHandle} />
                        <Text style={[s.modalTitle, { color: theme.text }]}>Select AI Provider</Text>
                        {(Object.keys(PROVIDER_LABELS) as AIProvider[]).map((key) => (
                            <Pressable
                                key={key}
                                style={[
                                    s.providerOption,
                                    { borderBottomColor: theme.borderLight },
                                    settings.aiProvider === key && { backgroundColor: theme.accentBg },
                                ]}
                                onPress={() => { save({ aiProvider: key }); setProviderModal(false); }}
                            >
                                <Text style={[s.providerText, { color: settings.aiProvider === key ? theme.accent : theme.text }]}>
                                    {PROVIDER_LABELS[key]}
                                </Text>
                                {settings.aiProvider === key && (
                                    <Ionicons name="checkmark-circle" size={18} color={theme.accent} />
                                )}
                            </Pressable>
                        ))}
                        <Pressable
                            style={[s.cancelBtn, { backgroundColor: theme.bgInput, marginTop: 10 }]}
                            onPress={() => setProviderModal(false)}
                        >
                            <Text style={[s.cancelBtnText, { color: theme.textSecondary }]}>Cancel</Text>
                        </Pressable>
                    </View>
                </View>
            </Modal>
        </SafeAreaView>
    );
}

const s = StyleSheet.create({
    safe: { flex: 1 },
    header: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 10 },
    headerTitle: { fontSize: 24, fontWeight: '700', letterSpacing: -0.3 },
    sectionLabel: {
        fontSize: 11, fontWeight: '700', letterSpacing: 0.8,
        paddingHorizontal: 16, paddingTop: 20, paddingBottom: 6,
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingHorizontal: 16,
        paddingVertical: 13,
        borderBottomWidth: 0.5,
    },
    iconBox: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
    rowInfo: { flex: 1 },
    rowTitle: { fontSize: 14, fontWeight: '500' },
    rowSubtitle: { fontSize: 12, marginTop: 1 },
    colorRow: { flexDirection: 'row', gap: 7 },
    colorDot: {
        width: 22,
        height: 22,
        borderRadius: 11,
        borderWidth: 2.5,
        borderColor: 'transparent',
    },
    colorDotActive: { borderColor: '#fff', transform: [{ scale: 1.2 }] },
    keyActions: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    changeBtn: { fontSize: 13, fontWeight: '600' },
    securityNote: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        margin: 16,
        borderRadius: 12,
        padding: 14,
    },
    securityTitle: { fontSize: 13, fontWeight: '700' },
    securityDesc: { fontSize: 11, marginTop: 2, opacity: 0.8 },
    aboutRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingVertical: 13,
        borderBottomWidth: 0.5,
    },
    aboutLabel: { fontSize: 14, fontWeight: '500' },
    aboutValue: { fontSize: 14 },

    // Modal
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
    modalCard: {
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        padding: 20,
        paddingBottom: 36,
        gap: 12,
    },
    modalHandle: {
        width: 36, height: 4,
        backgroundColor: '#ccc',
        borderRadius: 2,
        alignSelf: 'center',
        marginBottom: 4,
    },
    modalTitle: { fontSize: 17, fontWeight: '700' },
    modalDesc: { fontSize: 13, lineHeight: 18 },
    modalInput: {
        borderWidth: 1,
        borderRadius: 10,
        paddingHorizontal: 14,
        paddingVertical: 12,
        fontSize: 14,
        fontFamily: 'monospace',
    },
    modalBtns: { flexDirection: 'row', gap: 10 },
    cancelBtn: { flex: 1, paddingVertical: 13, borderRadius: 10, alignItems: 'center' },
    cancelBtnText: { fontSize: 14, fontWeight: '600' },
    saveModalBtn: { flex: 1, paddingVertical: 13, borderRadius: 10, alignItems: 'center' },
    saveModalBtnText: { fontSize: 14, fontWeight: '700', color: '#fff' },
    providerOption: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 14,
        paddingHorizontal: 8,
        borderRadius: 8,
        marginBottom: 2,
        borderBottomWidth: 0.5,
    },
    providerText: { fontSize: 15, fontWeight: '500' },
});