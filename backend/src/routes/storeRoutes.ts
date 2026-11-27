import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth';
import * as storeService from '../services/storeService';
import { AppError, asyncHandler } from '../utils/errors';
import { submitRatingSchema } from '../validators/schemas';

const router = Router();

router.use(authenticate);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const stores = await storeService.listStoresForUser(req.user!.userId, {
      name: typeof req.query.name === 'string' ? req.query.name : undefined,
      address: typeof req.query.address === 'string' ? req.query.address : undefined,
      search: typeof req.query.search === 'string' ? req.query.search : undefined,
      sortBy: typeof req.query.sortBy === 'string' ? req.query.sortBy : undefined,
      sortOrder: typeof req.query.sortOrder === 'string' ? req.query.sortOrder : undefined,
    });
    res.json({ stores });
  })
);

router.post(
  '/:storeId/rating',
  authorize('USER'),
  asyncHandler(async (req, res) => {
    const storeId = Number(req.params.storeId);
    if (!Number.isInteger(storeId) || storeId <= 0) {
      throw new AppError('Invalid store id', 400);
    }
    const parsed = submitRatingSchema.parse(req.body);
    const result = await storeService.submitOrUpdateRating({
      userId: req.user!.userId,
      storeId,
      rating: parsed.rating,
    });
    res.json(result);
  })
);

export default router;
