import express from 'express';
import session from 'express-session';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import './database/seed.js';
import { loadSessionUser } from './middleware/auth.js';
import authRoutes from './routes/auth.routes.js';
import userRoutes from './routes/user.routes.js';
import adminRoutes from './routes/admin.routes.js';
import searchRoutes from './routes/search.routes.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = 5000;
const HOST = '127.0.0.1';

app.disable('x-powered-by');
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(
  session({
    // Separate secret from the vulnerable portal so sessions are not portable.
    secret: process.env.SESSION_SECRET || 'fixed-portal-session-secret',
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      // The demo runs over plain HTTP on loopback, so Secure is omitted here.
      secure: false,
    },
  })
);

// Re-read the authenticated identity (including role) from the database on
// every request so client-supplied state is never trusted.
app.use(loadSessionUser);

app.get('/api/health', (req, res) => {
  res.json({ ok: true, app: 'fixed-portal', port: PORT });
});

app.use('/api', authRoutes);
app.use('/api', adminRoutes);
app.use('/', userRoutes);
app.use('/', searchRoutes);
// Also expose the auth routes at the paths named in the competition brief.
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
  console.log(`Fixed Employee Portal running at http://${HOST}:${PORT}`);
  console.log('Run this instead of Backend/portal - never both on port 5000.');
});
