import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import mongoSanitize from 'express-mongo-sanitize';
import config from './config/env.js';
import routes from './routes/index.js';
import { errorHandler, notFoundHandler } from './middlewares/error.js';
import { generalLimiter } from './middlewares/rateLimit.js';
import { uploadsDir } from './middlewares/upload.js';

const app = express();

app.set('trust proxy', 1);
app.disable('x-powered-by');

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin) return cb(null, true); // curl / simulator / native
      if (config.clientUrls.includes(origin)) return cb(null, true);
      if (!config.isProd && /^http:\/\/localhost:\d+$/.test(origin)) return cb(null, true);
      return cb(new Error(`CORS blocked for origin ${origin}`));
    },
    credentials: true,
  })
);
if (config.NODE_ENV !== 'test') app.use(morgan(config.isProd ? 'combined' : 'dev'));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(mongoSanitize());
app.use(generalLimiter);
app.use('/uploads', express.static(uploadsDir, { maxAge: '1d' }));

app.get('/health', (_req, res) =>
  res.json({ success: true, data: { status: 'ok', uptimeS: Math.round(process.uptime()), env: config.NODE_ENV } })
);

app.use('/api/v1', routes);
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
