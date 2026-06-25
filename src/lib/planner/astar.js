function addDays(d, n) {
	const x = new Date(d)
	x.setDate(x.getDate() + n)
	return x
}

function isoDate(d) {
	const y = d.getFullYear()
	const m = String(d.getMonth() + 1).padStart(2, "0")
	const day = String(d.getDate()).padStart(2, "0")
	return `${y}-${m}-${day}`
}

function sum(arr) {
	return arr.reduce((a, b) => a + b, 0)
}

function key(dayIndex, remaining) {
	return `${dayIndex}|${remaining.join(",")}`
}

class MinHeap {
	constructor() {
		this.data = []
	}
	push(score, value) {
		this.data.push({ score, value })
		this.up(this.data.length - 1)
	}
	pop() {
		if (this.data.length === 0) return null
		const top = this.data[0].value
		const last = this.data.pop()
		if (this.data.length > 0) {
			this.data[0] = last
			this.down(0)
		}
		return top
	}
	get size() {
		return this.data.length
	}
	up(i) {
		while (i > 0) {
			const p = Math.floor((i - 1) / 2)
			if (this.data[p].score <= this.data[i].score) break
			;[this.data[p], this.data[i]] = [this.data[i], this.data[p]]
			i = p
		}
	}
	down(i) {
		while (true) {
			const l = i * 2 + 1
			const r = i * 2 + 2
			let best = i
			if (l < this.data.length && this.data[l].score < this.data[best].score) best = l
			if (r < this.data.length && this.data[r].score < this.data[best].score) best = r
			if (best === i) break
			;[this.data[best], this.data[i]] = [this.data[i], this.data[best]]
			i = best
		}
	}
}

// optimistic heuristic
function h(remaining) {
	return sum(remaining)
}

function stepCost({ dayIndex, assignments, remaining, chosenHours, startDate }) {
	const curIso = isoDate(addDays(startDate, dayIndex))
	let cost = 1

	// overdue penalty
	for (let i = 0; i < assignments.length; i++) {
		const a = assignments[i]
		if (remaining[i] <= 0) continue
		if (curIso > a.dueDate) cost += remaining[i] * 200
	}

	// deadline-first penalty (soft)
	const unfinished = assignments
		.map((a, i) => ({ a, i }))
		.filter(x => remaining[x.i] > 0)
		.sort((x, y) => (x.a.dueDate < y.a.dueDate ? -1 : x.a.dueDate > y.a.dueDate ? 1 : y.a.priority - x.a.priority))

	const earliest = unfinished[0]
	if (earliest) {
		for (let i = 0; i < assignments.length; i++) {
			if (chosenHours[i] <= 0) continue
			if (assignments[i].dueDate > earliest.a.dueDate) cost += chosenHours[i] * 10
		}
	}

	// priority tie-break (small)
	for (let i = 0; i < assignments.length; i++) {
		if (chosenHours[i] <= 0) continue
		const p = assignments[i].priority
		cost += (6 - p) * 0.2
	}

	return cost
}

export function aStarDailyPlan({ assignments, startDate, horizonDays, hoursPerDay }) {
	const n = assignments.length
	const startRemaining = assignments.map(a => Math.max(0, Math.floor(a.remainingHours || 0)))

	const open = new MinHeap()
	open.push(h(startRemaining), { dayIndex: 0, remaining: startRemaining, g: 0 })

	const bestG = new Map()
	bestG.set(key(0, startRemaining), 0)

	const cameFrom = new Map()

	let bestEndKey = null
	let bestEndScore = Number.POSITIVE_INFINITY

	while (open.size > 0) {
		const cur = open.pop()
		const k = key(cur.dayIndex, cur.remaining)

		const done = sum(cur.remaining) === 0
		if (cur.dayIndex >= horizonDays || done) {
			const leftover = sum(cur.remaining)
			const finalScore = cur.g + leftover * 50
			if (finalScore < bestEndScore) {
				bestEndScore = finalScore
				bestEndKey = k
			}
			continue
		}

		const active = assignments
			.map((a, i) => ({ a, i }))
			.filter(x => cur.remaining[x.i] > 0 && x.a.status !== "done")
			.sort((x, y) => (x.a.dueDate < y.a.dueDate ? -1 : x.a.dueDate > y.a.dueDate ? 1 : y.a.priority - x.a.priority))
			.slice(0, 3)

		if (active.length === 0) {
			const next = { dayIndex: cur.dayIndex + 1, remaining: cur.remaining.slice(), g: cur.g + 1 }
			const nk = key(next.dayIndex, next.remaining)
			if (bestG.get(nk) === undefined || next.g < bestG.get(nk)) {
				bestG.set(nk, next.g)
				cameFrom.set(nk, { prevKey: k, chosenHours: new Array(n).fill(0) })
				open.push(next.g + h(next.remaining), next)
			}
			continue
		}

		const allocations = []

		// all hours to one task
		for (const x of active) {
			const arr = new Array(n).fill(0)
			arr[x.i] = Math.min(hoursPerDay, cur.remaining[x.i])
			allocations.push(arr)
		}

		// split between top 2
		if (active.length >= 2) {
			const a = active[0], b = active[1]
			for (let h1 = 1; h1 < hoursPerDay; h1++) {
				const h2 = hoursPerDay - h1
				const arr = new Array(n).fill(0)
				arr[a.i] = Math.min(h1, cur.remaining[a.i])
				arr[b.i] = Math.min(h2, cur.remaining[b.i])
				allocations.push(arr)
			}
		}

		for (const chosenHours of allocations) {
			const nextRemaining = cur.remaining.slice()
			for (let i = 0; i < n; i++) nextRemaining[i] = Math.max(0, nextRemaining[i] - chosenHours[i])

			const step = stepCost({
				dayIndex: cur.dayIndex,
				assignments,
				remaining: nextRemaining,
				chosenHours,
				startDate,
			})

			const g2 = cur.g + step
			const next = { dayIndex: cur.dayIndex + 1, remaining: nextRemaining, g: g2 }
			const nk = key(next.dayIndex, next.remaining)

			const prevBest = bestG.get(nk)
			if (prevBest !== undefined && g2 >= prevBest) continue

			bestG.set(nk, g2)
			cameFrom.set(nk, { prevKey: k, chosenHours })
			open.push(g2 + h(nextRemaining), next)
		}
	}

	if (!bestEndKey) return { days: [], score: 0 }

	// reconstruct allocations
	const chosenByDay = []
	let curKey = bestEndKey
	while (curKey !== key(0, startRemaining)) {
		const rec = cameFrom.get(curKey)
		if (!rec) break
		chosenByDay.push(rec.chosenHours)
		curKey = rec.prevKey
	}
	chosenByDay.reverse()

	const days = []
	for (let d = 0; d < Math.min(horizonDays, chosenByDay.length); d++) {
		const date = isoDate(addDays(startDate, d))
		const chosen = chosenByDay[d]
		const items = []
		for (let i = 0; i < n; i++) {
			const hrs = chosen[i]
			if (hrs <= 0) continue
			items.push({ assignmentId: assignments[i].id, title: assignments[i].title, hours: hrs })
		}
		days.push({ date, totalHours: items.reduce((a, b) => a + b.hours, 0), items })
	}

	return { days, score: bestEndScore }
}