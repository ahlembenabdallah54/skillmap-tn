# SKILLMAP TN web application

```text
React (web/) -> FastAPI (src/api/) -> agents, NLP, classifier and analysis (src/)
```

The API contains no calculation. The interactive list of its routes is at http://localhost:8000/docs.

## Use it

```powershell
python -m src.api
```

Open http://localhost:8000. Python serves the built pages from `src/api/static`, so Node.js is not needed.

## Change it (Node.js 22 or later)

Keep `python -m src.api` running, and in a second terminal:

```powershell
cd web
npm install
npm run dev
```

Open http://localhost:5173: the page follows your changes. When you finish, run `npm run build`
to update `src/api/static`, then commit both folders.

| File | Role |
|---|---|
| `src/Planner.jsx` | Profile form |
| `src/Result.jsx` | Route, approval by the student, evidence |
| `src/Market.jsx` | Aggregated indicators |
| `src/SkillPicker.jsx`, `src/Demand.jsx` | Shared components |
| `src/api.js` | Calls to the Python API |

## Good to know

- Local use only: the server accepts connections from this computer.
- Profiles and analyses stay in memory. They disappear when the server stops.
- The market page is calculated once. Restart the server after changing the offers.
