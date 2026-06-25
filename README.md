# Deadline Manager

**Deadline Manager** is a web app that helps students plan study/work time across upcoming days based on assignment **due dates** and **estimated hours** using **A star Algorithm**. It includes a **View Date** simulation feature so you can “move forward” in time and you can see the time move as the days pass

## Features
- Create / edit / delete assignments (CRUD)
- Store study capacity (**hours per day**) in Settings
- Generate **Daily / Weekly / Monthly** plans using a planning algorithm (A* approach)
- **View Date simulation**: move the date forward and see projected remaining hours

## Tech Stack
- **Next.js** (App Router)
- **React**
- **SQLite** (local file database)
- **Node.js**
- Plain **CSS**

## Requirements
- Node.js **18+** (recommended 20+)
- npm (comes with Node)

## Setup & Run (Local)
Clone the repository and run:

- git clone https://github.com/Ahmed-Mohammed-x/Deadline-Manager.git
- cd Deadline-Manager
- npm install
- npm run dev

Open in your fav browser:
- http://localhost:3000

## How it works (high-level)
- Assignments and settings are stored in a local SQLite database.
- API routes initialize the DB automatically and provide CRUD + plan generation endpoints.
- The planner produces a day-by-day allocation up to a time horizon (7 days for weekly, ~30 days for monthly).
- The View Date simulation uses the generated plan to **project** remaining hours without requiring manual check-ins.

## Project structure (key files)
- `src/lib/db.js` — SQLite connection + init
- `src/app/api/assignments/...` — CRUD API routes
- `src/app/api/settings/route.js` — capacity settings API
- `src/app/api/plan/generate/route.js` — plan generation API
- `src/lib/planner/astar.js` — A* planner logic
- `src/lib/planner/feasibility.js` — feasibility warnings/suggestions
- `src/app/components/ViewDateBar.js` — view date bar component
- `src/app/assignments/page.jsx` — assignments UI + projected remaining hours

## Notes
- Was fun to make hehe ^_^
