const express = require('express');
const cors = require('cors');
const path = require('path');
const cron = require('node-cron');
const Datastore = require('nedb-promises');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// --- Database ---
const db = {
  tasks: Datastore.create({ filename: path.join(__dirname, 'data/tasks.db'), autoload: true }),
  reminders: Datastore.create({ filename: path.join(__dirname, 'data/reminders.db'), autoload: true }),
};

// SSE clients for push notifications
let sseClients = [];

// --- SSE endpoint ---
app.get('/api/events', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  const client = { id: Date.now(), res };
  sseClients.push(client);

  req.on('close', () => {
    sseClients = sseClients.filter(c => c.id !== client.id);
  });
});

function pushEvent(type, data) {
  sseClients.forEach(c => {
    c.res.write(`data: ${JSON.stringify({ type, data })}\n\n`);
  });
}

// --- Tasks API ---

// GET all tasks (with optional filters)
app.get('/api/tasks', async (req, res) => {
  try {
    const { status, priority, search, filter } = req.query;
    let query = {};

    if (status === 'done') query.done = true;
    if (status === 'active') query.done = false;
    if (priority) query.priority = priority;

    let tasks = await db.tasks.find(query).sort({ createdAt: -1 });

    const today = new Date(); today.setHours(0,0,0,0);
    const todayStr = today.toISOString().split('T')[0];
    const tomorrowStr = new Date(today.getTime() + 86400000).toISOString().split('T')[0];

    if (filter === 'today') tasks = tasks.filter(t => t.dueDate === todayStr);
    if (filter === 'overdue') tasks = tasks.filter(t => t.dueDate && t.dueDate < todayStr && !t.done);
    if (filter === 'upcoming') tasks = tasks.filter(t => t.dueDate && t.dueDate >= todayStr && !t.done);

    if (search) {
      const s = search.toLowerCase();
      tasks = tasks.filter(t => t.name.toLowerCase().includes(s) || (t.notes||'').toLowerCase().includes(s));
    }

    // Annotate each task with status flags
    tasks = tasks.map(t => ({
      ...t,
      isOverdue: t.dueDate && t.dueDate < todayStr && !t.done,
      isDueToday: t.dueDate === todayStr && !t.done,
      isDueTomorrow: t.dueDate === tomorrowStr && !t.done,
    }));

    res.json({ ok: true, tasks });
  } catch(e) {
    res.status(500).json({ ok: false, error: e.message });
  }
});

// GET single task
app.get('/api/tasks/:id', async (req, res) => {
  try {
    const task = await db.tasks.findOne({ _id: req.params.id });
    if (!task) return res.status(404).json({ ok: false, error: 'Task not found' });
    res.json({ ok: true, task });
  } catch(e) {
    res.status(500).json({ ok: false, error: e.message });
  }
});

// POST create task
app.post('/api/tasks', async (req, res) => {
  try {
    const { name, dueDate, priority, notes, category } = req.body;
    if (!name || !name.trim()) return res.status(400).json({ ok: false, error: 'Task name is required' });

    const task = {
      name: name.trim(),
      dueDate: dueDate || null,
      priority: priority || 'normal',
      notes: notes || '',
      category: category || 'general',
      done: false,
      createdAt: new Date().toISOString(),
      completedAt: null,
    };

    const created = await db.tasks.insert(task);
    pushEvent('task_created', created);
    res.status(201).json({ ok: true, task: created });
  } catch(e) {
    res.status(500).json({ ok: false, error: e.message });
  }
});

// PUT update task
app.put('/api/tasks/:id', async (req, res) => {
  try {
    const existing = await db.tasks.findOne({ _id: req.params.id });
    if (!existing) return res.status(404).json({ ok: false, error: 'Task not found' });

    const updates = {};
    const allowed = ['name', 'dueDate', 'priority', 'notes', 'category', 'done'];
    allowed.forEach(f => { if (req.body[f] !== undefined) updates[f] = req.body[f]; });

    if (updates.done === true && !existing.done) updates.completedAt = new Date().toISOString();
    if (updates.done === false) updates.completedAt = null;

    await db.tasks.update({ _id: req.params.id }, { $set: updates });
    const updated = await db.tasks.findOne({ _id: req.params.id });
    pushEvent('task_updated', updated);
    res.json({ ok: true, task: updated });
  } catch(e) {
    res.status(500).json({ ok: false, error: e.message });
  }
});

// DELETE task
app.delete('/api/tasks/:id', async (req, res) => {
  try {
    const task = await db.tasks.findOne({ _id: req.params.id });
    if (!task) return res.status(404).json({ ok: false, error: 'Task not found' });
    await db.tasks.remove({ _id: req.params.id });
    pushEvent('task_deleted', { _id: req.params.id });
    res.json({ ok: true, message: `Task "${task.name}" deleted` });
  } catch(e) {
    res.status(500).json({ ok: false, error: e.message });
  }
});

// DELETE all done tasks
app.delete('/api/tasks/bulk/done', async (req, res) => {
  try {
    const count = await db.tasks.remove({ done: true }, { multi: true });
    pushEvent('tasks_cleared', { count });
    res.json({ ok: true, deleted: count });
  } catch(e) {
    res.status(500).json({ ok: false, error: e.message });
  }
});

// GET stats
app.get('/api/stats', async (req, res) => {
  try {
    const today = new Date(); today.setHours(0,0,0,0);
    const todayStr = today.toISOString().split('T')[0];
    const all = await db.tasks.find({});
    res.json({
      ok: true,
      stats: {
        total: all.length,
        done: all.filter(t => t.done).length,
        active: all.filter(t => !t.done).length,
        overdue: all.filter(t => !t.done && t.dueDate && t.dueDate < todayStr).length,
        dueToday: all.filter(t => !t.done && t.dueDate === todayStr).length,
        highPriority: all.filter(t => !t.done && t.priority === 'high').length,
      }
    });
  } catch(e) {
    res.status(500).json({ ok: false, error: e.message });
  }
});

// --- Reminder cron: fires every minute, checks due tasks ---
cron.schedule('* * * * *', async () => {
  try {
    const today = new Date(); today.setHours(0,0,0,0);
    const todayStr = today.toISOString().split('T')[0];
    const dueTasks = await db.tasks.find({ done: false, dueDate: todayStr });
    if (dueTasks.length > 0) {
      pushEvent('reminder', {
        tasks: dueTasks,
        message: `You have ${dueTasks.length} task${dueTasks.length > 1 ? 's' : ''} due today!`,
      });
    }
  } catch(e) {}
});

// Serve the app for any unmatched route
app.get('/{*path}', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Ensure data dir exists
const fs = require('fs');
if (!fs.existsSync(path.join(__dirname, 'data'))) {
  fs.mkdirSync(path.join(__dirname, 'data'));
}

app.listen(PORT, () => {
  console.log(`✅ Voice Task Manager running at http://localhost:${PORT}`);
});
