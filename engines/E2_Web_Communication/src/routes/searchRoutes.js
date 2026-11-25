import { Router } from 'express';
import * as searchController from '../controllers/searchController.js';
import { validateSearchQuery } from '../middleware/requestValidator.js';

const router = Router();

// GET /api/search?q=...&min_rent=...&max_rent=...
router.get('/', validateSearchQuery, searchController.search);

// POST /api/search (accepts query parameters or JSON body)
router.post('/', validateSearchQuery, searchController.search);

export default router;
