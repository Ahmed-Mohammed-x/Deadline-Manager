import { NextResponse } from "next/server"
import { ensureDb } from "../../_init/route"
import { get, run } from "@/lib/db"

function nowIso() {
	return new Date().toISOString()
}

export async function PUT(req, ctx) {
	ensureDb()
	const { id } = await ctx.params
	const assignmentId = Number(id)
	if (!Number.isFinite(assignmentId)) return NextResponse.json({ error: "Bad id" }, { status: 400 })

	const existing = await get(`SELECT * FROM assignments WHERE id = ?`, [assignmentId])
	if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 })

	const body = await req.json()

	const title = typeof body.title === "string" ? body.title.trim() : existing.title
	const dueDate = typeof body.dueDate === "string" ? body.dueDate.trim() : existing.dueDate
	const totalHours = Number.isFinite(Number(body.totalHours)) ? Number(body.totalHours) : existing.totalHours
	const remainingHours = Number.isFinite(Number(body.remainingHours))
		? Number(body.remainingHours)
		: existing.remainingHours
	const priority = Number.isFinite(Number(body.priority)) ? Number(body.priority) : existing.priority
	const status = typeof body.status === "string" ? body.status : existing.status

	await run(
		`
    UPDATE assignments
    SET title = ?, dueDate = ?, totalHours = ?, remainingHours = ?, priority = ?, status = ?, updatedAt = ?
    WHERE id = ?
    `,
		[title, dueDate, totalHours, remainingHours, priority, status, nowIso(), assignmentId],
	)

	return NextResponse.json({ ok: true })
}

export async function DELETE(_req, ctx) {
	ensureDb()
	const { id } = await ctx.params
	const assignmentId = Number(id)
	if (!Number.isFinite(assignmentId)) return NextResponse.json({ error: "Bad id" }, { status: 400 })

	await run(`DELETE FROM assignments WHERE id = ?`, [assignmentId])
	return NextResponse.json({ ok: true })
}