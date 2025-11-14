// routes/index.js
import express from 'express';
import authRoutes from '../auth/routes.js';
import dashboardRoutes from '../dashboard/routes.js';
import enhancedDashboardRoutes from '../dashboard/enhanced.routes.js';
import influencerRoutes from '../influencer/routes.js';
import masterRoutes from '../master/routes.js';
import qrcodeRoutes from '../qrcode/routes.js';
import reportsRoutes from '../reports/routes.js';
import paymentCompensationRoutes from '../payment-compensation/routes.js';

const router = express.Router();

// Mount all individual route modules
router.use('/', authRoutes);
router.use('/', dashboardRoutes);
router.use('/', enhancedDashboardRoutes); // Enhanced admin dashboard
router.use('/', influencerRoutes);
router.use('/', masterRoutes);
router.use('/', qrcodeRoutes);
router.use('/', reportsRoutes);
router.use('/payment-compensation', paymentCompensationRoutes); // Failed payment compensation

export default router;