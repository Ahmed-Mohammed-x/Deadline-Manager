import { NextResponse } from "next/server"
import { ensureDb } from "../../_init/route"
import { all, get } from "@/lib/db"
import { computeFeasibility } from "@/lib/planner/feasibility"
import { aStarDailyPlan } from "@/lib/planner/astar"
import { rollForwardIfNeeded } from "@/lib/rollForward"

function parseDateOrNull(s) {
	if (typeof s !== "string") return null
	if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null
	return new Date(s + "T00:00:00")
}

export async function POST(req) {
	ensureDb()

	// Make the simulation become “real” across restarts
	await rollForwardIfNeeded()

	const body = await req.json().catch(() => ({}))
	const horizonDays = Number(body.horizonDays ?? 30)

	// ViewDateBar can pass startDate
	const startDateStr = typeof body.startDate === "string" ? body.startDate : null
	const startDate = parseDateOrNull(startDateStr) ?? new Date()

	const settings = await get(`SELECT hoursPerDay FROM settings WHERE id = 1`)
	const hoursPerDay = settings?.hoursPerDay ?? 3

	const assignments = await all(`
    SELECT *
    FROM assignments
    WHERE status != 'done' AND remainingHours > 0
    ORDER BY dueDate ASC, priority DESC
  `)

	const feasibility = computeFeasibility({
		assignments: assignments.map(a => ({
			id: a.id,
			title: a.title,
			dueDate: a.dueDate,
			remainingHours: a.remainingHours,
		})),
		hoursPerDay,
		startDate,
	})

	const plan = aStarDailyPlan({
		assignments: assignments.map(a => ({
			id: a.id,
			title: a.title,
			dueDate: a.dueDate,
			priority: a.priority,
			remainingHours: a.remainingHours,
			status: a.status,
		})),
		startDate,
		horizonDays: Math.max(1, Math.min(365, horizonDays)),
		hoursPerDay,
	})

	return NextResponse.json({
		startDate: startDateStr ?? null,
		hoursPerDay,
		horizonDays,
		feasibility,
		plan,
	})
}