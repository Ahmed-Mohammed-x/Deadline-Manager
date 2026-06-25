"use client"

import { useEffect, useMemo, useState } from "react"
import { useSearchParams } from "next/navigation"
import ViewDateBar, { getViewDate } from "../components/ViewDateBar"

function toDateOnly(d) {
	return new Date(d.getFullYear(), d.getMonth(), d.getDate())
}

function parseYMD(s) {
	return new Date(s + "T00:00:00")
}

function daysDiff(a, b) {
	const ms = 1000 * 60 * 60 * 24
	const aa = toDateOnly(a).getTime()
	const bb = toDateOnly(b).getTime()
	return Math.round((bb - aa) / ms)
}

export default function AssignmentsPage() {
	const searchParams = useSearchParams()
	const viewDate = getViewDate(searchParams)

	const [assignments, setAssignments] = useState([])
	const [loading, setLoading] = useState(true)
	const [error, setError] = useState(null)

	// Projection: assignmentId -> projected remaining on viewDate
	const [projectedMap, setProjectedMap] = useState({})

	// CREATE form state
	const [title, setTitle] = useState("")
	const [dueDate, setDueDate] = useState("")
	const [totalHours, setTotalHours] = useState("")
	const [priority, setPriority] = useState("")

	// UPDATE (edit) state
	const [editId, setEditId] = useState(null)
	const [editTitle, setEditTitle] = useState("")
	const [editDueDate, setEditDueDate] = useState("")
	const [editRemainingHours, setEditRemainingHours] = useState("")
	const [editTotalHours, setEditTotalHours] = useState("")
	const [editPriority, setEditPriority] = useState("")

	async function load() {
		setError(null)
		setLoading(true)
		try {
			const res = await fetch("/api/assignments")
			const json = await res.json()
			if (!res.ok) throw new Error(json?.error ?? "Failed to load")
			setAssignments(json.assignments ?? [])
		} catch (e) {
			setError(String(e.message ?? e))
			setAssignments([])
		} finally {
			setLoading(false)
		}
	}

	useEffect(() => {
		load()
	}, [])

	const sorted = useMemo(() => assignments, [assignments])

	// Compute projected remaining when viewDate changes
	useEffect(() => {
		;(async () => {
			if (assignments.length === 0) {
				setProjectedMap({})
				return
			}

			const today = new Date()
			const view = parseYMD(viewDate)
			const forwardDays = Math.max(0, daysDiff(today, view))

			// initial remaining from DB
			const initial = {}
			for (const a of assignments) initial[a.id] = Number(a.remainingHours ?? 0)

			if (forwardDays === 0) {
				setProjectedMap(initial)
				return
			}

			try {
				// Ask planner for enough days starting from real today
				const res = await fetch("/api/plan/generate", {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({ horizonDays: Math.min(60, forwardDays) }),
				})
				const data = await res.json()
				if (!res.ok) throw new Error(data?.error ?? "Plan generation failed")

				const remaining = { ...initial }
				const days = data?.plan?.days ?? []

				// Subtract planned hours for each day we "pass"
				for (let di = 0; di < Math.min(forwardDays, days.length); di++) {
					const day = days[di]
					for (const it of day.items ?? []) {
						const id = it.assignmentId
						const hrs = Number(it.hours ?? 0)
						remaining[id] = Math.max(0, (remaining[id] ?? 0) - hrs)
					}
				}

				setProjectedMap(remaining)
			} catch {
				// If anything fails, fall back to DB remaining
				setProjectedMap(initial)
			}
		})()
	}, [viewDate, assignments])

	async function onCreate(e) {
		e.preventDefault()

		setError(null)
		try {
			const res = await fetch("/api/assignments", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					title,
					dueDate,
					totalHours: Number(totalHours),
					priority: Number(priority),
				}),
			})
			const json = await res.json().catch(() => ({}))
			if (!res.ok) throw new Error(json?.error ?? "Create failed")

			setTitle("")
			setDueDate("")
			setTotalHours("")
			setPriority("")
			await load()
		} catch (e) {
			setError(String(e.message ?? e))
		}
	}

	async function onDelete(id) {
		setError(null)
		try {
			await fetch(`/api/assignments/${id}`, { method: "DELETE" })
			if (editId === id) cancelEdit()
			await load()
		} catch (e) {
			setError(String(e.message ?? e))
		}
	}

	function startEdit(a) {
		setEditId(a.id)
		setEditTitle(a.title ?? "")
		setEditDueDate(a.dueDate ?? "")
		setEditRemainingHours(String(a.remainingHours ?? ""))
		setEditTotalHours(String(a.totalHours ?? ""))
		setEditPriority(String(a.priority ?? ""))
	}

	function cancelEdit() {
		setEditId(null)
		setEditTitle("")
		setEditDueDate("")
		setEditRemainingHours("")
		setEditTotalHours("")
		setEditPriority("")
	}

	async function saveEdit() {
		if (editId == null) return

		setError(null)
		try {
			const res = await fetch(`/api/assignments/${editId}`, {
				method: "PUT",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					title: editTitle,
					dueDate: editDueDate,
					remainingHours: Number(editRemainingHours), // <-- now editable
					totalHours: Number(editTotalHours),
					priority: Number(editPriority),
				}),
			})
			const json = await res.json().catch(() => ({}))
			if (!res.ok) throw new Error(json?.error ?? "Save failed")

			cancelEdit()
			await load()
		} catch (e) {
			setError(String(e.message ?? e))
		}
	}

	function projectedRemaining(a) {
		return projectedMap[a.id] ?? a.remainingHours
	}

	// Hide when projected reaches 0 (disappear instead of showing 0)
	const visibleRows = sorted.filter(a => projectedRemaining(a) > 0)

	return (
		<div className="container containerWide">
			<div className="nav">
				<a href="/">Daily</a>
				<a href="/plan/weekly">Weekly</a>
				<a href="/plan/monthly">Monthly</a>
				<a href="/assignments">Assignments</a>
				<a href="/settings">Settings</a>
			</div>

			<ViewDateBar />

			<div className="card" style={{ marginTop: 12 }}>
				<p className="muted" style={{ margin: 0 }}>
					Add assignments with due dates, then use <b>View date</b> to move forward and see your work finish.
					(You cannot pick earlier dates.)
				</p>
				{error ? <p className="muted" style={{ marginTop: 8 }}>Error: {error}</p> : null}
			</div>

			<div className="grid gridWide">
				<div className="card">
					<h2 className="title">Add assignment</h2>

					<form onSubmit={onCreate} className="row rowSpaced">
						<input
							className="input inputWide"
							placeholder="Title"
							value={title}
							onChange={e => setTitle(e.target.value)}
						/>

						<input
							className="input"
							type="date"
							value={dueDate}
							onChange={e => setDueDate(e.target.value)}
						/>

						<input
							className="input"
							type="number"
							min={1}
							placeholder="Total hours"
							value={totalHours}
							onChange={e => setTotalHours(e.target.value)}
						/>

						<input
							className="input"
							type="number"
							min={1}
							max={5}
							placeholder="Priority (1-5)"
							value={priority}
							onChange={e => setPriority(e.target.value)}
						/>

						<button className="btn" type="submit">
							Create
						</button>
					</form>

					<p className="muted" style={{ marginTop: 12 }}>
						Total hours = how many hours you think the assignment needs (e.g., 40).
					</p>
				</div>

				<div className="card">
					<h2 className="title" style={{ marginBottom: 6 }}>
						Assignments
					</h2>
					<p className="muted" style={{ margin: 0 }}>
						Remaining = stored DB. Projected = based on your plan up to {viewDate}.
					</p>

					{loading ? (
						<p className="muted" style={{ marginTop: 12 }}>
							Loading…
						</p>
					) : (
						<table className="table tableWide">
							<thead>
								<tr>
									<th className="colTitle">Title</th>
									<th className="colDue">Due</th>
									<th className="colNum">Remaining</th>
									<th className="colNum">Projected</th>
									<th className="colNum">Total</th>
									<th className="colNum">Priority</th>
									<th className="colActions"></th>
								</tr>
							</thead>

							<tbody>
								{visibleRows.map(a => (
									<tr key={a.id}>
										<td>
											{editId === a.id ? (
												<input
													className="input inputWide"
													value={editTitle}
													onChange={e => setEditTitle(e.target.value)}
												/>
											) : (
												a.title
											)}
										</td>

										<td>
											{editId === a.id ? (
												<input
													className="input"
													type="date"
													value={editDueDate}
													onChange={e => setEditDueDate(e.target.value)}
												/>
											) : (
												<span className="badge badgeNoWrap">{a.dueDate}</span>
											)}
										</td>

										<td className="cellNoWrap">
											{editId === a.id ? (
												<input
													className="input"
													type="number"
													min={0}
													value={editRemainingHours}
													onChange={e => setEditRemainingHours(e.target.value)}
												/>
											) : (
												`${a.remainingHours}h`
											)}
										</td>

										<td className="cellNoWrap">{projectedRemaining(a)}h</td>

										<td>
											{editId === a.id ? (
												<input
													className="input"
													type="number"
													min={1}
													value={editTotalHours}
													onChange={e => setEditTotalHours(e.target.value)}
												/>
											) : (
												<span className="cellNoWrap">{a.totalHours}h</span>
											)}
										</td>

										<td>
											{editId === a.id ? (
												<input
													className="input"
													type="number"
													min={1}
													max={5}
													value={editPriority}
													onChange={e => setEditPriority(e.target.value)}
												/>
											) : (
												a.priority
											)}
										</td>

										<td>
											{editId === a.id ? (
												<div className="row rowTight">
													<button className="btn" type="button" onClick={saveEdit}>
														Save
													</button>
													<button className="btn" type="button" onClick={cancelEdit}>
														Cancel
													</button>
												</div>
											) : (
												<div className="row rowTight">
													<button className="btn" type="button" onClick={() => startEdit(a)}>
														Edit
													</button>
													<button className="btn btnDanger" type="button" onClick={() => onDelete(a.id)}>
														Delete
													</button>
												</div>
											)}
										</td>
									</tr>
								))}
							</tbody>
						</table>
					)}
				</div>
			</div>
		</div>
	)
}