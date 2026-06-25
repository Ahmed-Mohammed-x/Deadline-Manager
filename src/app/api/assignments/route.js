import { NextResponse } from "next/server"
import { ensureDb } from "../_init/route"
import { all, run } from "@/lib/db"

function nowIso() {
	return new Date().toISOString()
}

export async function GET() {
	ensureDb()
	const rows = await all(`
    SELECT *
    FROM assignments
    ORDER BY dueDate ASC, priority DESC, id DESC
  `)
	return NextResponse.json({ assignments: rows })
}

export async function POST(req) {
	ensureDb()
	const body = await req.json()

	const title = String(body.title ?? "").trim()
	const dueDate = String(body.dueDate ?? "").trim()
	const totalHours = Number(body.totalHours ?? 0)
	const priority = Number(body.priority ?? 3)

	if (!title) return NextResponse.json({ error: "Title required" }, { status: 400 })
	if (!dueDate) return NextResponse.json({ error: "Due date required" }, { status: 400 })
	if (!Number.isFinite(totalHours) || totalHours <= 0) {
		return NextResponse.json({ error: "Total hours must be > 0" }, { status: 400 })
	}

	const ts = nowIso()

	await run(
		`
    INSERT INTO assignments (title, dueDate, totalHours, remainingHours, priority, status, createdAt, updatedAt)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `,
		[title, dueDate, totalHours, totalHours, priority, "not_started", ts, ts],
	)

	return NextResponse.json({ ok: true })
}