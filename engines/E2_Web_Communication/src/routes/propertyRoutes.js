import { Router } from 'express';
import * as propertyController from '../controllers/propertyController.js';
import {
  validateIdParam,
  validateCreatePropertyInput,
  validateUpdatePropertyInput,
  validatePropertyImagesInput,
  validatePropertyAmenitiesInput
} from '../middleware/requestValidator.js';

const router = Router();

// GET /api/properties (all or filtered by ?owner_id=X)
router.get('/', propertyController.getProperties);

// GET /api/properties/:id
router.get('/:id', validateIdParam('id'), propertyController.getPropertyById);

// POST /api/properties
router.post('/', validateCreatePropertyInput, propertyController.createProperty);

// PUT /api/properties/:id
router.put(
  '/:id',
  validateIdParam('id'),
  validateUpdatePropertyInput,
  propertyController.updateProperty
);

// DELETE /api/properties/:id
router.delete('/:id', validateIdParam('id'), propertyController.deleteProperty);

// POST /api/properties/:id/images
router.post(
  '/:id/images',
  validateIdParam('id'),
  validatePropertyImagesInput,
  propertyController.addPropertyImages
);

// POST /api/properties/:id/amenities
router.post(
  '/:id/amenities',
  validateIdParam('id'),
  validatePropertyAmenitiesInput,
  propertyController.addPropertyAmenities
);

export default router;
