import { SQLiteDatabase } from 'expo-sqlite';

export interface Migration {
    version: number;
    up: (db: SQLiteDatabase) => Promise<void>;
}

export const migrations: Migration[] = [
    {
        version: 1,
        up: async (db) => {
            await db.execAsync(`
        CREATE TABLE IF NOT EXISTS snippets (
          id TEXT PRIMARY KEY NOT NULL,
          title TEXT NOT NULL,
          language TEXT NOT NULL DEFAULT 'javascript',
          code TEXT NOT NULL DEFAULT '',
          tags TEXT NOT NULL DEFAULT '[]',
          is_favorite INTEGER NOT NULL DEFAULT 0,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_snippets_language ON snippets(language);
        CREATE INDEX IF NOT EXISTS idx_snippets_favorite ON snippets(is_favorite);
        CREATE INDEX IF NOT EXISTS idx_snippets_updated ON snippets(updated_at DESC);
      `);
        },
    },
    {
        version: 2,
        up: async (db) => {
            // Add ai_responses table
            await db.execAsync(`
        CREATE TABLE IF NOT EXISTS ai_responses (
          id TEXT PRIMARY KEY NOT NULL,
          snippet_id TEXT NOT NULL,
          type TEXT NOT NULL,
          content TEXT NOT NULL,
          created_at TEXT NOT NULL,
          FOREIGN KEY (snippet_id) REFERENCES snippets(id) ON DELETE CASCADE
        );

        CREATE INDEX IF NOT EXISTS idx_ai_responses_snippet ON ai_responses(snippet_id);
      `);
        },
    },
    {
        version: 3,
        up: async (db) => {
            // Add attached_files column to snippets
            await db.execAsync(`
        ALTER TABLE snippets ADD COLUMN attached_files TEXT NOT NULL DEFAULT '[]';
      `);
        },
    },
];

/** Apply any pending migrations in order. */
export async function runMigrations(db: SQLiteDatabase): Promise<void> {
    // Ensure the meta table exists
    await db.execAsync(`
    CREATE TABLE IF NOT EXISTS _migrations (
      version INTEGER PRIMARY KEY NOT NULL,
      applied_at TEXT NOT NULL
    );
  `);

    const rows = await db.getAllAsync<{ version: number }>(
        'SELECT version FROM _migrations ORDER BY version ASC'
    );
    const applied = new Set(rows.map((r) => r.version));

    for (const migration of migrations) {
        if (applied.has(migration.version)) continue;

        console.log(`[DB] Running migration v${migration.version}`);
        await migration.up(db);
        await db.runAsync(
            'INSERT INTO _migrations (version, applied_at) VALUES (?, ?)',
            [migration.version, new Date().toISOString()]
        );
    }
}