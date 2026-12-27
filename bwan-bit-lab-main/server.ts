import express from 'express';
import path from 'node:path';
import fs from 'node:fs';

const app = express();
const PORT = Number(process.env.PORT) || 3000;

const staticDir = path.resolve(process.cwd(), 'bwan-static');
const distDir = path.resolve(process.cwd(), 'dist');
const serveDir = fs.existsSync(staticDir) ? staticDir : distDir;

app.use((_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  next();
});

const staticOpts: Parameters<typeof express.static>[1] = {
  extensions: ['html'],
  setHeaders: (res, filePath) => {
    res.setHeader('Cache-Control', 'no-store');
    if (filePath.endsWith('.json')) {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
    } else if (filePath.endsWith('.svg')) {
      res.setHeader('Content-Type', 'image/svg+xml');
    }
  }
};

app.use(express.static(serveDir, staticOpts));

app.get('*', (req, res) => {
  // Missing static assets (with a file extension) must return 404, not index.html.
  if (path.extname(req.path)) {
    res.status(404).type('text/plain').send('Not found');
    return;
  }
  res.sendFile(path.join(serveDir, 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`BWAN BIT LAB server running at http://0.0.0.0:${PORT}`);
});
