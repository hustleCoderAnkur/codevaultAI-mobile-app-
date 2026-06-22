import React, { useState } from 'react';
import {
    View,
    Text,
    TouchableOpacity,
    StyleSheet,
    Clipboard,
    Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AIResponse } from '../types/index';

interface Props {
    response: AIResponse;
    onThumbsUp?: () => void;
    onThumbsDown?: () => void;
}

export function AIResponseCard({ response, onThumbsUp, onThumbsDown }: Props) {
    const [copied, setCopied] = useState(false);
    const [thumbsUp, setThumbsUp] = useState(false);
    const [thumbsDown, setThumbsDown] = useState(false);

    const handleCopy = () => {
        Clipboard.setString(response.content);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const handleThumbsUp = () => {
        setThumbsUp((v) => !v);
        setThumbsDown(false);
        onThumbsUp?.();
    };

    const handleThumbsDown = () => {
        setThumbsDown((v) => !v);
        setThumbsUp(false);
        onThumbsDown?.();
    };

    const iconName =
        response.type === 'explain'
            ? 'information-circle-outline'
            : response.type === 'summarize'
                ? 'list-outline'
                : response.type === 'improve'
                    ? 'sparkles-outline'
                    : 'chatbubble-outline';

    const headerColor =
        response.type === 'explain'
            ? '#1a73e8'
            : response.type === 'summarize'
                ? '#2E7D32'
                : response.type === 'improve'
                    ? '#AD1457'
                    : '#666';

    const headerBg =
        response.type === 'explain'
            ? '#E3F2FD'
            : response.type === 'summarize'
                ? '#E8F5E9'
                : response.type === 'improve'
                    ? '#FCE4EC'
                    : '#F5F5F5';

    return (
        <View style={styles.card}>
            {/* Header */}
            <View style={[styles.header, { backgroundColor: headerBg }]}>
                <Ionicons name={iconName as any} size={16} color={headerColor} />
                <Text style={[styles.headerText, { color: headerColor }]}>
                    {response.type.charAt(0).toUpperCase() + response.type.slice(1)}
                </Text>
                <Text style={styles.timestamp}>
                    {new Date(response.createdAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                    })}
                </Text>
            </View>

            <View style={styles.content}>
                <Text style={styles.contentText}>{response.content}</Text>
            </View>

            <View style={styles.actions}>
                <TouchableOpacity style={styles.actionBtn} onPress={handleCopy}>
                    <Ionicons
                        name={copied ? 'checkmark' : 'copy-outline'}
                        size={16}
                        color={copied ? '#34A853' : '#888'}
                    />
                </TouchableOpacity>
                <TouchableOpacity
                    style={[styles.actionBtn, thumbsUp && styles.actionBtnActive]}
                    onPress={handleThumbsUp}
                >
                    <Ionicons
                        name={thumbsUp ? 'thumbs-up' : 'thumbs-up-outline'}
                        size={16}
                        color={thumbsUp ? '#1a73e8' : '#888'}
                    />
                </TouchableOpacity>
                <TouchableOpacity
                    style={[styles.actionBtn, thumbsDown && styles.actionBtnActive]}
                    onPress={handleThumbsDown}
                >
                    <Ionicons
                        name={thumbsDown ? 'thumbs-down' : 'thumbs-down-outline'}
                        size={16}
                        color={thumbsDown ? '#AD1457' : '#888'}
                    />
                </TouchableOpacity>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    card: {
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#e0e0e0',
        overflow: 'hidden',
        backgroundColor: '#fff',
        marginHorizontal: 16,
        marginBottom: 12,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        padding: 10,
    },
    headerText: {
        fontSize: 12,
        fontWeight: '600',
        flex: 1,
    },
    timestamp: {
        fontSize: 10,
        color: '#aaa',
    },
    content: {
        padding: 12,
    },
    contentText: {
        fontSize: 13,
        color: '#37474F',
        lineHeight: 20,
    },
    actions: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        gap: 4,
        paddingHorizontal: 10,
        paddingBottom: 8,
    },
    actionBtn: {
        padding: 6,
        borderRadius: 8,
    },
    actionBtnActive: {
        backgroundColor: '#f1f3f4',
    },
});