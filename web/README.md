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
| Visitor | See the overview, the Career Radar and the public Skillverse Map |
| Student | Scan skills, save routes, mark learned skills, change the password, delete the account |
| Faculty | Compare the requested skills with their courses, see student totals |
| Administrator | Create faculty accounts, see group totals, help with access, check the model and the agent journal |

Create the first administrator in a terminal (nobody can register as administrator on the site):

```powershell
python -m src.api.create_admin
```

- The agents only work for a student or an administrator: `/api/coach`, `/api/understand` and `/api/analyses` (and its `/stream`) answer 401 without a session and 403 to another role.
- "Remember me" keeps the session for 7 days. Without it, it ends with the browser, and after 12 hours at the latest.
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
| `src/pages/Home.jsx` | Overview: the 3D city, the market overview, the next step, the destinations |
| `src/components/City.jsx` | The city in the page: building of each profession, card, messages of Mappy |
| `src/scene/` | The 3D drawing: `city.js` (city, train, light), `gate.js` (login), `mappy3d.js` (Mappy and his moods), `glow.js` (soft light), `kit.js` (shapes) |
| `src/components/MarketOverview.jsx` | The four figures, with a period |
| `src/components/Header.jsx`, `src/components/Dropdown.jsx` | Navigation, notifications, account menu |
| `src/pages/Radar.jsx` | Career Radar: most requested skills, comparison of two roles, links between fields |
| `src/pages/Scanner.jsx` | Skill Scanner: the conversation, the form, the shared profile and the diagnosis |
| `src/scanner/` | Parts of this page: `ChatPanel`, `ManualForm`, `ProfileCard`, `LabStage`, `ScanProgress` |
| `src/scene/lab.js` | Mappy on his 3D platform, with the scanning rings |
| `src/pages/MapPage.jsx` | Skillverse Map: the route, approval, station details |
| `src/pages/Journey.jsx` | My Journey: saved routes, learned skills, achievements |
| `src/pages/Faculty.jsx` | Faculty: requested skills compared with the courses |
| `src/access.js` | Who may open which page, and where to go after the login |
| `src/pages/Enter.jsx`, `src/components/GateScene.jsx` | Login and registration, with Mappy who reacts to the form |
| `src/components/Modal.jsx`, `Unlock.jsx`, `LogoutDialog.jsx` | Windows over the page |
| `src/pages/Account.jsx`, `src/pages/Admin.jsx` | Account settings, administration |
| `src/mappy/` | Mappy, see below |
| `src/components/MetroMap.jsx` | Draws the route of a student, for any number of stations |
| `src/components/CareerExplorer.jsx`, `src/components/CareerMap.jsx` | The map of the fields that everybody can explore |
| `src/world.js` | Which island for a skill, which planet and colour for a field |
| `src/journey.js` | Progress, remaining weeks, achievements |
| `src/theme.js` | Light and dark theme |
| `src/styles/` | `base.css` (colours, forms), `world.css` (map, radar, Mappy), `pages.css` |
| `src/api.js` | Calls to the Python API |
| `art/` | Scripts that drew the images, see [`art/README.md`](art/README.md) |

### Mappy

One robot, three roles. The role comes from the user confirmed by the server (`src/mappy/MappyContext.jsx`), so a
login or a logout changes it at once.

| Role | For | On the Skillverse Map |
|---|---|---|
| guide | Visitors | Free exploration of the fields, an optional tour, one invitation to register |
| coach | Students | Their route, next skill, gaps, comparison of careers, change of destination |
| staff | Faculty, administrators | The public map only, without tour or invitation |

| File in `src/mappy/` | Role |
|---|---|
| `MappyContext.jsx` | Role, name, and "minimized" (the only thing kept on the computer) |
| `animations.js` | One word for each mood: idle, welcome, travel, explain, encourage, think, celebrate, sorry, goodbye |
| `MappyLive.jsx`, `MappyCharacter.jsx` | Mappy in 3D, or as an image when there is no 3D |
| `MappySpeechBubble.jsx` | Mappy and his bubble, in their own place in the page |
| `GuestTourGuide.jsx`, `PersonalCareerCoach.jsx` | What he does for a visitor and for a student |
| `MetroPathAnimator.js` | Moves him along the rails, with a trail of light |
| `dialogue.js` | His sentences: fixed rules on the figures of the API, no generated text |

He says that a skill is known only when the student declared it or marked it as learned, never because its station was
opened. The stations of the tour are chosen from the current offers. `src/network.js` places the lines and finds what
the fields share.

### The 3D city

- It is drawn live with [three.js](https://threejs.org), in a separate file that loads after the page.
- `ADDRESS` in `City.jsx` gives the building of each profession. Offers and skills come from `/api/network`.
- It stops when it is off the screen, and draws less detail by itself on a slow computer.
- Without 3D on the computer, the page shows the image of the city. With "reduce motion", nothing moves.
- Mappy has no chat behind him. `City` accepts `onAsk` for a future assistant.

### The market overview

`/api/overview?period=all|7|30|90|365` counts the offers (`src/api/overview.py`). Only the offers that have a
publication date can be placed in a period. Company names are read in the text of the offers.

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
- An analysis stays in memory, only its owner can open it, and it disappears when the server stops. Only approved
  routes are saved.
- The Career Radar is calculated once. Restart the server after changing the offers.

## Conversation of the Skill Scanner

One message sent by the student is one call to `POST /api/coach`: `{text, profile, asked}`. Nothing is sent while the student types.

1. `src/agents/reading.py` reads the message with rules, in English and French: career, known skills, negations ("not SQL", "never used Docker"), skills to learn, corrections, hours.
2. If an LLM is set in `.env`, `src/agents/conversation.py` asks it to read the same message. Its answer is checked: a skill must be written in the message, a career must be one of the ten, and a skill the student denies is never added to the known ones. It can add one short sentence. If it fails, the rules answer and the page says "Basic mode".
3. The questions, the counts and the quick replies are written by the code from the profile and the real offers.

The server keeps no conversation. The LLM receives the message, the draft profile and the last question, never the username. A student can send 20 messages a minute.

`POST /api/analyses/stream` runs the same workflow as `/api/analyses` and sends one line at the end of each step. The page shows these steps, without a percentage or an added delay.
