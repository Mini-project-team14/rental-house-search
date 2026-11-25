import { Router } from 'express';
import * as userController from '../controllers/userController.js';
import {
  validateIdParam,
  validateTenantInput,
  validateOwnerInput,
  validateLoginInput
} from '../middleware/requestValidator.js';

const router = Router();

// POST /api/users/tenants - register tenant
router.post('/tenants', validateTenantInput, userController.registerTenant);

// GET /api/users/tenants/:id - get tenant by ID
router.get('/tenants/:id', validateIdParam('id'), userController.getTenantById);

// POST /api/users/owners - register property owner
router.post('/owners', validateOwnerInput, userController.registerOwner);

// GET /api/users/owners/:id - get owner by ID
router.get('/owners/:id', validateIdParam('id'), userController.getOwnerById);

// POST /api/users/login - user lookup / authentication
router.post('/login', validateLoginInput, userController.login);

// POST /api/users/logout - logout acknowledgement
router.post('/logout', userController.logout);

export default router;
