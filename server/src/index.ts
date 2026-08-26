import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import queryRouter from './routes/query.js';
import { errorHandler } from './middleware/errorHandler.js';
import { getDb } from './db/database.js';

const app = express();
const PORT = parseInt(process.env.PORT || '3001', 10);

app.use(cors());
app.use(express.json());

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

// Routes
app.use('/api/query', queryRouter);

// Global error handler (must be last)
app.use(errorHandler);

// Initialize DB then start server
getDb()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`[Server] Running on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('[Server] Failed to initialize database:', err);
    process.exit(1);
  });
