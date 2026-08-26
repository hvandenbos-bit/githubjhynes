const express = require('express');
const app = express();
app.use(express.json());

let tasks = [];
let projects = [];

// Fields callers are allowed to set/update directly.
const ALLOWED_TASK_FIELDS = ['title', 'description', 'status', 'priority', 'assignee'];
const ALLOWED_PROJECT_FIELDS = ['name', 'description'];

function pick(obj, allowedFields) {
  const result = {};
  for (const key of allowedFields) {
    if (obj[key] !== undefined) {
      result[key] = obj[key];
    }
  }
  return result;
}

app.get('/tasks', (req, res) => {
  const { status, priority, assignee } = req.query;
  let filtered = tasks;
  if (status) filtered = filtered.filter(t => t.status === status);
  if (priority) filtered = filtered.filter(t => t.priority === priority);
  if (assignee) filtered = filtered.filter(t => t.assignee === assignee);
  res.json(filtered);
});

app.post('/tasks', (req, res) => {
  const body = req.body || {};
  if (!body.title || typeof body.title !== 'string' || !body.title.trim()) {
    return res.status(400).json({ error: 'title is required' });
  }

  const task = {
    id: Date.now(),
    createdAt: new Date(),
    status: 'open',
    ...pick(body, ALLOWED_TASK_FIELDS),
  };
  // Ignore any client-supplied status override at creation time.
  task.status = 'open';
  tasks.push(task);
  res.status(201).json(task);
});

app.get('/tasks/:id', (req, res) => {
  const task = tasks.find(t => t.id === Number(req.params.id));
  if (!task) return res.status(404).json({ error: 'Task not found' });
  res.json(task);
});

app.put('/tasks/:id', (req, res) => {
  const task = tasks.find(t => t.id === Number(req.params.id));
  if (!task) return res.status(404).json({ error: 'Task not found' });

  const body = req.body || {};
  Object.assign(task, pick(body, ALLOWED_TASK_FIELDS), { updatedAt: new Date() });
  res.json(task);
});

app.delete('/tasks/:id', (req, res) => {
  const index = tasks.findIndex(t => t.id === Number(req.params.id));
  if (index === -1) return res.status(404).json({ error: 'Task not found' });
  tasks.splice(index, 1);
  res.status(204).end();
});

app.get('/projects', (req, res) => {
  res.json(projects);
});

app.post('/projects', (req, res) => {
  const body = req.body || {};
  if (!body.name || typeof body.name !== 'string' || !body.name.trim()) {
    return res.status(400).json({ error: 'name is required' });
  }

  const project = {
    id: Date.now(),
    createdAt: new Date(),
    ...pick(body, ALLOWED_PROJECT_FIELDS),
  };
  projects.push(project);
  res.status(201).json(project);
});

app.listen(3000, () => {
  console.log('TaskFlow API running on port 3000');
});
