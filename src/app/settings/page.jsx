"use client"

import { useEffect, useState } from "react"

export default function Settings() {
	const [hoursPerDay, setHoursPerDay] = useState(3)
	const [loading, setLoading] = useState(true)
	const [message, setMessage] = useState(null)

	async function load() {
		setLoading(true)
		const res = await fetch("/api/settings")
		const json = await res.json()
		setHoursPerDay(Number(json.hoursPerDay ?? 3))
		setLoading(false)
	}

	useEffect(() => {
		load()
	}, [])

	async function save() {
		setMessage(null)
		const res = await fetch("/api/settings", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ hoursPerDay }),
		})
		if (!res.ok) {
			const j = await res.json().catch(() => ({}))
			setMessage(j.error ?? "Save failed")
			return
		}
		setMessage("Saved.")
	}

	return (
		<div className="container">
			<div className="nav">
				<a href="/">Daily</a>
				<a href="/plan/weekly">Weekly</a>
				<a href="/plan/monthly">Monthly</a>
				<a href="/assignments">Assignments</a>
				<a href="/settings">Settings</a>
			</div>

			<div className="card" style={{ marginTop: 16 }}>
				<h2 className="title">Settings</h2>
				<p className="muted">Set how many hours you can study per day.</p>

				{loading ? (
					<p className="muted">Loading…</p>
				) : (
					<div className="row">
						<input
							className="input"
							type="number"
							min={1}
							max={24}
							value={hoursPerDay}
							onChange={e => setHoursPerDay(Number(e.target.value))}
						/>
						<button className="btn" onClick={save}>Save</button>
						{message ? <span className="muted">{message}</span> : null}
					</div>
				)}
			</div>
		</div>
	)
}