import * as SQLite from "expo-sqlite";

let db: SQLite.SQLiteDatabase | null = null;

export function getDB(): SQLite.SQLiteDatabase {
    if (!db) {
        db = SQLite.openDatabaseSync("codevault.db");
    }
    return db;
}

export function initDB(): void {
    const database = getDB();

    database.execSync("PRAGMA journal_mode = WAL;");

    database.execSync(`
    CREATE TABLE IF NOT EXISTS snippets (
      id        INTEGER PRIMARY KEY AUTOINCREMENT,
      title     TEXT    NOT NULL,
      code      TEXT    NOT NULL,
      language  TEXT    NOT NULL,
      tags      TEXT    DEFAULT '',
      favorite  INTEGER DEFAULT 0,
      createdAt TEXT    NOT NULL,
      updatedAt TEXT    NOT NULL
    );
  `);

    database.execSync(`
    CREATE TABLE IF NOT EXISTS files (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      snippetId  INTEGER NOT NULL,
      name       TEXT    NOT NULL,
      path       TEXT    NOT NULL,
      type       TEXT    NOT NULL,
      createdAt  TEXT    NOT NULL,
      FOREIGN KEY (snippetId) REFERENCES snippets(id) ON DELETE CASCADE
    );
  `);

    database.execSync(`
    CREATE TABLE IF NOT EXISTS ai_history (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      snippetId  INTEGER NOT NULL,
      promptType TEXT    NOT NULL,
      response   TEXT    NOT NULL,
      createdAt  TEXT    NOT NULL,
      FOREIGN KEY (snippetId) REFERENCES snippets(id) ON DELETE CASCADE
    );
  `);

    database.execSync("PRAGMA foreign_keys = ON;");

    console.log("CodeVault DB initialized");
}

export function closeDB(): void {
    if (db) {
        db.closeSync();
        db = null;
    }
}