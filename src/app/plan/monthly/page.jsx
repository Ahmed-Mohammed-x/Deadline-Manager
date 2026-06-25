"use client"

import { useEffect, useState } from "react"
import { useSearchParams } from "next/navigation"
import ViewDateBar, { getViewDate } from "../../components/ViewDateBar"

function formatDMY(ymd) {
	if (!ymd) return ""
	const [y, m, d] = ymd.split("-")
	return `${d}/${m}/${y}`
}

export default function MonthlyPlan() {
	const searchParams = useSearchParams()
	const viewDate = getViewDate(searchParams)

	const [data, setData] = useState(null)
	const [loading, setLoading] = useState(true)
	const [error, setError] = useState(null)

	useEffect(() => {
		;(async () => {
			setError(null)
			setLoading(true)
			try {
				const res = await fetch("/api/plan/generate", {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({ horizonDays: 30, startDate: viewDate }),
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
		})()
	}, [viewDate])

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

			<div className="card" style={{ marginTop: 16 }}>
				<h2 className="title">Monthly plan (next 30 days)</h2>

				{loading ? (
					<p className="muted">Loading…</p>
				) : (
					<div>
						{data?.plan?.days?.map(d => (
							<div key={d.date} style={{ marginTop: 16 }}>
								<span className="badge">{formatDMY(d.date)}</span>{" "}
								<span className="muted">{d.totalHours}h</span>
								{d.items.length ? (
									<ul>
										{d.items.map((it, idx) => (
											<li key={idx}>
												{it.title} — {it.hours}h
											</li>
										))}
									</ul>
								) : (
									<p className="muted">No work scheduled.</p>
								)}
							</div>
						))}
					</div>
				)}
			</div>
		</div>
	)
}