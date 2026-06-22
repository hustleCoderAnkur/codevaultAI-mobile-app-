import { useEffect, useState } from 'react';
import { Stack } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ThemeContext, lightTheme, darkTheme } from '../theme';

export default function RootLayout() {
    const [isDark, setIsDark] = useState(false);
    const [ready, setReady] = useState(false);

    useEffect(() => {
        AsyncStorage.getItem('codevault:dark_mode').then((val) => {
            if (val === 'true') setIsDark(true);
            setReady(true);
        });
    }, []);

    const toggleTheme = async () => {
        const next = !isDark;
        setIsDark(next);
        await AsyncStorage.setItem('codevault:dark_mode', String(next));
    };

    if (!ready) return null;

    return (
        <ThemeContext.Provider
            value={{
                theme: isDark ? darkTheme : lightTheme,
                isDark,
                toggleTheme,
            }}
        >
            <Stack screenOptions={{ headerShown: false }}>
                <Stack.Screen name="(tabs)" />
                <Stack.Screen name="snippet/create" />
                <Stack.Screen name="snippet/[id]" />
                <Stack.Screen name="snippet/edit" />
            </Stack>
        </ThemeContext.Provider>
    );
}