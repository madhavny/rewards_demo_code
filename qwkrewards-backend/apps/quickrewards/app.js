import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import pinoHttp from 'pino-http';
import rateLimit from 'express-rate-limit';
import path from 'path';
import 'dotenv/config';
import { fileURLToPath } from 'url';

import logger from '@shared/utilities/logger.js';
import quickrewardsRoutes from './routes/index.js';
import errorHandler from '@shared/helpers/errorHandler.js';
import { sanitizeAll } from '@shared/middlewares/sanitize.middleware.js';
import { apiLogger, performanceLogger, securityLogger } from '@shared/middlewares/apiLogging.middleware.js';
import { validateNonce } from '@shared/middlewares/nonce.middleware.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const uploadFolder = path.join(__dirname, '../../', 'uploads');

const app = express();

// Trust proxy - required for apps behind Cloudflare/Caddy
// This allows Express to read X-Forwarded-For headers correctly
app.set('trust proxy', true);

const scanLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 30,
    message: { success: false, message: 'Too many scan requests. Please try again later.' },
    standardHeaders: true,
    legacyHeaders: false,
});

const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 10,
    message: { success: false, message: 'Too many OTP requests. Please try again later.' },
    standardHeaders: true,
    legacyHeaders: false,
});

// Security headers
app.use(helmet({
    contentSecurityPolicy: false, // Disable CSP for now to avoid breaking existing functionality
    crossOriginEmbedderPolicy: false,
}));

// Cookie parser (must be before routes)
app.use(cookieParser());

// Logging
app.use(pinoHttp({ logger }));

// CORS - improved security
const allowedOrigins = process.env.NODE_ENV === 'production'
    ? ['https://quickrewards.basiq360.com', 'https://admin.quickrewards.basiq360.com', 'https://hennaindia.basiq360.com', 'https://api.qwkrewards.basiq360.com']
    : ['https://quickrewards.basiq360.com', 'https://admin.quickrewards.basiq360.com', 'https://hennaindia.basiq360.com', 'https://api.qwkrewards.basiq360.com', 'http://localhost:5174', 'http://localhost:4173', 'http://localhost:3001', 'http://localhost:8080'];

app.use(cors({
    origin: (origin, callback) => {
        if (!origin || allowedOrigins.indexOf(origin) !== -1) {
            callback(null, true);
        } else {
            logger.warn(`Blocked CORS request from: ${origin}`);
            callback(new Error('Not allowed by CORS'));
        }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Accept'],
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Handle JSON parsing errors
app.use((err, req, res, next) => {
    if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
        return res.status(400).json({ error: "Invalid JSON format in request body" });
    }
    next(err);
});

// Temporarily disable sanitizer for testing
// app.use(sanitizeAll);

// API-level logging middleware (logs all requests/responses)
app.use(apiLogger);

// Performance monitoring (logs slow requests > 1000ms)
app.use(performanceLogger(1000));

// Security event logging
app.use(securityLogger);

app.use('/uploads', express.static(uploadFolder));

app.get('/health', (req, res) => {
    res.status(200).json({ status: 'ok', module: 'quickrewards' });
});

app.use('/', quickrewardsRoutes);

app.use((err, req, res, next) => {
    logger.error({ err }, 'Quick Rewards module error');
    return errorHandler(err, req, res, next);
});

export default app;
export { scanLimiter, authLimiter };
