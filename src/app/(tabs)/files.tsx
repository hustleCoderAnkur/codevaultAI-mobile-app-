import React, { useCallback, useState, useRef } from 'react';
import {
    View, Text, FlatList, TextInput, Pressable,
    StyleSheet, StatusBar, Alert, ActivityIndicator,
    Platform, Modal, KeyboardAvoidingView, Keyboard,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../theme';
import { FileItem } from '../../components/FileItem';
import { filesystemService, FileEntry } from '../../services/Filesystem';

function CreateFolderModal({
    visible,
    onClose,
    onCreate,
}: {
    visible: boolean;
    onClose: () => void;
    onCreate: (name: string) => void;
}) {
    const { theme } = useTheme();
    const insets = useSafeAreaInsets();
    const [name, setName] = useState('');
    const inputRef = useRef<TextInput>(null);

    const handleCreate = () => {
        const trimmed = name.trim();
        if (!trimmed) return;
        onCreate(trimmed);
        setName('');
        onClose();
    };

    const handleClose = () => {
        setName('');
        Keyboard.dismiss();
        onClose();
    };

    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            onRequestClose={handleClose}
            onShow={() => setTimeout(() => inputRef.current?.focus(), 100)}
        >
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={s.modalOverlay}
            >
                <Pressable style={s.modalBackdrop} onPress={handleClose} />

                <View style={[
                    s.modalSheet,
                    {
                        backgroundColor: theme.surface,
                        paddingBottom: insets.bottom + 16,
                    },
                ]}>
                    {/* Handle */}
                    <View style={[s.sheetHandle, { backgroundColor: theme.border }]} />

                    {/* Title row */}
                    <View style={s.modalHeader}>
                        <View style={[s.modalIconWrap, { backgroundColor: theme.accentBg }]}>
                            <Ionicons name="folder-open-outline" size={20} color={theme.accent} />
                        </View>
                        <View style={{ flex: 1 }}>
                            <Text style={[s.modalTitle, { color: theme.text }]}>New Folder</Text>
                            <Text style={[s.modalSubtitle, { color: theme.textTertiary }]}>
                                Saved offline on your device
                            </Text>
                        </View>
                        <Pressable onPress={handleClose} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                            <Ionicons name="close" size={20} color={theme.textTertiary} />
                        </Pressable>
                    </View>

                    {/* Input */}
                    <View style={[s.inputWrap, { backgroundColor: theme.bgInput, borderColor: theme.border }]}>
                        <Ionicons name="folder-outline" size={18} color={theme.textTertiary} />
                        <TextInput
                            ref={inputRef}
                            style={[s.modalInput, { color: theme.text }]}
                            placeholder="Folder name"
                            placeholderTextColor={theme.textPlaceholder}
                            value={name}
                            onChangeText={setName}
                            returnKeyType="done"
                            onSubmitEditing={handleCreate}
                            autoCapitalize="none"
                            autoCorrect={false}
                            maxLength={64}
                        />
                        {name.length > 0 && (
                            <Pressable onPress={() => setName('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                                <Ionicons name="close-circle" size={18} color={theme.textTertiary} />
                            </Pressable>
                        )}
                    </View>

                    {/* Actions */}
                    <View style={s.modalActions}>
                        <Pressable
                            style={[s.modalBtn, s.modalBtnCancel, { borderColor: theme.border }]}
                            onPress={handleClose}
                        >
                            <Text style={[s.modalBtnText, { color: theme.textSecondary }]}>Cancel</Text>
                        </Pressable>
                        <Pressable
                            style={[
                                s.modalBtn,
                                s.modalBtnCreate,
                                { backgroundColor: theme.accent },
                                !name.trim() && { opacity: 0.4 },
                            ]}
                            onPress={handleCreate}
                            disabled={!name.trim()}
                        >
                            <Ionicons name="checkmark" size={16} color="#fff" />
                            <Text style={[s.modalBtnText, { color: '#fff' }]}>Create</Text>
                        </Pressable>
                    </View>
                </View>
            </KeyboardAvoidingView>
        </Modal>
    );
}

export default function FilesScreen() {
    const { theme } = useTheme();
    const insets = useSafeAreaInsets();

    const [entries, setEntries] = useState<FileEntry[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [currentPath, setCurrentPath] = useState<string | null>(null);
    const [pathStack, setPathStack] = useState<Array<string | null>>([]);
    const [modalVisible, setModalVisible] = useState(false);

    const loadDirectory = useCallback(async (dirPath: string | null) => {
        setLoading(true);
        try {
            const items = await filesystemService.listDirectory(dirPath);
            setEntries(items);
            setCurrentPath(dirPath);
        } catch {
            Alert.alert('Error', 'Could not load files.');
        } finally {
            setLoading(false);
        }
    }, []);

    useFocusEffect(
        useCallback(() => {
            loadDirectory(null);
            setPathStack([]);
        }, [loadDirectory])
    );

    const handleOpenFolder = (entry: FileEntry) => {
        if (!entry.isDirectory) return;
        setPathStack((prev) => [...prev, currentPath]);
        loadDirectory(entry.path);
    };

    const handleBack = () => {
        if (pathStack.length === 0) return;
        const stack = [...pathStack];
        const prev = stack.pop() ?? null;
        setPathStack(stack);
        loadDirectory(prev);
    };

    const handleDelete = (entry: FileEntry) => {
        Alert.alert(
            'Delete',
            `Delete "${entry.name}"? This cannot be undone.`,
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await filesystemService.deleteEntry(entry.path);
                            loadDirectory(currentPath);
                        } catch {
                            Alert.alert('Error', 'Could not delete this item.');
                        }
                    },
                },
            ],
        );
    };

    const handleCreateFolder = async (name: string) => {
        try {
            await filesystemService.createDirectory(currentPath, name);
            loadDirectory(currentPath);
        } catch {
            Alert.alert('Error', 'Could not create folder.');
        }
    };

    const filtered = entries.filter((e) =>
        e.name.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const folderName = currentPath
        ? (currentPath.split('/').filter(Boolean).pop() ?? 'Files')
        : 'Files';

    const isRoot = pathStack.length === 0;

    return (
        <SafeAreaView style={[s.safe, { backgroundColor: theme.bg }]}>
            <StatusBar barStyle={theme.statusBarStyle} backgroundColor={theme.bg} />

            {/* Header */}
            <View style={[s.header, { borderBottomColor: theme.border }]}>
                {!isRoot && (
                    <Pressable
                        onPress={handleBack}
                        style={s.backBtn}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                        <Ionicons name="chevron-back" size={22} color={theme.accent} />
                    </Pressable>
                )}
                <Text style={[s.headerTitle, { color: theme.text }]} numberOfLines={1}>
                    {folderName}
                </Text>
                {!isRoot && (
                    <Text style={[s.breadcrumb, { color: theme.textTertiary }]}>
                        {pathStack.length} level{pathStack.length !== 1 ? 's' : ''} deep
                    </Text>
                )}
            </View>

            {/* Search */}
            <View style={[s.searchRow, { backgroundColor: theme.bgInput, borderColor: theme.border }]}>
                <Ionicons name="search-outline" size={18} color={theme.textTertiary} />
                <TextInput
                    style={[s.searchInput, { color: theme.text }]}
                    placeholder="Search files..."
                    placeholderTextColor={theme.textPlaceholder}
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                    returnKeyType="search"
                    clearButtonMode="while-editing"
                />
                {searchQuery.length > 0 && Platform.OS === 'android' && (
                    <Pressable
                        onPress={() => setSearchQuery('')}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                        <Ionicons name="close-circle" size={18} color={theme.textTertiary} />
                    </Pressable>
                )}
            </View>

            {/* File list */}
            {loading ? (
                <View style={s.centered}>
                    <ActivityIndicator size="large" color={theme.accent} />
                </View>
            ) : (
                <FlatList
                    data={filtered}
                    keyExtractor={(item) => item.path}
                    renderItem={({ item }) => (
                        <FileItem
                            entry={item}
                            onPress={() => handleOpenFolder(item)}
                            onDelete={() => handleDelete(item)}
                        />
                    )}
                    ListEmptyComponent={
                        <View style={s.emptyContainer}>
                            <View style={[s.emptyIconWrap, { backgroundColor: theme.bgInput }]}>
                                <Ionicons
                                    name={searchQuery.length > 0 ? 'search-outline' : 'folder-open-outline'}
                                    size={36}
                                    color={theme.textTertiary}
                                />
                            </View>
                            <Text style={[s.emptyTitle, { color: theme.textSecondary }]}>
                                {searchQuery.length > 0 ? 'No results found' : 'This folder is empty'}
                            </Text>
                            <Text style={[s.emptySubtitle, { color: theme.textTertiary }]}>
                                {searchQuery.length > 0
                                    ? 'Try a different search term'
                                    : 'Tap + to create a new folder'}
                            </Text>
                        </View>
                    }
                    contentContainerStyle={[
                        s.listContent,
                        filtered.length === 0 && s.listContentEmpty,
                        { paddingBottom: insets.bottom + 80 },
                    ]}
                    showsVerticalScrollIndicator={false}
                />
            )}

            {/* FAB */}
            <Pressable
                style={[s.fab, { backgroundColor: theme.accent, bottom: insets.bottom + 20 }]}
                onPress={() => setModalVisible(true)}
            >
                <Ionicons name="add" size={28} color="#fff" />
            </Pressable>

            {/* Create Folder Modal */}
            <CreateFolderModal
                visible={modalVisible}
                onClose={() => setModalVisible(false)}
                onCreate={handleCreateFolder}
            />
        </SafeAreaView>
    );
}

const s = StyleSheet.create({
    safe: { flex: 1 },

    header: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        paddingHorizontal: 16,
        paddingTop: 12,
        paddingBottom: 12,
        borderBottomWidth: 0.5,
    },
    backBtn: { marginRight: 4 },
    headerTitle: { flex: 1, fontSize: 24, fontWeight: '700', letterSpacing: -0.3 },
    breadcrumb: { fontSize: 11, fontWeight: '500' },

    searchRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        borderRadius: 14,
        borderWidth: 1,
        paddingHorizontal: 14,
        paddingVertical: 11,
        marginHorizontal: 16,
        marginVertical: 10,
    },
    searchInput: { flex: 1, fontSize: 14, padding: 0 },

    centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },

    listContent: { paddingTop: 4 },
    listContentEmpty: { flex: 1 },

    emptyContainer: {
        flex: 1, alignItems: 'center', justifyContent: 'center',
        gap: 12, paddingHorizontal: 32,
    },
    emptyIconWrap: {
        width: 72, height: 72, borderRadius: 20,
        alignItems: 'center', justifyContent: 'center', marginBottom: 4,
    },
    emptyTitle: { fontSize: 15, fontWeight: '600' },
    emptySubtitle: { fontSize: 13, textAlign: 'center', lineHeight: 20 },

    fab: {
        position: 'absolute',
        right: 20,
        width: 54, height: 54, borderRadius: 27,
        alignItems: 'center', justifyContent: 'center',
        shadowColor: '#000',
        shadowOpacity: 0.2,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 4 },
        elevation: 6,
    },

    modalOverlay: {
        flex: 1,
        justifyContent: 'flex-end',
    },
    modalBackdrop: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.45)',
    },
    modalSheet: {
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        paddingTop: 12,
        paddingHorizontal: 20,
        gap: 16,
    },
    sheetHandle: {
        width: 36, height: 4, borderRadius: 2,
        alignSelf: 'center', marginBottom: 4,
    },
    modalHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    modalIconWrap: {
        width: 42, height: 42, borderRadius: 12,
        alignItems: 'center', justifyContent: 'center',
    },
    modalTitle: { fontSize: 16, fontWeight: '700' },
    modalSubtitle: { fontSize: 12, marginTop: 1 },

    inputWrap: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        borderRadius: 14,
        borderWidth: 1,
        paddingHorizontal: 14,
        paddingVertical: 13,
    },
    modalInput: { flex: 1, fontSize: 15, padding: 0 },

    modalActions: {
        flexDirection: 'row',
        gap: 10,
    },
    modalBtn: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        paddingVertical: 14,
        borderRadius: 14,
    },
    modalBtnCancel: {
        borderWidth: 1,
    },
    modalBtnCreate: {},
    modalBtnText: { fontSize: 15, fontWeight: '600' },
});