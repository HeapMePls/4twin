const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 11000;

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, 'public')));

const DATA_DIR = path.join(__dirname, 'data');
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

// Discover tests by scanning data/*.json (files only)
function listTests() {
  try {
    const entries = fs.readdirSync(DATA_DIR, { withFileTypes: true });
    return entries
      .filter(d => d.isFile() && d.name.toLowerCase().endsWith('.json') && d.name.toLowerCase() !== 'tests.json')
      .map(d => {
        const id = path.basename(d.name, '.json');
        const title = id
          .replace(/[-_]+/g, ' ')
          .replace(/\b\w/g, c => c.toUpperCase());
        return { id, title };
      })
      .sort((a, b) => a.title.localeCompare(b.title));
  } catch (e) {
    console.error('Failed to list tests:', e);
    return [];
  }
}

function questionsPathFor(id) {
  return path.join(DATA_DIR, `${id}.json`);
}

function normalizeQuestions(obj) {
  // Turn { "Q3": {...}, "Q10": {...} } into [{key:"Q3",...}, {key:"Q10",...}] sorted by number
  return Object.entries(obj || {})
    .map(([key, q]) => {
      const m = String(key).match(/\d+/);
      const order = m ? parseInt(m[0], 10) : Number.MAX_SAFE_INTEGER;
      return { key, order, ...(q || {}) };
    })
    .sort((a, b) => a.order - b.order)
    .map(({ order, ...rest }) => rest);
}

// Routes
app.get('/', (req, res) => {
  const tests = listTests();
  res.render('index', { tests });
});

app.get('/test/:id', (req, res) => {
  const id = req.params.id;
  const file = questionsPathFor(id);
  if (!fs.existsSync(file)) return res.status(404).send('Test not found');
  const title = id.replace(/[-_]+/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
  res.render('test', { test: { id, title } });
});

// API: return normalized questions for a test (loaded from data/<id>.json)
app.get('/api/test/:id/questions', (req, res) => {
  const id = req.params.id;
  const file = questionsPathFor(id);

  if (!fs.existsSync(file)) {
    return res.status(404).json({ error: `No questions file for test '${id}'` });
  }

  try {
    const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
    const questions = normalizeQuestions(raw);
    return res.json({ id, total: questions.length, questions });
  } catch (e) {
    console.error('Failed to read questions:', e);
    return res.status(500).json({ error: 'Failed to load questions JSON' });
  }
});

app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
