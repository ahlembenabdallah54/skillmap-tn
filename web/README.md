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

## Accounts

| Who | Can do |
|---|---|
| Visitor | Scan skills, read the map, look at the Career Radar |
| Student | Save routes, mark learned skills, change the password, delete the account |
| Faculty | Compare the requested skills with their courses, see student totals |
| Administrator | Create faculty accounts, see group totals, help with access, check the model and the agent journal |

Create the first administrator in a terminal (nobody can register as administrator on the site):

```powershell
python -m src.api.create_admin
```

- Accounts are in `data/accounts.db`. Git ignores this file: never share it.
- Passwords are hashed with scrypt, session keys with SHA-256. Five wrong passwords block a username for five minutes.
- Nobody can register as faculty: an administrator creates the account in Administration and gives the temporary password.
- An administrator or a faculty member never sees the routes, the skills or the password of a student.
- Group totals appear from three students, and a choice made by fewer than three is hidden, so that nobody can be recognized.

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
| `src/App.jsx` | Shared state, navigation, calls that change a plan |
| `src/pages/Home.jsx` | Home Base: next step, the three agents, the galaxy of destinations |
| `src/pages/Radar.jsx` | Career Radar: most requested skills, comparison of two roles, links between fields |
| `src/pages/Scanner.jsx` | Skill Scanner: profile form and diagnosis |
| `src/pages/MapPage.jsx` | Skillverse Map: the route, approval, station details |
| `src/pages/Journey.jsx` | My Journey: saved routes, learned skills, achievements |
| `src/pages/Faculty.jsx` | Faculty: requested skills compared with the courses |
| `src/pages/Account.jsx`, `src/pages/Admin.jsx` | Account settings, administration |
| `src/components/Kimo.jsx` | KIMO, with 8 poses |
| `src/components/MetroMap.jsx` | Draws the metro line for any number of stations |
| `src/world.js` | Which island for a skill, which planet and colour for a field |
| `src/journey.js` | Progress, remaining weeks, achievements |
| `src/theme.js` | Light and dark theme |
| `src/styles/` | `base.css` (colours, forms), `world.css` (map, radar, KIMO), `pages.css` |
| `src/api.js` | Calls to the Python API |
| `art/` | Scripts that drew the images, see [`art/README.md`](art/README.md) |

### Use KIMO in a page

```jsx
<Kimo pose="guiding" size={9} bubble="right">Your next station is SQL.</Kimo>
```

`pose`: welcome, thinking, analyzing, guiding, celebrating, curious, concerned or loading. `size` is his height in rem.
`bubble` is the side of the text: right, left or top.

### Theme

The first visit follows the setting of the computer. The button in the header changes it, and the browser
remembers the choice. The colours of both themes are at the top of `src/styles/base.css`.

### What the map shows

Stations, weeks, projects and reasons come from the roadmap of the agents. Nothing is written in the page.
"Check these first" lists the prerequisites of the plan that the student did not mention: the agents do not
measure a level, so the page does not show one.

Achievements only count skills that the student marked as learned. There are no points and no ranking.

## Good to know

- Local use only: the server accepts connections from this computer. Before any online use, it needs https
  (`secure=True` on the cookie) and a review of the accounts.
- A visitor's analyses stay in memory and disappear when the server stops. Only approved routes of signed-in
  students are saved.
- The Career Radar is calculated once. Restart the server after changing the offers.
