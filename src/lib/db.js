import sqlite3 from "sqlite3"
import path from "path"

sqlite3.verbose()

// Creates/uses a local DB file in the project root
const dbPath = path.join(process.cwd(), "deadline-manager.sqlite")
export const db = new sqlite3.Database(dbPath)

export function initDb() {
	db.serialize(() => {
		db.run(`
      CREATE TABLE IF NOT EXISTS settings (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        hoursPerDay INTEGER NOT NULL
      )
    `)

		// Add lastSimDate column if missing (safe no-op if it already exists)
		db.run(`ALTER TABLE settings ADD COLUMN lastSimDate TEXT`, () => {})

		db.run(`
      CREATE TABLE IF NOT EXISTS assignments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        dueDate TEXT NOT NULL,             -- ISO date: YYYY-MM-DD
        totalHours INTEGER NOT NULL,
        remainingHours INTEGER NOT NULL,
        priority INTEGER NOT NULL,         -- 1..5
        status TEXT NOT NULL,              -- not_started|in_progress|done|delayed
        createdAt TEXT NOT NULL,
        updatedAt TEXT NOT NULL
      )
    `)

		// Ensure exactly one settings row exists
		db.run(`
      INSERT OR IGNORE INTO settings (id, hoursPerDay)
      VALUES (1, 3)
    `)
	})
}

export function run(sql, params = []) {
	return new Promise((resolve, reject) => {
		db.run(sql, params, err => (err ? reject(err) : resolve()))
	})
}

export function all(sql, params = []) {
	return new Promise((resolve, reject) => {
		db.all(sql, params, (err, rows) => (err ? reject(err) : resolve(rows)))
	})
}

export function get(sql, params = []) {
	return new Promise((resolve, reject) => {
		db.get(sql, params, (err, row) => (err ? reject(err) : resolve(row)))
	})
}