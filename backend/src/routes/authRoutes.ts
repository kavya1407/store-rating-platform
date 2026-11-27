import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import * as authService from '../services/authService';
import { asyncHandler } from '../utils/errors';
import {
  loginSchema,
  registerSchema,
  updatePasswordSchema,
} from '../validators/schemas';

const router = Router();

router.post(
  '/register',
  asyncHandler(async (req, res) => {
    const parsed = registerSchema.parse(req.body);
    const result = await authService.registerNormalUser(parsed);
    res.status(201).json(result);
  })
);

router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const parsed = loginSchema.parse(req.body);
    const result = await authService.loginUser(parsed);
    res.json(result);
  })
);

router.get(
  '/me',
  authenticate,
  asyncHandler(async (req, res) => {
    const user = await authService.getUserProfile(req.user!.userId);
    res.json({ user });
  })
);

router.patch(
  '/password',
  authenticate,
  asyncHandler(async (req, res) => {
    const parsed = updatePasswordSchema.parse(req.body);
    await authService.updatePassword(req.user!.userId, parsed);
    res.json({ message: 'Password updated successfully' });
  })
);

export default router;
