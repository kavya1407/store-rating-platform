import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env';
import adminRoutes from './routes/adminRoutes';
import authRoutes from './routes/authRoutes';
import storeOwnerRoutes from './routes/storeOwnerRoutes';
import storeRoutes from './routes/storeRoutes';
import { errorHandler } from './utils/errors';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: env.corsOrigin,
      credentials: true,
    })
  );
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/stores', storeRoutes);
  app.use('/api/store-owner', storeOwnerRoutes);

  app.use((_req, res) => {
    res.status(404).json({ error: 'Endpoint not found' });
  });

  app.use(errorHandler);

  return app;
}
