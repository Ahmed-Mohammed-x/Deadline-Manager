export function computeFeasibility({ assignments, hoursPerDay, startDate }) {
	const warnings = []
	const suggestions = []

	function toDateOnly(d) {
		return new Date(d.getFullYear(), d.getMonth(), d.getDate())
	}

	function daysBetweenInclusive(start, end) {
		const s = toDateOnly(start).getTime()
		const e = toDateOnly(end).getTime()
		const diffDays = Math.floor((e - s) / (1000 * 60 * 60 * 24))
		return Math.max(1, diffDays + 1)
	}

	for (const a of assignments) {
		if ((a.remainingHours ?? 0) <= 0) continue

		const due = new Date(a.dueDate + "T00:00:00")
		const daysLeft = daysBetweenInclusive(startDate, due)

		const maxPossible = daysLeft * hoursPerDay
		const requiredPerDay = Math.ceil(a.remainingHours / daysLeft)

		if (a.remainingHours > maxPossible) {
			warnings.push({
				type: "impossible",
				assignmentId: a.id,
				message: `Not feasible: "${a.title}" has ${a.remainingHours}h remaining with only ${daysLeft} days × ${hoursPerDay}h/day = ${maxPossible}h available.`,
			})
			continue
		}

		if (requiredPerDay > hoursPerDay) {
			suggestions.push({
				type: "increase_hours_per_day",
				assignmentId: a.id,
				from: hoursPerDay,
				to: requiredPerDay,
				message: `To finish "${a.title}" on time, you need ${requiredPerDay}h/day for the next ${daysLeft} days.`,
			})
		}
	}

	return { warnings, suggestions }
}