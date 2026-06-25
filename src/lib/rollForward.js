import { all, get, run } from "@/lib/db"
import { aStarDailyPlan } from "@/lib/planner/astar"

function todayYMD() {
	return new Date().toISOString().slice(0, 10)
}

function parseYMD(s) {
	return new Date(s + "T00:00:00")
}

function toDateOnly(d) {
	return new Date(d.getFullYear(), d.getMonth(), d.getDate())
}

function daysDiff(a, b) {
	const ms = 1000 * 60 * 60 * 24
	return Math.round((toDateOnly(b).getTime() - toDateOnly(a).getTime()) / ms)
}

export async function rollForwardIfNeeded() {
	const today = todayYMD()

	const settings = await get(`SELECT hoursPerDay, lastSimDate FROM settings WHERE id = 1`)
	const hoursPerDay = settings?.hoursPerDay ?? 3
	const lastSimDate = settings?.lastSimDate

	// First run: set baseline and do nothing
	if (!lastSimDate) {
		await run(`UPDATE settings SET lastSimDate = ? WHERE id = 1`, [today])
		return
	}

	const last = parseYMD(lastSimDate)
	const now = parseYMD(today)
	const passed = Math.max(0, daysDiff(last, now))
	if (passed === 0) return

	// Load assignments
	const rows = await all(`
    SELECT *
    FROM assignments
    WHERE status != 'done' AND remainingHours > 0
    ORDER BY dueDate ASC, priority DESC
  `)

	if (rows.length === 0) {
		await run(`UPDATE settings SET lastSimDate = ? WHERE id = 1`, [today])
		return
	}

	// Plan "passed" days starting from lastSimDate
	const plan = aStarDailyPlan({
		assignments: rows.map(a => ({
			id: a.id,
			title: a.title,
			dueDate: a.dueDate,
			priority: a.priority,
			remainingHours: a.remainingHours,
			status: a.status,
		})),
		startDate: last,
		horizonDays: Math.min(60, passed),
		hoursPerDay,
	})

	// Apply planned hours to DB
	for (const day of plan.days ?? []) {
		for (const it of day.items ?? []) {
			const id = Number(it.assignmentId)
			const hrs = Math.max(0, Math.floor(Number(it.hours ?? 0)))
			if (!id || hrs <= 0) continue

			await run(
				`UPDATE assignments
         SET remainingHours = MAX(0, remainingHours - ?),
             updatedAt = ?
         WHERE id = ?`,
				[hrs, new Date().toISOString(), id],
			)
		}
	}

	// Mark complete so they can disappear in queries
	await run(
		`UPDATE assignments
     SET status = 'done', updatedAt = ?
     WHERE remainingHours <= 0 AND status != 'done'`,
		[new Date().toISOString()],
	)

	await run(`UPDATE settings SET lastSimDate = ? WHERE id = 1`, [today])
}