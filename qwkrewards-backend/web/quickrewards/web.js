import express from 'express';
import cors from 'cors';
import pinoHttp from 'pino-http';
import path from 'path';
import 'dotenv/config';
import { fileURLToPath } from 'url';
import logger from '@shared/utilities/logger.js';
import quickrewardsRoutes from './routes/index.js';
import errorHandler from '@shared/helpers/errorHandler.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const uploadFolder = path.join(__dirname, '../../', 'uploads');

const app = express();

// Trust proxy - required for apps behind Cloudflare/Caddy
app.set('trust proxy', true);

// Logging
// app.use(pinoHttp({ logger }));

// CORS & Parsers
app.use(cors({
    origin: ['https://quickrewards.basiq360.com', 'http://localhost:5173', 'http://localhost:4173', 'http://localhost:3001', 'http://194.195.112.221:5173'],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Accept'],
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Catch JSON parsing errors
app.use((err, req, res, next) => {
    if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
        return res.status(400).json({ error: "Invalid JSON format in request body" });
    }
    next();
});

// Static handler for everything else
app.use('/uploads', express.static(uploadFolder));

// Health check
app.get('/health', (req, res) => {
    res.status(200).json({ status: 'ok', module: 'quickrewards' });
});

// Routes
app.use('/', quickrewardsRoutes);

// Errors
app.use((err, req, res, next) => {
    logger.error({ err }, 'Quick Rewards module error');
    return errorHandler(err, req, res, next);
});

export default app;