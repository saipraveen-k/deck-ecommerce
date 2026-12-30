import 'dotenv/config';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import speakeasy from 'speakeasy';
import QRCode from 'qrcode';

const SALT_ROUNDS = 10;

// No fallbacks: a default in a public repo would let anyone sign an admin token.
const required = (name: string): string => {
    const value = process.env[name];
    if (!value) throw new Error(`${name} is not set. Add it to your .env file.`);
    return value;
};
const JWT_SECRET = required('JWT_SECRET');
const ADMIN_JWT_SECRET = required('ADMIN_JWT_SECRET');

// Password Hashing
export const hashPassword = async (password: string) => {
    return await bcrypt.hash(password, SALT_ROUNDS);
};

export const comparePassword = async (password: string, hash: string) => {
    return await bcrypt.compare(password, hash);
};

// JWT Tokens
export const generateToken = (payload: any, expiresIn = '7d') => {
    return jwt.sign(payload, JWT_SECRET, { expiresIn: expiresIn } as jwt.SignOptions);
};

export const verifyToken = (token: string) => {
    return jwt.verify(token, JWT_SECRET);
};

export const generateAdminToken = (payload: { userId: number; role: string }) =>
    jwt.sign(payload, ADMIN_JWT_SECRET, { expiresIn: '15m', audience: 'admin' });

export const verifyAdminToken = (token: string) => {
    return jwt.verify(token, ADMIN_JWT_SECRET, { audience: 'admin' });
};

// Proves the password step was passed. It opens nothing on its own: the authenticator code comes next.
export const generateLoginToken = (userId: number) =>
    jwt.sign({ userId }, ADMIN_JWT_SECRET, { expiresIn: '5m', audience: 'admin-code' });

export const verifyLoginToken = (token: string) =>
    (jwt.verify(token, ADMIN_JWT_SECRET, { audience: 'admin-code' }) as { userId: number }).userId;

// 2FA
export const generate2FASecret = (email: string) => {
    const secret = speakeasy.generateSecret({ length: 20, name: `DECK (${email})` });
    return secret;
};

export const verify2FAToken = (secret: string, token: string) => {
    return speakeasy.totp.verify({
        secret: secret,
        encoding: 'base32',
        token: token,
        window: 1 // Allow 30sec margin
    });
};

export const generateQRCode = async (otpauthUrl: string) => {
    return await QRCode.toDataURL(otpauthUrl);
};
