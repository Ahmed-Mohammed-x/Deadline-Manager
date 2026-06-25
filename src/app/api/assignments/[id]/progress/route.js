import { NextResponse } from "next/server"
import { ensureDb } from "../../../_init/route"
import { get, run } from "@/lib/db"

export async function POST(req, ctx) {
	ensureDb()
	const { id } = await ctx.params
	const assignmentId = Number(id)
	if (!Number.isFinite(assignmentId)) return NextResponse.json({ error: "Bad id" }, { status: 400 })

	const existing = await get(`SELECT * FROM assignments WHERE id = ?`, [assignmentId])
	if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 })

	const body = await req.json().catch(() => ({}))
	const deltaHours = Number(body.deltaHours ?? 0)
	const delayed = Boolean(body.delayed ?? false)

	const newRemaining = Math.max(0, existing.remainingHours - Math.max(0, deltaHours))
	const newStatus = newRemaining === 0 ? "done" : delayed ? "delayed" : existing.status

	await run(
		`UPDATE assignments SET remainingHours = ?, status = ?, updatedAt = ? WHERE id = ?`,
		[newRemaining, newStatus, new Date().toISOString(), assignmentId],
	)

	return NextResponse.json({ ok: true, remainingHours: newRemaining, status: newStatus })
}