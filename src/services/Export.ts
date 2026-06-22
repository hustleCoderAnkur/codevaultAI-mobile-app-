import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { Snippet } from '../types';

const EXPORT_DIR = `${FileSystem.documentDirectory}codevault/Exports/`;

function extensionForLanguage(lang: string): string {
    const map: Record<string, string> = {
        javascript: 'js',
        typescript: 'ts',
        python: 'py',
        go: 'go',
        rust: 'rs',
        java: 'java',
        cpp: 'cpp',
        c: 'c',
        swift: 'swift',
        kotlin: 'kt',
        ruby: 'rb',
        php: 'php',
        css: 'css',
        html: 'html',
        sql: 'sql',
        bash: 'sh',
        dart: 'dart',
    };
    return map[lang.toLowerCase()] ?? 'txt';
}

function sanitizeFileName(name: string): string {
    return name
        .toLowerCase()
        .replace(/\s+/g, '-')
        .replace(/[^a-z0-9\-_.]/g, '')
        .slice(0, 60);
}

export const exportService = {
    async ensureExportDir(): Promise<void> {
        const info = await FileSystem.getInfoAsync(EXPORT_DIR);
        if (!info.exists) {
            await FileSystem.makeDirectoryAsync(EXPORT_DIR, { intermediates: true });
        }
    },

    async exportSnippet(snippet: Snippet, format: 'code' | 'json' = 'code'): Promise<void> {
        await this.ensureExportDir();

        let content: string;
        let ext: string;

        if (format === 'json') {
            content = JSON.stringify(snippet, null, 2);
            ext = 'json';
        } else {
            content = snippet.code;
            ext = extensionForLanguage(snippet.language);
        }

        const fileName = `${sanitizeFileName(snippet.title)}.${ext}`;
        const filePath = `${EXPORT_DIR}${fileName}`;

        await FileSystem.writeAsStringAsync(filePath, content, {
            encoding: FileSystem.EncodingType.UTF8,
        });

        if (await Sharing.isAvailableAsync()) {
            await Sharing.shareAsync(filePath, {
                mimeType: format === 'json' ? 'application/json' : 'text/plain',
                dialogTitle: `Export: ${snippet.title}`,
            });
        }
    },

    async exportAllAsZip(snippets: Snippet[]): Promise<void> {
        await this.ensureExportDir();

        const timestamp = new Date().toISOString().split('T')[0];
        const fileName = `codevault-export-${timestamp}.json`;
        const filePath = `${EXPORT_DIR}${fileName}`;

        const payload = {
            exportedAt: new Date().toISOString(),
            version: '1.0.0',
            count: snippets.length,
            snippets,
        };

        await FileSystem.writeAsStringAsync(filePath, JSON.stringify(payload, null, 2), {
            encoding: FileSystem.EncodingType.UTF8,
        });

        if (await Sharing.isAvailableAsync()) {
            await Sharing.shareAsync(filePath, {
                mimeType: 'application/json',
                dialogTitle: 'Export All Snippets',
            });
        }
    },

    async importFromJson(fileUri: string): Promise<Snippet[]> {
        const raw = await FileSystem.readAsStringAsync(fileUri, {
            encoding: FileSystem.EncodingType.UTF8,
        });
        const parsed = JSON.parse(raw);

        const snippets: Snippet[] = Array.isArray(parsed) ? parsed : parsed.snippets ?? [];

        if (!Array.isArray(snippets)) {
            throw new Error('Invalid backup file format');
        }

        return snippets;
    },

    async listExports(): Promise<string[]> {
        await this.ensureExportDir();
        return FileSystem.readDirectoryAsync(EXPORT_DIR);
    },
};