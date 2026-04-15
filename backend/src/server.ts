import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';
import { recordsRouter } from './routes/records.js';
import { policiesRouter } from './routes/policies.js';
import { complianceRouter } from './routes/compliance.js';
import { aiRouter } from './routes/ai.js';
import { authRouter } from './routes/auth.js';
import { auditRouter } from './routes/audit.js';

dotenv.config({ path: '../.env' });

const app = express();
const PORT = process.env.PORT || 3000;

app.use(helmet());
app.use(cors({ origin: ['http://localhost:4200', 'http://localhost:4201'], credentials: true }));
app.use(morgan('dev'));
app.use(express.json({ limit: '10mb' }));

app.use('/api/auth', authRouter);
app.use('/api/records', recordsRouter);
app.use('/api/policies', policiesRouter);
app.use('/api/compliance', complianceRouter);
app.use('/api/ai', aiRouter);
app.use('/api/audit', auditRouter);

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'RetentionIQ API', timestamp: new Date().toISOString() });
});

app.listen(PORT, () => {
  console.log(`RetentionIQ API running on http://localhost:${PORT}`);
});
