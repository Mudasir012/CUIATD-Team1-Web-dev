import express from 'express';
import session from 'express-session';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import './database/seed.js';
import authRoutes from './routes/auth.routes.js';
import userRoutes from './routes/user.routes.js';
import adminRoutes from './routes/admin.routes.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = 5000;
const HOST = '127.0.0.1';

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(
  session({
    secret: process.env.SESSION_SECRET || 'dev-portal-session-secret',
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
    },
  })
);

app.get('/api/health', (req, res) => {
  res.json({ ok: true, app: 'vulnerable-portal', port: PORT });
});

app.use('/api', authRoutes);
app.use('/api', adminRoutes);
app.use('/', userRoutes);
// Also expose the auth routes at the paths named in the competition brief
// (POST /login, POST /quick-login, POST /logout). The JSON API stays under /api.
app.use('/', authRoutes);

const frontendDist = path.resolve(__dirname, '../../Frontend/portal/dist');
if (fs.existsSync(frontendDist)) {
  app.use(express.static(frontendDist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/search')) {
      return next();
    }
    return res.sendFile(path.join(frontendDist, 'index.html'));
  });
}

app.listen(PORT, HOST, () => {
  console.log(`Vulnerable Employee Portal running at http://${HOST}:${PORT}`);
});
