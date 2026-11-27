import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth';
import * as storeOwnerService from '../services/storeOwnerService';
import { asyncHandler } from '../utils/errors';

const router = Router();

router.use(authenticate, authorize('STORE_OWNER'));

router.get(
  '/dashboard',
  asyncHandler(async (req, res) => {
    const dashboard = await storeOwnerService.getStoreOwnerDashboard(req.user!.userId, {
      sortBy: typeof req.query.sortBy === 'string' ? req.query.sortBy : undefined,
      sortOrder: typeof req.query.sortOrder === 'string' ? req.query.sortOrder : undefined,
    });
    res.json(dashboard);
  })
);

export default router;
