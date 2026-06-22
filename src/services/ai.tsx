import { storageService } from './storage';

export type AIAction = 'explain' | 'summarize' | 'improve' | 'chat';

export interface AIRequest {
    code: string;
    language: string;
    action: AIAction;
    userPrompt?: string;
    conversationHistory?: { role: 'user' | 'assistant'; content: string }[];
}

export interface AIResult {
    content: string;
    model: string;
    tokensUsed?: number;
}

const SYSTEM_PROMPT = `You are an expert code assistant embedded in CodeVault AI, a personal code snippet manager. Be concise, precise, and helpful. Format your responses in plain text without Markdown unless it significantly helps readability.`;

function buildUserPrompt(req: AIRequest): string {
    const langLabel = req.language.charAt(0).toUpperCase() + req.language.slice(1);

    switch (req.action) {
        case 'explain':
            return `Explain this ${langLabel} code clearly and concisely for a developer:\n\n\`\`\`${req.language}\n${req.code}\n\`\`\``;

        case 'summarize':
            return `Summarize what this ${langLabel} code does in 2-3 sentences:\n\n\`\`\`${req.language}\n${req.code}\n\`\`\``;

        case 'improve':
            return `Suggest concrete improvements for this ${langLabel} code. List the top 3 suggestions with brief explanations:\n\n\`\`\`${req.language}\n${req.code}\n\`\`\``;

        case 'chat':
            return req.userPrompt ?? '';

        default:
            return req.userPrompt ?? '';
    }
}

async function callOpenAI(
    prompt: string,
    apiKey: string,
    history: AIRequest['conversationHistory']
): Promise<AIResult> {
    const messages = [
        { role: 'system', content: SYSTEM_PROMPT },
        ...(history ?? []),
        { role: 'user', content: prompt },
    ];

    const res = await fetch('https://api.openai.com/v1/cha', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
            model: 'gpt-4o-mini',
            messages,
            max_tokens: 800,
            temperature: 0.3,
        }),
    });

    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err?.error?.message ?? `OpenAI error ${res.status}`);
    }

    const data = await res.json();
    return {
        content: data.choices[0].message.content.trim(),
        model: data.model,
        tokensUsed: data.usage?.total_tokens,
    };
}

async function callAnthropic(
    prompt: string,
    apiKey: string,
    history: AIRequest['conversationHistory']
): Promise<AIResult> {
    const messages = [
        ...(history ?? []),
        { role: 'user', content: prompt },
    ];

    const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'x-api-key': apiKey,
            'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
            model: 'claude-haiku-20240307',
            system: SYSTEM_PROMPT,
            messages,
            max_tokens: 800,
        }),
    });

    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err?.error?.message ?? `Anthropic error ${res.status}`);
    }

    const data = await res.json();
    return {
        content: data.content[0].text.trim(),
        model: data.model,
        tokensUsed: data.usage?.input_tokens + data.usage?.output_tokens,
    };
}

async function callGemini(
    prompt: string,
    apiKey: string,
    history: AIRequest['conversationHistory']
): Promise<AIResult> {
    const contents = [
        ...(history ?? []).map((m) => ({
            role: m.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: m.content }],
        })),
        { role: 'user', parts: [{ text: prompt }] },
    ];

    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;

    const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            contents,
            systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
            generationConfig: { maxOutputTokens: 800, temperature: 0.3 },
        }),
    });

    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err?.error?.message ?? `Gemini error ${res.status}`);
    }

    const data = await res.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
    return {
        content: text.trim(),
        model: 'gemini-1.5-flash',
    };
}

export const aiService = {
    async run(req: AIRequest): Promise<AIResult> {
        const settings = await storageService.getSettings();
        const apiKey = settings?.apiKey ?? '';
        const provider = settings?.aiProvider ?? 'openai';

        if (!apiKey) {
            throw new Error(
                'No API key configured Go to Settings AI Settings to add your key.'
            );
        }

        const prompt = buildUserPrompt(req);

        switch (provider) {
            case 'anthropic':
                return callAnthropic(prompt, apiKey, req.conversationHistory);
            case 'gemini':
                return callGemini(prompt, apiKey, req.conversationHistory);
            case 'openai':
            default:
                return callOpenAI(prompt, apiKey, req.conversationHistory);
        }
    },
};