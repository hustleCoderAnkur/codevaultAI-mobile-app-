import AsyncStorage from '@react-native-async-storage/async-storage';

const KEYS = {
    SETTINGS: 'codevault:settings',
    ONBOARDING: 'codevault:onboarding_done',
    LAST_SEARCH: 'codevault:last_search',
    RECENT_TAGS: 'codevault:recent_tags',
} as const;

export interface AppSettings {
    darkMode: boolean;
    accentColor: string;
    aiProvider: 'openai' | 'anthropic' | 'gemini';
    apiKey: string;
}

const DEFAULT_SETTINGS: AppSettings = {
    darkMode: false,
    accentColor: '#34A853',
    aiProvider: 'openai',
    apiKey: '',
};

export const storageService = {

    async getSettings(): Promise<AppSettings> {
        try {
            const raw = await AsyncStorage.getItem(KEYS.SETTINGS);
            if (!raw) return { ...DEFAULT_SETTINGS };
            return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
        } catch {
            return { ...DEFAULT_SETTINGS };
        }
    },

    async saveSettings(settings: Partial<AppSettings>): Promise<void> {
        try {
            const current = await this.getSettings();
            const merged = { ...current, ...settings };
            await AsyncStorage.setItem(KEYS.SETTINGS, JSON.stringify(merged));
        } catch (e) {
            console.error('[Storage] Failed to save settings', e);
        }
    },


    async isOnboardingDone(): Promise<boolean> {
        try {
            const val = await AsyncStorage.getItem(KEYS.ONBOARDING);
            return val === 'true';
        } catch {
            return false;
        }
    },

    async markOnboardingDone(): Promise<void> {
        await AsyncStorage.setItem(KEYS.ONBOARDING, 'true');
    },


    async getLastSearch(): Promise<string> {
        try {
            return (await AsyncStorage.getItem(KEYS.LAST_SEARCH)) ?? '';
        } catch {
            return '';
        }
    },

    async saveLastSearch(query: string): Promise<void> {
        await AsyncStorage.setItem(KEYS.LAST_SEARCH, query);
    },


    async getRecentTags(): Promise<string[]> {
        try {
            const raw = await AsyncStorage.getItem(KEYS.RECENT_TAGS);
            return raw ? JSON.parse(raw) : [];
        } catch {
            return [];
        }
    },

    async addRecentTag(tag: string): Promise<void> {
        try {
            const existing = await this.getRecentTags();
            const updated = [tag, ...existing.filter((t) => t !== tag)].slice(0, 20);
            await AsyncStorage.setItem(KEYS.RECENT_TAGS, JSON.stringify(updated));
        } catch {
            // silently fail
        }
    },


    async clearAll(): Promise<void> {
        await AsyncStorage.multiRemove(Object.values(KEYS));
    },
};