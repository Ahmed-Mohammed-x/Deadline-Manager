import { NextResponse } from "next/server"
import { ensureDb } from "../_init/route"
import { get, run } from "@/lib/db"

export async function GET() {
	ensureDb()
	const row = await get(`SELECT hoursPerDay FROM settings WHERE id = 1`)
	return NextResponse.json({ hoursPerDay: row?.hoursPerDay ?? 3 })
}

export async function POST(req) {
	ensureDb()
	const body = await req.json().catch(() => ({}))
	const hoursPerDay = Number(body.hoursPerDay ?? 0)

	if (!Number.isFinite(hoursPerDay) || hoursPerDay <= 0 || hoursPerDay > 24) {
		return NextResponse.json({ error: "hoursPerDay must be 1..24" }, { status: 400 })
	}

	await run(`UPDATE settings SET hoursPerDay = ? WHERE id = 1`, [hoursPerDay])
	return NextResponse.json({ ok: true })
}