import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth';
import * as adminService from '../services/adminService';
import { AppError, asyncHandler } from '../utils/errors';
import { adminCreateStoreSchema, adminCreateUserSchema } from '../validators/schemas';

const router = Router();

router.use(authenticate, authorize('ADMIN'));

router.get(
  '/dashboard',
  asyncHandler(async (_req, res) => {
    const stats = await adminService.getAdminDashboardStats();
    res.json(stats);
  })
);

router.get(
  '/users',
  asyncHandler(async (req, res) => {
    const users = await adminService.listUsersByAdmin({
      name: typeof req.query.name === 'string' ? req.query.name : undefined,
      email: typeof req.query.email === 'string' ? req.query.email : undefined,
      address: typeof req.query.address === 'string' ? req.query.address : undefined,
      role: typeof req.query.role === 'string' ? req.query.role : undefined,
      sortBy: typeof req.query.sortBy === 'string' ? req.query.sortBy : undefined,
      sortOrder: typeof req.query.sortOrder === 'string' ? req.query.sortOrder : undefined,
    });
    res.json({ users });
  })
);

router.get(
  '/users/:id',
  asyncHandler(async (req, res) => {
    const userId = Number(req.params.id);
    if (!Number.isInteger(userId) || userId <= 0) {
      throw new AppError('Invalid user id', 400);
    }
    const user = await adminService.getUserDetailsByAdmin(userId);
    res.json({ user });
  })
);

router.post(
  '/users',
  asyncHandler(async (req, res) => {
    const parsed = adminCreateUserSchema.parse(req.body);
    const user = await adminService.createUserByAdmin(parsed);
    res.status(201).json({ user });
  })
);

router.get(
  '/stores',
  asyncHandler(async (req, res) => {
    const stores = await adminService.listStoresByAdmin({
      name: typeof req.query.name === 'string' ? req.query.name : undefined,
      email: typeof req.query.email === 'string' ? req.query.email : undefined,
      address: typeof req.query.address === 'string' ? req.query.address : undefined,
      role: typeof req.query.role === 'string' ? req.query.role : undefined,
      sortBy: typeof req.query.sortBy === 'string' ? req.query.sortBy : undefined,
      sortOrder: typeof req.query.sortOrder === 'string' ? req.query.sortOrder : undefined,
    });
    res.json({ stores });
  })
);

router.post(
  '/stores',
  asyncHandler(async (req, res) => {
    const parsed = adminCreateStoreSchema.parse(req.body);
    const store = await adminService.createStoreByAdmin(parsed);
    res.status(201).json({ store });
  })
);

export default router;
