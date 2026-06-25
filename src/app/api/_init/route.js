import { initDb } from "@/lib/db"
// Ensure the database is inistialized
let initialized = false

export function ensureDb() {
	if (!initialized) {
		initDb()
		initialized = true
	}
}