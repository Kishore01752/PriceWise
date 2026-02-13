import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { closeBrowser } from './scrapers/browser.js';
import { PORT } from './config/index.js';
import routes from './routes/index.js';
import { connectDb } from './db.js';

const app = express();

connectDb();

app.use(cors());
app.use(express.json());
app.use('/api', routes);

// Error handler - catch any unhandled errors
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({
    error: 'Something went wrong on our side. Please try again in a moment.',
  });
});

app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});

process.on('SIGINT', async () => {
  await closeBrowser();
  process.exit(0);
});
process.on('SIGTERM', async () => {
  await closeBrowser();
  process.exit(0);
});
