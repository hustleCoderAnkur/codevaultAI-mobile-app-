import * as FileSystem from 'expo-file-system/legacy';

export interface FileEntry {
    name: string;
    path: string;
    isDirectory: boolean;
    size?: number;
    modifiedAt: string;
    childCount?: number;
}

const ROOT = `${FileSystem.documentDirectory}codevault/`;

export const filesystemService = {
    async ensureRoot(): Promise<void> {
        const info = await FileSystem.getInfoAsync(ROOT);
        if (!info.exists) {
            await FileSystem.makeDirectoryAsync(ROOT, { intermediates: true });
        }
    },

    resolvePath(relative: string | null): string {
        if (!relative || relative === '') return ROOT;
        return relative.startsWith('file://') ? relative : `${ROOT}${relative}/`;
    },

    async listDirectory(relativePath: string | null): Promise<FileEntry[]> {
        await this.ensureRoot();
        const dir = this.resolvePath(relativePath);

        const names = await FileSystem.readDirectoryAsync(dir);
        const entries: FileEntry[] = await Promise.all(
            names.map(async (name) => {
                const full = `${dir}${name}`;
                const info = await FileSystem.getInfoAsync(full);
                const isDirectory = info.isDirectory ?? false;

                let childCount: number | undefined;
                if (isDirectory) {
                    try {
                        const children = await FileSystem.readDirectoryAsync(full);
                        childCount = children.length;
                    } catch {
                        childCount = 0;
                    }
                }

                return {
                    name,
                    path: full,
                    isDirectory,
                    size: (info as any).size,
                    modifiedAt: (info as any).modificationTime
                        ? new Date((info as any).modificationTime * 1000).toISOString()
                        : new Date().toISOString(),
                    childCount,
                };
            })
        );

        return entries.sort((a, b) => {
            if (a.isDirectory !== b.isDirectory) return a.isDirectory ? -1 : 1;
            return a.name.localeCompare(b.name);
        });
    },

    async createDirectory(
        parentRelative: string | null,
        name: string
    ): Promise<void> {
        const parent = this.resolvePath(parentRelative);
        const newDir = `${parent}${name}/`;
        await FileSystem.makeDirectoryAsync(newDir, { intermediates: true });
    },

    async writeFile(path: string, content: string): Promise<void> {
        await FileSystem.writeAsStringAsync(path, content, {
            encoding: FileSystem.EncodingType.UTF8,
        });
    },

    async readFile(path: string): Promise<string> {
        return FileSystem.readAsStringAsync(path, {
            encoding: FileSystem.EncodingType.UTF8,
        });
    },

    async deleteEntry(path: string): Promise<void> {
        await FileSystem.deleteAsync(path, { idempotent: true });
    },

    async importFile(sourceUri: string, destName: string): Promise<string> {
        await this.ensureRoot();
        const dest = `${ROOT}${destName}`;
        await FileSystem.copyAsync({ from: sourceUri, to: dest });
        return dest;
    },

    getFullPath(relativeName: string): string {
        return `${ROOT}${relativeName}`;
    },
};