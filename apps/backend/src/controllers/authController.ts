import { Request, Response } from 'express';
import prisma from '../lib/prisma';
import {
    hashPassword,
    comparePassword,
    generateToken,
    generateAdminToken,
    generateLoginToken,
    verifyLoginToken,
    generateQRCode
} from '../utils/security';
import speakeasy from 'speakeasy';

export const register = async (req: Request, res: Response) => {
    try {
        const { name, email, password } = req.body ?? {};
        if (![name, email, password].every((v) => typeof v === 'string' && v.trim()) || !email.includes('@')) {
            return res.status(400).json({ message: 'Enter your name, email and a password' });
        }
        if (password.length < 8) {
            return res.status(400).json({ message: 'Use a password of at least 8 characters' });
        }

        const existingUser = await prisma.user.findUnique({ where: { email } });
        if (existingUser) {
            return res.status(400).json({ message: 'There is already an account with this email' });
        }

        const hashedPassword = await hashPassword(password);
        const user = await prisma.user.create({
            data: {
                name,
                email,
                passwordHash: hashedPassword,
                role: 'CUSTOMER' // Default role
            }
        });

        const token = generateToken({ userId: user.id, role: user.role });

        // Set cookie
        res.cookie('token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
        });

        res.status(201).json({ message: 'User registered', user: { id: user.id, name: user.name, email: user.email } });
    } catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
};

export const login = async (req: Request, res: Response) => {
    try {
        const { email, password } = req.body ?? {};
        if (typeof email !== 'string' || typeof password !== 'string') {
            return res.status(400).json({ message: 'Enter your email and password' });
        }

        const user = await prisma.user.findUnique({ where: { email } });
        if (!user || !user.passwordHash) {
            return res.status(400).json({ message: 'Wrong email or password' });
        }

        const isValid = await comparePassword(password, user.passwordHash);
        if (!isValid) {
            return res.status(400).json({ message: 'Wrong email or password' });
        }

        const token = generateToken({ userId: user.id, role: user.role });

        res.cookie('token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            maxAge: 7 * 24 * 60 * 60 * 1000
        });

        res.json({ message: 'Login successful', user: { id: user.id, name: user.name, email: user.email, role: user.role } });
    } catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
};

export const logout = (_req: Request, res: Response) => {
    res.clearCookie('token').clearCookie('adminToken').json({ message: 'Signed out' });
};

// Steps 2 and 3 must follow a correct password, so they take the token step 1 gave out, never a user id.
const adminFromLoginToken = async (loginToken: unknown) => {
    try {
        const user = await prisma.user.findUnique({ where: { id: verifyLoginToken(String(loginToken)) } });
        return user?.role === 'ADMIN' ? user : null;
    } catch {
        return null;
    }
};
const SIGN_IN_AGAIN = { message: 'Your sign-in timed out. Enter your password again.' };
const MAX_WRONG_CODES = 5;

// ADMIN: Step 1 - Verify Credentials
export const adminLoginStep1 = async (req: Request, res: Response) => {
    try {
        const { email, password } = req.body ?? {};
        if (typeof email !== 'string' || typeof password !== 'string') {
            return res.status(400).json({ message: 'Enter your email and password' });
        }

        const user = await prisma.user.findUnique({ where: { email } });

        // Security: Don't reveal admin existence. If not admin, return generic error.
        if (!user || user.role !== 'ADMIN') {
            return res.status(401).json({ message: 'Wrong email or password' });
        }

        const isValid = await comparePassword(password, user.passwordHash!);
        if (!isValid) {
            // Log attempt
            await prisma.adminLoginLog.create({
                data: { userId: user.id, ipAddress: req.ip || 'unknown', status: 'FAILED_PASSWORD' }
            });
            return res.status(401).json({ message: 'Wrong email or password' });
        }

        return res.json({
            step: user.is2FAEnabled ? '2fa_required' : '2fa_setup_needed',
            loginToken: generateLoginToken(user.id)
        });

    } catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
};

// ADMIN: Step 2/Setup - Setup 2FA (Only if not enabled)
export const setup2FA = async (req: Request, res: Response) => {
    try {
        const user = await adminFromLoginToken(req.body?.loginToken);
        if (!user) return res.status(401).json(SIGN_IN_AGAIN);
        if (user.is2FAEnabled) return res.status(403).json({ message: 'Not allowed' });

        const secret = speakeasy.generateSecret({ name: `DECK (${user.email})` });
        const qrCodeUrl = await generateQRCode(secret.otpauth_url!);

        // Save temp secret
        await prisma.user.update({
            where: { id: user.id },
            data: { twoFATempSecret: secret.base32 }
        });

        res.json({ secret: secret.base32, qrCode: qrCodeUrl });
    } catch (error) {
        res.status(500).json({ message: 'Error setting up 2FA' });
    }
}

// ADMIN: Verify 2FA & Login
export const verifyAdmin2FA = async (req: Request, res: Response) => {
    try {
        const user = await adminFromLoginToken(req.body?.loginToken);
        if (!user) return res.status(401).json(SIGN_IN_AGAIN);

        const wrongCodes = await prisma.adminLoginLog.count({
            where: { userId: user.id, status: 'FAILED_2FA', timestamp: { gt: new Date(Date.now() - 15 * 60 * 1000) } }
        });
        if (wrongCodes >= MAX_WRONG_CODES) {
            return res.status(429).json({ message: 'Too many wrong codes. Try again in 15 minutes.' });
        }

        let secret = user.twoFASecret;

        // Use temp secret if we are in setup mode
        if (!user.is2FAEnabled && user.twoFATempSecret) {
            secret = user.twoFATempSecret;
            // If verification succeeds, we promote temp to actual secret
        } else if (!user.is2FAEnabled && !user.twoFATempSecret) {
            return res.status(400).json({ message: '2FA not set up' });
        }

        // Verify
        const verified = speakeasy.totp.verify({
            secret: secret!,
            encoding: 'base32',
            token: String(req.body.token),
            window: 1
        });

        if (verified) {
            // If was using temp, finalize it
            if (!user.is2FAEnabled) {
                await prisma.user.update({
                    where: { id: user.id },
                    data: {
                        is2FAEnabled: true,
                        twoFASecret: secret,
                        twoFATempSecret: null
                    }
                });
            }

            // Generate Admin Token
            const adminToken = generateAdminToken({ userId: user.id, role: 'ADMIN' });

            // Log success
            await prisma.adminLoginLog.create({
                data: { userId: user.id, ipAddress: req.ip || 'unknown', status: 'SUCCESS' }
            });

            res.cookie('adminToken', adminToken, {
                httpOnly: true,
                secure: process.env.NODE_ENV === 'production',
                maxAge: 15 * 60 * 1000 // 15 mins
            });

            // Replace any customer session in this browser, so the shop shows the admin's own cart
            res.cookie('token', generateToken({ userId: user.id, role: user.role }), {
                httpOnly: true,
                secure: process.env.NODE_ENV === 'production',
                maxAge: 7 * 24 * 60 * 60 * 1000
            });

            res.json({ message: 'Admin login successful', user: { id: user.id, name: user.name, email: user.email, role: user.role } });
        } else {
            await prisma.adminLoginLog.create({
                data: { userId: user.id, ipAddress: req.ip || 'unknown', status: 'FAILED_2FA' }
            });
            res.status(401).json({ message: 'That code is not right. Check your authenticator app.' });
        }

    } catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
}
