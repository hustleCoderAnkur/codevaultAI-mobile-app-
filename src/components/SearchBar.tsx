import React, { useRef } from 'react';
import {
    View,
    TextInput,
    Pressable,
    StyleSheet,
    Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface Props {
    value: string;
    onChangeText: (text: string) => void;
    placeholder?: string;
    onFilterPress?: () => void;
    showFilter?: boolean;
    autoFocus?: boolean;
}

export function SearchBar({
    value,
    onChangeText,
    placeholder = 'Search...',
    onFilterPress,
    showFilter = false,
    autoFocus = false,
}: Props) {
    const inputRef = useRef<TextInput>(null);

    return (
        <View style={styles.container}>
            <View style={styles.searchRow}>
                <Ionicons name="search-outline" size={18} color="#888" />
                <TextInput
                    ref={inputRef}
                    style={styles.input}
                    value={value}
                    onChangeText={onChangeText}
                    placeholder={placeholder}
                    placeholderTextColor="#aaa"
                    returnKeyType="search"
                    autoFocus={autoFocus}
                    clearButtonMode="never"
                    autoCapitalize="none"
                    autoCorrect={false}
                />
                {value.length > 0 ? (
                    <Pressable onPress={() => onChangeText('')}>
                        <Ionicons name="close-circle" size={18} color="#aaa" />
                    </Pressable>
                ) : showFilter ? (
                    <Pressable onPress={onFilterPress}>
                        <Ionicons name="options-outline" size={18} color="#888" />
                    </Pressable>
                ) : null}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        paddingHorizontal: 16,
        paddingVertical: 8,
    },
    searchRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        backgroundColor: '#f1f3f4',
        borderRadius: 24,
        paddingHorizontal: 14,
        paddingVertical: 10,
    },
    input: {
        flex: 1,
        fontSize: 14,
        color: '#202124',
    },
});