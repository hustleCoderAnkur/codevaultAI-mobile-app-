import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

interface BadgeConfig {
    label: string;
    bg: string;
    color: string;
}

const BADGE_MAP: Record<string, BadgeConfig> = {
    javascript: { label: 'JS', bg: '#FFF9C4', color: '#F57F17' },
    typescript: { label: 'TS', bg: '#E3F2FD', color: '#1565C0' },
    python: { label: 'Py', bg: '#E8F5E9', color: '#2E7D32' },
    go: { label: 'Go', bg: '#E0F7FA', color: '#00695C' },
    rust: { label: 'Rs', bg: '#FBE9E7', color: '#BF360C' },
    java: { label: 'Jv', bg: '#FFF3E0', color: '#E65100' },
    cpp: { label: 'C++', bg: '#F3E5F5', color: '#6A1B9A' },
    c: { label: 'C', bg: '#EDE7F6', color: '#4527A0' },
    swift: { label: 'Sw', bg: '#FCE4EC', color: '#AD1457' },
    kotlin: { label: 'Kt', bg: '#F3E5F5', color: '#7B1FA2' },
    ruby: { label: 'Rb', bg: '#FFEBEE', color: '#B71C1C' },
    php: { label: 'PHP', bg: '#EDE7F6', color: '#512DA8' },
    css: { label: 'CSS', bg: '#E3F2FD', color: '#1565C0' },
    html: { label: 'HTML', bg: '#FFF3E0', color: '#BF360C' },
    sql: { label: 'SQL', bg: '#E8F5E9', color: '#1B5E20' },
    bash: { label: 'SH', bg: '#F1F8E9', color: '#33691E' },
    dart: { label: 'Dart', bg: '#E0F7FA', color: '#006064' },
};

interface Props {
    language: string;
    showLabel?: boolean;
}

export function LanguageBadge({ language, showLabel = true }: Props) {
    const key = language.toLowerCase();
    const config = BADGE_MAP[key] ?? {
        label: language.slice(0, 4),
        bg: '#F5F5F5',
        color: '#666',
    };

    return (
        <View style={[styles.badge, { backgroundColor: config.bg }]}>
            <Text style={[styles.text, { color: config.color }]}>
                {showLabel ? config.label : ""}
            </Text>
        </View>
    );
}

const styles = StyleSheet.create({
    badge: {
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 10,
        alignSelf: 'flex-start',
    },
    text: {
        fontSize: 11,
        fontWeight: '600',
        letterSpacing: 0.3,
    },
});