export interface Snippet {
    id: number;
    title: string;
    code: string;
    language: Language;
    tags: string;
    favorite: boolean;
    createdAt: string;
    updatedAt: string;
}

export interface SnippetFile {
    id: number;
    snippetId: number;
    name: string;
    path: string;
    type: "image" | "file" | "screenshot";
    createdAt: string;
}

export interface AIHistory {
    id: number;
    snippetId: number;
    promptType: "explain" | "summarize" | "improve" | "chat";
    response: string;
    createdAt: string;
}

export interface AIResponse {
    id: number;
    snippetId: number;
    type: "explain" | "summarize" | "improve" | "chat";
    content: string;
    createdAt: string;
}

export interface SnippetFormData {
    title: string;
    code: string;
    language: string;
    tags: string[];
}

export interface FilterState {
    search: string;
    language: string | null;
    tag: string | null;
    onlyFavorites: boolean;
}

export type PromptType = "explain" | "summarize" | "improve" | "chat";

export const LANGUAGES = [
    "JavaScript",
    "TypeScript",
    "Python",
    "Go",
    "Rust",
    "Java",
    "C++",
    "C",
    "HTML",
    "CSS",
    "SQL",
    "Bash",
    "JSON",
    "Markdown",
    "Other",
] as const;

export type Language = (typeof LANGUAGES)[number];

export const LANGUAGE_COLORS: Record<string, { bg: string; text: string; short: string }> = {
    JavaScript: { bg: "#FFF9C4", text: "#F57F17", short: "JS" },
    TypeScript: { bg: "#E3F2FD", text: "#1565C0", short: "TS" },
    Python: { bg: "#E8F5E9", text: "#2E7D32", short: "PY" },
    Go: { bg: "#E0F7FA", text: "#00695C", short: "GO" },
    Rust: { bg: "#FBE9E7", text: "#BF360C", short: "RS" },
    Java: { bg: "#FFF3E0", text: "#E65100", short: "JV" },
    "C++": { bg: "#EDE7F6", text: "#4527A0", short: "C++" },
    C: { bg: "#E8EAF6", text: "#283593", short: "C" },
    HTML: { bg: "#FCE4EC", text: "#880E4F", short: "HTM" },
    CSS: { bg: "#E1F5FE", text: "#01579B", short: "CSS" },
    SQL: { bg: "#F3E5F5", text: "#6A1B9A", short: "SQL" },
    Bash: { bg: "#F1F8E9", text: "#33691E", short: "SH" },
    JSON: { bg: "#FFFDE7", text: "#F9A825", short: "JSON" },
    Markdown: { bg: "#ECEFF1", text: "#37474F", short: "MD" },
    Other: { bg: "#F5F5F5", text: "#616161", short: "?" },
};

export const CARD_COLORS = [
    "#FFF9C4", 
    "#E0F2F1", 
    "#E3F2FD", 
    "#FCE4EC", 
    "#F1F8E9", 
    "#FFF3E0", 
    "#F3E5F5", 
    "#E8EAF6", 
] as const;

export function getCardColor(id: number): string {
    return CARD_COLORS[id % CARD_COLORS.length];
}

export function parseTags(tags: string): string[] {
    if (!tags || tags.trim() === "") return [];
    return tags.split(",").map((t) => t.trim()).filter(Boolean);
}

export function stringifyTags(tags: string[]): string {
    return tags.join(",");
}