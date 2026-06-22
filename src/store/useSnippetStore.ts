import { create } from "zustand";
import {
    Snippet,
    SnippetFile,
    AIHistory,
    SnippetFormData,
    FilterState,
    PromptType,
    parseTags,
} from "../types";

import {
    getAllSnippets,
    getRecentSnippets,
    getFavoriteSnippets,
    getSnippetById,
    createSnippet,
    updateSnippet,
    deleteSnippet,
    toggleFavorite,
    getLanguageStats,
    getSnippetCount,
    getFilesBySnippetId,
    attachFile,
    deleteFile,
    getAIHistory,
    saveAIResponse,
    getLatestAIResponse,
    clearAIHistory,
    LanguageStat,
    deleteAllSnippets
} from "../database/snippets";

interface SnippetStore {
    snippets: Snippet[];
    recentSnippets: Snippet[];
    favoriteSnippets: Snippet[];
    selectedSnippet: Snippet | null;
    selectedSnippetFiles: SnippetFile[];
    aiHistory: AIHistory[];
    languageStats: LanguageStat[];
    totalCount: number;
    filter: FilterState;
    isLoading: boolean;
    error: string | null;
    loadSnippets: () => void;
    loadRecentSnippets: () => void;
    loadFavoriteSnippets: () => void;
    loadSnippetById: (id: number) => void;
    addSnippet: (form: SnippetFormData) => number;
    editSnippet: (id: number, form: SnippetFormData) => void;
    removeSnippet: (id: number) => void;
    starSnippet: (id: number) => void;
    setSearch: (search: string) => void;
    setLanguageFilter: (language: string | null) => void;
    setTagFilter: (tag: string | null) => void;
    toggleFavoritesFilter: () => void;
    resetFilters: () => void;
    loadFiles: (snippetId: number) => void;
    addFile: (
        snippetId: number,
        name: string,
        path: string,
        type: SnippetFile["type"]
    ) => void;
    removeFile: (fileId: number, snippetId: number) => void;
    loadAIHistory: (snippetId: number) => void;
    recordAIResponse: (
        snippetId: number,
        promptType: PromptType,
        response: string
    ) => void;
    wipeAIHistory: (snippetId: number) => void;
    loadStats: () => void;
    clearError: () => void;
    clearSelectedSnippet: () => void;
}

const DEFAULT_FILTER: FilterState = {
    search: "",
    language: null,
    tag: null,
    onlyFavorites: false,
};

export const useSnippetStore = create<SnippetStore>((set, get) => ({
    snippets: [],
    recentSnippets: [],
    favoriteSnippets: [],
    selectedSnippet: null,
    selectedSnippetFiles: [],
    aiHistory: [],
    languageStats: [],
    totalCount: 0,
    filter: DEFAULT_FILTER,
    isLoading: false,
    error: null,

    loadSnippets: () => {
        try {
            set({ isLoading: true, error: null });
            const filter = get().filter;
            const snippets = getAllSnippets(filter);
            set({ snippets, isLoading: false });
        } catch (e) {
            set({ error: "Snippets load nahi hue", isLoading: false });
        }
    },

    loadRecentSnippets: () => {
        try {
            const recentSnippets = getRecentSnippets(6);
            set({ recentSnippets });
        } catch (e) {
            set({ error: "Recent snippets load nahi hue" });
        }
    },

    loadFavoriteSnippets: () => {
        try {
            const favoriteSnippets = getFavoriteSnippets();
            set({ favoriteSnippets });
        } catch (e) {
            set({ error: "Favorites load nahi hue" });
        }
    },

    loadSnippetById: (id: number) => {
        try {
            set({ isLoading: true, error: null });
            const selectedSnippet = getSnippetById(id);
            if (!selectedSnippet) {
                set({ error: "Snippet nahi mila", isLoading: false });
                return;
            }
            set({ selectedSnippet, isLoading: false });
            get().loadFiles(id);
            get().loadAIHistory(id);
        } catch (e) {
            set({ error: "Snippet load nahi hua", isLoading: false });
        }
    },

    addSnippet: (form: SnippetFormData): number => {
        try {
            const newId = createSnippet(form);

            get().loadRecentSnippets();
            get().loadSnippets();
            get().loadStats();

            return newId;
        } catch (e) {
            set({ error: "Snippet save nahi hua" });
            return -1;
        }
    },

    editSnippet: (id: number, form: SnippetFormData) => {
        try {
            updateSnippet(id, form);

            const current = get().selectedSnippet;
            if (current?.id === id) {
                get().loadSnippetById(id);
            }

            get().loadRecentSnippets();
            get().loadSnippets();
        } catch (e) {
            set({ error: "Snippet update nahi hua" });
        }
    },

    removeSnippet: (id: number) => {
        try {
            deleteSnippet(id);

            set((state) => ({
                snippets: state.snippets.filter((s) => s.id !== id),
                recentSnippets: state.recentSnippets.filter((s) => s.id !== id),
                favoriteSnippets: state.favoriteSnippets.filter((s) => s.id !== id),
                selectedSnippet:
                    state.selectedSnippet?.id === id ? null : state.selectedSnippet,
            }));

            get().loadStats();
        } catch (e) {
            set({ error: "Snippet delete nahi hua" });
        }
    },

    starSnippet: (id: number) => {
        try {
            toggleFavorite(id);

            const flipFav = (s: Snippet): Snippet =>
                s.id === id ? { ...s, favorite: !s.favorite } : s;

            set((state) => ({
                snippets: state.snippets.map(flipFav),
                recentSnippets: state.recentSnippets.map(flipFav),
                favoriteSnippets: state.favoriteSnippets.map(flipFav),
                selectedSnippet:
                    state.selectedSnippet?.id === id
                        ? flipFav(state.selectedSnippet)
                        : state.selectedSnippet,
            }));

            get().loadFavoriteSnippets();
        } catch (e) {
            set({ error: "Favorite update nahi hua" });
        }
    },

    setSearch: (search: string) => {
        set((state) => ({ filter: { ...state.filter, search } }));
        // Filter change hote hi reload karo
        get().loadSnippets();
    },

    setLanguageFilter: (language: string | null) => {
        set((state) => ({ filter: { ...state.filter, language } }));
        get().loadSnippets();
    },

    setTagFilter: (tag: string | null) => {
        set((state) => ({ filter: { ...state.filter, tag } }));
        get().loadSnippets();
    },

    toggleFavoritesFilter: () => {
        set((state) => ({
            filter: {
                ...state.filter,
                onlyFavorites: !state.filter.onlyFavorites,
            },
        }));
        get().loadSnippets();
    },

    resetFilters: () => {
        set({ filter: DEFAULT_FILTER });
        get().loadSnippets();
    },

    loadFiles: (snippetId: number) => {
        try {
            const selectedSnippetFiles = getFilesBySnippetId(snippetId);
            set({ selectedSnippetFiles });
        } catch (e) {
            set({ error: "Files load nahi hue" });
        }
    },

    addFile: (
        snippetId: number,
        name: string,
        path: string,
        type: SnippetFile["type"]
    ) => {
        try {
            attachFile(snippetId, name, path, type);
            get().loadFiles(snippetId);
        } catch (e) {
            set({ error: "File attach nahi hui" });
        }
    },

    removeFile: (fileId: number, snippetId: number) => {
        try {
            deleteFile(fileId);
            set((state) => ({
                selectedSnippetFiles: state.selectedSnippetFiles.filter(
                    (f) => f.id !== fileId
                ),
            }));
        } catch (e) {
            set({ error: "File delete nahi hui" });
        }
    },

    loadAIHistory: (snippetId: number) => {
        try {
            const aiHistory = getAIHistory(snippetId);
            set({ aiHistory });
        } catch (e) {
            set({ error: "AI history load nahi hui" });
        }
    },

    recordAIResponse: (
        snippetId: number,
        promptType: PromptType,
        response: string
    ) => {
        try {
            saveAIResponse(snippetId, promptType, response);
            get().loadAIHistory(snippetId);
        } catch (e) {
            set({ error: "AI response save nahi hua" });
        }
    },

    wipeAIHistory: (snippetId: number) => {
        try {
            clearAIHistory(snippetId);
            set({ aiHistory: [] });
        } catch (e) {
            set({ error: "AI history clear nahi hui" });
        }
    },

    loadStats: () => {
        try {
            const languageStats = getLanguageStats();
            const totalCount = getSnippetCount();
            set({ languageStats, totalCount });
        } catch (e) {
            set({ error: "Stats load nahi hue" });
        }
    },
    clearError: () => set({ error: null }),

    clearAll: () => {
        deleteAllSnippets();

        set({
            snippets: [],
            recentSnippets: [],
            favoriteSnippets: [],
            selectedSnippet: null,
            selectedSnippetFiles: [],
            aiHistory: [],
            languageStats: [],
            totalCount: 0,
            error: null,
        });
    },

    clearSelectedSnippet: () =>
        set({
            selectedSnippet: null,
            selectedSnippetFiles: [],
            aiHistory: [],
        }),
}));

export const useSnippets = () => useSnippetStore((s) => s.snippets);
export const useRecentSnippets = () => useSnippetStore((s) => s.recentSnippets);
export const useFilter = () => useSnippetStore((s) => s.filter);
export const useFavoriteSnippets = () => useSnippetStore((s) => s.favoriteSnippets);
export const useSelectedSnippet = () => useSnippetStore((s) => s.selectedSnippet);
export const useSelectedFiles = () => useSnippetStore((s) => s.selectedSnippetFiles);
export const useAIHistory = () => useSnippetStore((s) => s.aiHistory);
export const useLanguageStats = () => useSnippetStore((s) => s.languageStats);
export const useTotalCount = () => useSnippetStore((s) => s.totalCount);
export const useIsLoading = () => useSnippetStore((s) => s.isLoading);
export const useStoreError = () => useSnippetStore((s) => s.error);