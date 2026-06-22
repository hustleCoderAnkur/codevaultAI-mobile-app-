import React from 'react';
import {
    View,
    Text,
    Pressable,
    StyleSheet,
    Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { FileEntry } from '../services/Filesystem';

function formatSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatAge(iso: string): string {
    const diff = Date.now() - new Date(iso).getTime();
    const d = Math.floor(diff / 86_400_000);
    if (d === 0) return 'today';
    if (d === 1) return '1d ago';
    return `${d}d ago`;
}

interface FileIconConfig {
    name: string;
    color: string;
    bg: string;
}

function getFileIcon(entry: FileEntry): FileIconConfig {
    if (entry.isDirectory) return { name: 'folder', color: '#FBBC04', bg: '#FFF9C4' };
    const ext = entry.name.split('.').pop()?.toLowerCase() ?? '';
    switch (ext) {
        case 'js': return { name: 'logo-javascript', color: '#F57F17', bg: '#FFF9C4' };
        case 'ts': return { name: 'code-slash', color: '#1565C0', bg: '#E3F2FD' };
        case 'tsx':
        case 'jsx': return { name: 'logo-react', color: '#00BCD4', bg: '#E0F7FA' };
        case 'py': return { name: 'logo-python', color: '#2E7D32', bg: '#E8F5E9' };
        case 'md': return { name: 'document-text', color: '#1565C0', bg: '#E3F2FD' };
        case 'json': return { name: 'code', color: '#6A1B9A', bg: '#F3E5F5' };
        case 'txt': return { name: 'document', color: '#888', bg: '#F5F5F5' };
        case 'sh':
        case 'bash': return { name: 'terminal', color: '#33691E', bg: '#F1F8E9' };
        default: return { name: 'document-outline', color: '#888', bg: '#F5F5F5' };
    }
}

interface Props {
    entry: FileEntry;
    onPress: () => void;
    onDelete: () => void;
}

export function FileItem({ entry, onPress, onDelete }: Props) {
    const icon = getFileIcon(entry);

    const handleMore = () => {
        Alert.alert(entry.name, '', [
            { text: 'Delete', style: 'destructive', onPress: onDelete },
            { text: 'Cancel', style: 'cancel' },
        ]);
    };

    return (
        <Pressable style={styles.row} onPress={onPress} >
            <View style={[styles.iconBox, { backgroundColor: icon.bg }]}>
                <Ionicons name={icon.name as any} size={22} color={icon.color} />
            </View>

            <View style={styles.info}>
                <Text style={styles.name} numberOfLines={1}>
                    {entry.name}
                </Text>
                <Text style={styles.meta}>
                    {entry.isDirectory
                        ? `${entry.childCount ?? 0} item${entry.childCount !== 1 ? 's' : ''}`
                        : `${formatSize(entry.size ?? 0)}  ${formatAge(entry.modifiedAt)}`}
                </Text>
            </View>

            <Pressable onPress={handleMore} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <Ionicons name="ellipsis-vertical" size={18} color="#bbb" />
            </Pressable>
        </Pressable>
    );
}

const styles = StyleSheet.create({
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingHorizontal: 16,
        paddingVertical: 12,
        backgroundColor: '#fff',
        borderBottomWidth: 0.5,
        borderBottomColor: '#f0f0f0',
    },
    iconBox: {
        width: 40,
        height: 40,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
    },
    info: { flex: 1 },
    name: { fontSize: 14, fontWeight: '500', color: '#202124' },
    meta: { fontSize: 11, color: '#888', marginTop: 2 },
});