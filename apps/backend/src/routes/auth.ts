import express from 'express';
import { register, login, logout, adminLoginStep1, setup2FA, verifyAdmin2FA } from '../controllers/authController';

const router = express.Router();

// Customer
router.post('/register', register);
router.post('/login', login);
router.post('/logout', logout);

// Admin
router.post('/admin-login', adminLoginStep1);
router.post('/admin-2fa-setup', setup2FA);
router.post('/admin-verify', verifyAdmin2FA);

export default router;
