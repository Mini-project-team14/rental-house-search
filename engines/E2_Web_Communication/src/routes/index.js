import { Router } from 'express';
import healthRoutes from './healthRoutes.js';
import propertyRoutes from './propertyRoutes.js';
import userRoutes from './userRoutes.js';
import searchRoutes from './searchRoutes.js';

const router = Router();

router.use('/health', healthRoutes);
router.use('/properties', propertyRoutes);
router.use('/users', userRoutes);
router.use('/search', searchRoutes);

export default router;
