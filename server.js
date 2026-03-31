const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const DEFAULT_PORT = 3001;
const requestedPort = Number(process.env.PORT) || DEFAULT_PORT;
const SRC_DIR = path.join(__dirname, 'src');
const liveReloadClients = new Set();
let reloadDebounce = null;

app.use(express.static(SRC_DIR));

app.get('/', (_req, res) => {
  res.sendFile(path.join(SRC_DIR, 'index.html'));
});

app.get('/__livereload', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  res.write('retry: 500\n\n');
  liveReloadClients.add(res);

  req.on('close', () => {
    liveReloadClients.delete(res);
  });
});

function broadcastReload() {
  for (const client of liveReloadClients) {
    client.write('data: reload\n\n');
  }
}

function scheduleReload(fileName) {
  clearTimeout(reloadDebounce);
  reloadDebounce = setTimeout(() => {
    const changed = fileName ? ` (${fileName})` : '';
    console.log(`Reloading browser${changed}`);
    broadcastReload();
  }, 120);
}

fs.watch(SRC_DIR, { recursive: true }, (_eventType, fileName) => {
  scheduleReload(fileName);
});

function startServer(port) {
  const server = app.listen(port, () => {
    const extra = port === requestedPort ? '' : ` (requested ${requestedPort})`;
    console.log(`DAMEHS server running on http://localhost:${port}${extra}`);
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE' && !process.env.PORT) {
      console.warn(`Port ${port} is in use, trying ${port + 1}...`);
      startServer(port + 1);
      return;
    }

    throw err;
  });
}

startServer(requestedPort);
