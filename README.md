# 🎙️ VoiceTask Manager

A full voice-controlled task manager with a real backend server, database, and live push notifications.

## Requirements

- **Node.js** (v16 or later) — download at https://nodejs.org
- **Chrome or Edge** browser (for voice recognition)

## Quick Start

### Option A — Double-click start (Linux/Mac)
```bash
chmod +x start.sh
./start.sh
```

### Option B — Manual
```bash
npm install
node server.js
```

Then open **http://localhost:3000** in Chrome or Edge.

---

## Features

| Feature | Description |
|---|---|
| 🎤 Voice commands | Speak to add, complete, delete, and filter tasks |
| 🔊 Voice feedback | App speaks back confirmations and reminders |
| 📅 Due dates | Set tasks due today, tomorrow, specific dates |
| 🔥 Priority | Mark tasks as high priority |
| 🏷️ Categories | Organize by work, personal, health, etc. |
| 📝 Notes | Add extra detail to any task |
| 🔔 Reminders | Auto-alert when a task is due today |
| 🔴 Live updates | Real-time sync via Server-Sent Events |
| 💾 Database | Tasks persist in a local file database |
| 🔍 Search | Full-text search across all tasks |
| ⚙️ Edit | Edit any task's details |

---

## Voice Commands

### Add tasks
```
Add task Buy milk tomorrow
Add task Call doctor on May 20 high priority
Create reminder Submit report Friday
New task Team meeting at 3pm
```

### Complete tasks
```
Mark Buy milk done
Complete Call doctor
Finish Submit report
Buy milk is done
```

### Delete tasks
```
Delete task Buy milk
Remove Call doctor
Cancel Submit report
```

### Filter / show
```
Show overdue tasks
Show today's tasks
Show done tasks
Show all tasks
```

### Other
```
Clear done tasks
```

### Date formats supported
- `today`, `tomorrow`
- `Monday`, `Friday`, `next Tuesday`
- `May 20`, `20 May`, `20/05`

---

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | /api/tasks | List tasks (supports ?filter=today,overdue,upcoming; ?status=done,active; ?search=text) |
| POST | /api/tasks | Create a task |
| GET | /api/tasks/:id | Get single task |
| PUT | /api/tasks/:id | Update task |
| DELETE | /api/tasks/:id | Delete task |
| DELETE | /api/tasks/bulk/done | Delete all completed |
| GET | /api/stats | Get task counts |
| GET | /api/events | SSE stream for live updates |

---

## Project Structure

```
voicetodo/
├── server.js          # Express backend + REST API + SSE
├── public/
│   └── index.html     # Full frontend (voice UI, task list, modals)
├── data/
│   └── tasks.db       # NeDB file database (auto-created)
├── start.sh           # Quick-start script
├── package.json
└── README.md
```

---

## Tech Stack

- **Backend**: Node.js + Express
- **Database**: NeDB (lightweight file-based DB, no setup needed)
- **Real-time**: Server-Sent Events (SSE)
- **Voice input**: Web Speech API (SpeechRecognition)
- **Voice output**: Web Speech API (SpeechSynthesis)
- **Frontend**: Vanilla HTML/CSS/JS (no framework required)
- **Reminders**: node-cron (checks every minute)
