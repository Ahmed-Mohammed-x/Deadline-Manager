"use client"

import { usePathname, useRouter, useSearchParams } from "next/navigation"

function todayYMD() {
	return new Date().toISOString().slice(0, 10)
}

export function getViewDate(searchParams) {
	const d = searchParams.get("d")
	// No earlier dates allowed:
	return !d || d < todayYMD() ? todayYMD() : d
}

export default function ViewDateBar() {
	const router = useRouter()
	const pathname = usePathname()
	const params = useSearchParams()

	const min = todayYMD()
	const d = getViewDate(params)

	function setDate(newDate) {
		const safe = !newDate || newDate < min ? min : newDate
		const p = new URLSearchParams(params.toString())
		p.set("d", safe)
		router.push(`${pathname}?${p.toString()}`)
	}

	function goToday() {
		const p = new URLSearchParams(params.toString())
		p.delete("d")
		const qs = p.toString()
		router.push(qs ? `${pathname}?${qs}` : pathname)
	}

	return (
		<div className="row" style={{ marginTop: 12 }}>
			<span className="muted">View date:</span>
			<input
				className="input"
				type="date"
				min={min}
				value={d}
				onChange={e => setDate(e.target.value)}
			/>
			<button className="btn" type="button" onClick={goToday}>
				Today
			</button>
		</div>
	)
}