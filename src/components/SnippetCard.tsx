import React from 'react';
import {
    View,
    Text,
    Pressable,
    StyleSheet,
    Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Snippet } from '../types';
import { LanguageBadge } from './LanguageBadge';

interface Props {
    snippet: Snippet;
    onPress: () => void;
    onToggleFavorite: () => void;
}

const CARD_COLORS = ['#E8F5E9', '#E3F2FD', '#FFF9C4', '#FCE4EC', '#F3E5F5', '#FFF3E0'];

function cardColor(id: string): string {
    let hash = 0;
    for (let i = 0; i < id.length; i++) {
        hash = id.charCodeAt(i) + ((hash << 5) - hash);
    }
    return CARD_COLORS[Math.abs(hash) % CARD_COLORS.length];
}

function formatRelativeTime(iso: string): string {
    const diff = Date.now() - new Date(iso).getTime();
    const m = Math.floor(diff / 60_000);
    if (m < 60) return m <= 1 ? 'just now' : `${m}m ago`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h}h ago`;
    const d = Math.floor(h / 24);
    return `${d}d ago`;
}

export function SnippetCard({ snippet, onPress, onToggleFavorite }: Props) {
    const bg = cardColor(snippet.id.toString());

    const tags = snippet.tags
        ? snippet.tags.split(',').map(tag => tag.trim())
        : [];
    
    const previewLines = snippet.code.split('\n').slice(0, 4).join('\n');

    return (
        <Pressable
            style={[styles.card, { backgroundColor: bg }]}
            onPress={onPress}
        >
            <Text style={styles.title} numberOfLines={2}>
                {snippet.title}
            </Text>

            <View style={styles.codeBox}>
                <Text style={styles.codeText} numberOfLines={4}>
                    {previewLines}
                </Text>
            </View>

            <View style={styles.footer}>
                <LanguageBadge language={snippet.language} />
                <View style={styles.footerRight}>
                    <Text style={styles.time}>{formatRelativeTime(snippet.updatedAt)}</Text>
                    <Pressable
                        onPress={onToggleFavorite}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                        <Ionicons
                            name={snippet.favorite ? 'star' : 'star-outline'}
                            size={16}
                            color={snippet.favorite ? '#FBBC04' : '#bbb'}
                        />
                    </Pressable>
                </View>
            </View>

            {tags.length > 0 && (
                <View style={styles.tagRow}>
                    {tags.slice(0, 3).map((t: string) => (
                        <View key={t} style={styles.tag}>
                            <Text style={styles.tagText}>#{t}</Text>
                        </View>
                    ))}

                    {tags.length > 3 && (
                        <Text style={styles.moreTag}>
                            +{tags.length - 3}
                        </Text>
                    )}
                </View>
            )}
        </Pressable>
    );
}

const styles = StyleSheet.create({
    card: {
        borderRadius: 12,
        padding: 12,
        marginBottom: 10,
        borderWidth: 1,
        borderColor: 'rgba(0,0,0,0.06)',
    },
    title: {
        fontSize: 14,
        fontWeight: '600',
        color: '#202124',
        marginBottom: 8,
        lineHeight: 20,
    },
    codeBox: {
        backgroundColor: 'rgba(0,0,0,0.07)',
        borderRadius: 6,
        padding: 8,
        marginBottom: 8,
    },
    codeText: {
        fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
        fontSize: 10,
        color: '#37474F',
        lineHeight: 16,
    },
    footer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 6,
    },
    footerRight: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    time: {
        fontSize: 10,
        color: '#888',
    },
    tagRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 4,
        marginTop: 2,
    },
    tag: {
        backgroundColor: 'rgba(0,0,0,0.08)',
        borderRadius: 8,
        paddingHorizontal: 6,
        paddingVertical: 2,
    },
    tagText: {
        fontSize: 10,
        color: '#555',
        fontWeight: '500',
    },
    moreTag: {
        fontSize: 10,
        color: '#888',
        alignSelf: 'center',
    },
});