"use client"

import { useEffect, useState } from "react"
import { useSearchParams } from "next/navigation"
import ViewDateBar, { getViewDate } from "./components/ViewDateBar"

function formatDMY(ymd) {
	if (!ymd) return ""
	const [y, m, d] = ymd.split("-")
	return `${d}/${m}/${y}`
}

export default function Home() {
	const searchParams = useSearchParams()
	const viewDate = getViewDate(searchParams)

	const [data, setData] = useState(null)
	const [loading, setLoading] = useState(true)
	const [saving, setSaving] = useState(false)
	const [error, setError] = useState(null)

	async function load() {
		setError(null)
		setLoading(true)
		try {
			const res = await fetch("/api/plan/generate", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ horizonDays: 7, startDate: viewDate }),
			})
			const json = await res.json()
			if (!res.ok) throw new Error(json?.error ?? "Plan failed")
			setData(json)
		} catch (e) {
			setError(String(e.message ?? e))
			setData(null)
		} finally {
			setLoading(false)
		}
	}

	useEffect(() => {
		load()
	}, [viewDate])

	async function acceptIncrease(to) {
		setSaving(true)
		await fetch("/api/settings", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ hoursPerDay: to }),
		})
		await load()
		setSaving(false)
	}

	const day0 = data?.plan?.days?.[0]

	return (
		<div className="container">
			<div className="nav">
				<a href="/">Daily</a>
				<a href="/plan/weekly">Weekly</a>
				<a href="/plan/monthly">Monthly</a>
				<a href="/assignments">Assignments</a>
				<a href="/settings">Settings</a>
			</div>

			<ViewDateBar />

			{error ? <p className="muted">Error: {error}</p> : null}

			{loading ? (
				<p className="muted">Loading…</p>
			) : (
				<>
					<div className="card" style={{ marginTop: 16 }}>
						<h2 className="title">Day ({formatDMY(day0?.date)})</h2>
						<p className="muted">Capacity: {data?.hoursPerDay}h/day</p>

						{!day0 || day0.items.length === 0 ? (
							<p className="muted">No work scheduled.</p>
						) : (
							<ul>
								{day0.items.map((it, idx) => (
									<li key={idx}>
										{it.title} — {it.hours}h
									</li>
								))}
							</ul>
						)}
					</div>

					{data?.feasibility?.warnings?.length ? (
						<div className="card" style={{ marginTop: 16 }}>
							<h3 className="title">Warnings</h3>
							{data.feasibility.warnings.map((w, i) => (
								<p key={i} className="muted">
									<span className="badge">IMPOSSIBLE</span> {w.message}
								</p>
							))}
						</div>
					) : null}

					{data?.feasibility?.suggestions?.length ? (
						<div className="card" style={{ marginTop: 16 }}>
							<h3 className="title">Suggestions</h3>
							{data.feasibility.suggestions.map((s, i) => (
								<div key={i} className="row" style={{ marginTop: 12 }}>
									<span className="muted">{s.message}</span>
									<button className="btn" disabled={saving} onClick={() => acceptIncrease(s.to)}>
										Accept {s.to}h/day
									</button>
								</div>
							))}
						</div>
					) : null}
				</>
			)}
		</div>
	)
}