require('dotenv').config();

const path = require('path');
const express = require('express');
const { SnapshotRepository } = require('./services/SnapshotRepository');
const { DashboardService } = require('./services/DashboardService');

const app = express();
const port = Number(process.env.PORT || 3000);
const dataRoot = path.resolve(process.env.DATA_ROOT || path.join(__dirname, '..', 'data'));

const repository = new SnapshotRepository(dataRoot);
const dashboardService = new DashboardService(repository);

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: false }));

app.locals.formatNumber = value => new Intl.NumberFormat('en-IN').format(value || 0);
app.locals.formatDate = value => {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat('en-IN', {
        day: '2-digit', month: 'short', year: 'numeric',
        hour: '2-digit', minute: '2-digit'
      }).format(date);
};
app.locals.shortId = value => value ? `${value.slice(0, 8)}…` : '—';

function asyncRoute(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}

app.get('/', asyncRoute(async (req, res) => {
  const overview = await dashboardService.getOverview();
  res.render('dashboard', {
    title: 'Snapshot Dashboard',
    active: 'dashboard',
    overview
  });
}));

app.get('/snapshots/:slug', asyncRoute(async (req, res) => {
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const perPage = 20;
  const search = String(req.query.q || '').trim();
  const snapshot = await dashboardService.getSnapshotPage(req.params.slug, {
    page, perPage, search
  });

  if (!snapshot) return res.status(404).render('error', {
    title: 'Snapshot not found', message: `No snapshot found for ${req.params.slug}.`
  });

  res.render('snapshot', {
    title: `${snapshot.meta.slug} · Snapshot`,
    active: 'snapshots',
    snapshot,
    page,
    search
  });
}));

app.get('/snapshots/:slug/conversations/:conversationId', asyncRoute(async (req, res) => {
  const conversation = await dashboardService.getConversation(
    req.params.slug, req.params.conversationId
  );

  if (!conversation) return res.status(404).render('error', {
    title: 'Conversation not found',
    message: 'The requested conversation does not exist in this snapshot.'
  });

  res.render('conversation', {
    title: conversation.conversation.title || 'Conversation',
    active: 'snapshots',
    conversation
  });
}));

app.get('/search', asyncRoute(async (req, res) => {
  const query = String(req.query.q || '').trim();
  const results = query.length >= 2
    ? await dashboardService.searchMessages(query, 100)
    : [];
  res.render('search', {
    title: 'Search',
    active: 'search',
    query,
    results
  });
}));

app.get('/api/overview', asyncRoute(async (req, res) => {
  res.json(await dashboardService.getOverview());
}));

app.get('/api/snapshots/:slug', asyncRoute(async (req, res) => {
  const data = await dashboardService.getSnapshotApi(req.params.slug);
  if (!data) return res.status(404).json({ error: 'Snapshot not found' });
  res.json(data);
}));

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).render('error', {
    title: 'Dashboard error',
    message: process.env.NODE_ENV === 'production'
      ? 'Something went wrong while reading snapshot data.'
      : err.message
  });
});

app.listen(port, () => {
  console.log(`ChatGPT Snapshot Dashboard running at http://localhost:${port}`);
  console.log(`Data root: ${dataRoot}`);
});
