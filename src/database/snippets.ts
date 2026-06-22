import { getDB } from "./db";
import {
    Snippet,
    SnippetFile,
    AIHistory,
    SnippetFormData,
    FilterState,
    PromptType,
    stringifyTags,
} from "../types";

function nowISO(): string {
    return new Date().toISOString();
}

export function getAllSnippets(filter?: Partial<FilterState>): Snippet[] {
    const db = getDB();

    let query = "SELECT * FROM snippets WHERE 1=1";
    const params: (string | number)[] = [];

    if (filter?.search && filter.search.trim() !== "") {
        query += " AND (title LIKE ? OR tags LIKE ?)";
        const term = `%${filter.search.trim()}%`;
        params.push(term, term);
    }

    if (filter?.language) {
        query += " AND language = ?";
        params.push(filter.language);
    }

    if (filter?.tag) {
        query += " AND tags LIKE ?";
        params.push(`%${filter.tag}%`);
    }

    if (filter?.onlyFavorites) {
        query += " AND favorite = 1";
    }

    query += " ORDER BY updatedAt DESC";

    return db.getAllSync<Snippet>(query, params);
}

export function getSnippetById(id: number): Snippet | null {
    const db = getDB();
    const result = db.getFirstSync<Snippet>(
        "SELECT * FROM snippets WHERE id = ?",
        [id]
    );
    return result ?? null;
}

export function getRecentSnippets(limit: number = 6): Snippet[] {
    const db = getDB();
    return db.getAllSync<Snippet>(
        "SELECT * FROM snippets ORDER BY updatedAt DESC LIMIT ?",
        [limit]
    );
}

export function getFavoriteSnippets(): Snippet[] {
    const db = getDB();
    return db.getAllSync<Snippet>(
        "SELECT * FROM snippets WHERE favorite = 1 ORDER BY updatedAt DESC"
    );
}

export function createSnippet(form: SnippetFormData): number {
    const db = getDB();
    const now = nowISO();
    const tagsString = stringifyTags(form.tags);

    const result = db.runSync(
        `INSERT INTO snippets (title, code, language, tags, favorite, createdAt, updatedAt)
     VALUES (?, ?, ?, ?, 0, ?, ?)`,
        [form.title, form.code, form.language, tagsString, now, now]
    );

    return result.lastInsertRowId;
}

export function updateSnippet(id: number, form: SnippetFormData): void {
    const db = getDB();
    const now = nowISO();
    const tagsString = stringifyTags(form.tags);

    db.runSync(
        `UPDATE snippets
     SET title = ?, code = ?, language = ?, tags = ?, updatedAt = ?
     WHERE id = ?`,
        [form.title, form.code, form.language, tagsString, now, id]
    );
}

export function deleteSnippet(id: number): void {
    const db = getDB();
    db.runSync("DELETE FROM snippets WHERE id = ?", [id]);
}

export function toggleFavorite(id: number): void {
    const db = getDB();
    db.runSync(
        "UPDATE snippets SET favorite = CASE WHEN favorite = 1 THEN 0 ELSE 1 END WHERE id = ?",
        [id]
    );
}

export interface LanguageStat {
    language: string;
    count: number;
}

export function getLanguageStats(): LanguageStat[] {
    const db = getDB();
    return db.getAllSync<LanguageStat>(
        `SELECT language, COUNT(*) as count
     FROM snippets
     GROUP BY language
     ORDER BY count DESC`
    );
}

export function getSnippetCount(): number {
    const db = getDB();
    const result = db.getFirstSync<{ total: number }>(
        "SELECT COUNT(*) as total FROM snippets"
    );
    return result?.total ?? 0;
}

export function getFilesBySnippetId(snippetId: number): SnippetFile[] {
    const db = getDB();
    return db.getAllSync<SnippetFile>(
        "SELECT * FROM files WHERE snippetId = ? ORDER BY createdAt DESC",
        [snippetId]
    );
}

export function attachFile(
    snippetId: number,
    name: string,
    path: string,
    type: SnippetFile["type"]
): number {
    const db = getDB();
    const result = db.runSync(
        `INSERT INTO files (snippetId, name, path, type, createdAt)
     VALUES (?, ?, ?, ?, ?)`,
        [snippetId, name, path, type, nowISO()]
    );
    return result.lastInsertRowId;
}

export function deleteFile(fileId: number): void {
    const db = getDB();
    db.runSync("DELETE FROM files WHERE id = ?", [fileId]);
}

export function getAIHistory(snippetId: number): AIHistory[] {
    const db = getDB();
    return db.getAllSync<AIHistory>(
        "SELECT * FROM ai_history WHERE snippetId = ? ORDER BY createdAt DESC",
        [snippetId]
    );
}

export function saveAIResponse(
    snippetId: number,
    promptType: PromptType,
    response: string
): void {
    const db = getDB();
    db.runSync(
        `INSERT INTO ai_history (snippetId, promptType, response, createdAt)
     VALUES (?, ?, ?, ?)`,
        [snippetId, promptType, response, nowISO()]
    );
}

export function getLatestAIResponse(
    snippetId: number,
    promptType: PromptType
): AIHistory | null {
    const db = getDB();
    const result = db.getFirstSync<AIHistory>(
        `SELECT * FROM ai_history
     WHERE snippetId = ? AND promptType = ?
     ORDER BY createdAt DESC
     LIMIT 1`,
        [snippetId, promptType]
    );
    return result ?? null;
}

export function clearAIHistory(snippetId: number): void {
    const db = getDB();
    db.runSync("DELETE FROM ai_history WHERE snippetId = ?", [snippetId]);
}

export function deleteAllSnippets(): void {
    const db = getDB();

    db.runSync("DELETE FROM ai_history");
    db.runSync("DELETE FROM files");
    db.runSync("DELETE FROM snippets");
}