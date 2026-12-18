import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { LoginSchema, RegisterSchema } from '@aims/shared';
import { env } from '../config/env.js';
import { requireAuth, signAccessToken, validateBody } from '../middleware/auth.js';
import { RefreshTokenModel, UserModel } from '../models/index.js';
import { recordAuditLog } from '../services/auditService.js';

export const authRouter = Router();

function hashToken(raw: string): string {
  return crypto.createHash('sha256').update(raw).digest('hex');
}

function setRefreshCookie(res: import('express').Response, rawToken: string): void {
  res.cookie('assessiq_refresh', rawToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.NODE_ENV === 'production',
    maxAge: env.JWT_REFRESH_TTL_DAYS * 24 * 60 * 60 * 1000,
    path: '/api/auth',
  });
}

// Public registration ALWAYS creates a Teacher account (never an Admin)
authRouter.post('/register', validateBody(RegisterSchema), async (req, res) => {
  const { name, email, mobile, institution, department, password } = req.body;
  const existing = await UserModel.findOne({ email });
  if (existing) {
    res.status(409).json({ error: 'An account with this email already exists' });
    return;
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await UserModel.create({
    name,
    email,
    mobile: mobile || '',
    institution,
    department,
    passwordHash,
    role: 'teacher',
    status: 'active',
    addedBy: 'self-register',
  });

  await recordAuditLog({
    actor: email,
    action: 'USER_REGISTERED',
    entity: `user:${user._id}`,
    after: { role: 'teacher', institution },
    ip: req.ip,
  });

  const accessToken = signAccessToken({
    sub: String(user._id),
    email: user.email,
    role: user.role,
    name: user.name,
  });

  const rawRefresh = crypto.randomBytes(40).toString('hex');
  await RefreshTokenModel.create({
    userId: user._id,
    tokenHash: hashToken(rawRefresh),
    expiresAt: new Date(Date.now() + env.JWT_REFRESH_TTL_DAYS * 24 * 60 * 60 * 1000),
  });
  setRefreshCookie(res, rawRefresh);

  res.status(201).json({
    accessToken,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      institution: user.institution,
      department: user.department,
      role: user.role,
      isPrimaryAdmin: user.isPrimaryAdmin,
    },
  });
});

// Password-locked Sign In (returns JWT + rotating refresh cookie directly)
authRouter.post('/login', validateBody(LoginSchema), async (req, res) => {
  const { email, password } = req.body;
  const user = await UserModel.findOne({ email });
  if (!user) {
    res.status(401).json({ error: 'Invalid email or password' });
    return;
  }

  if (user.status === 'suspended') {
    res.status(403).json({ error: 'Account suspended by Administrator' });
    return;
  }

  const validPass = await bcrypt.compare(password, user.passwordHash);
  if (!validPass) {
    await recordAuditLog({
      actor: email,
      action: 'LOGIN_FAILED_PASSWORD',
      entity: `user:${user._id}`,
      ip: req.ip,
    });
    res.status(401).json({ error: 'Invalid email or password' });
    return;
  }

  user.lastLogin = new Date();
  await user.save();

  const accessToken = signAccessToken({
    sub: String(user._id),
    email: user.email,
    role: user.role,
    name: user.name,
  });

  const rawRefresh = crypto.randomBytes(40).toString('hex');
  await RefreshTokenModel.create({
    userId: user._id,
    tokenHash: hashToken(rawRefresh),
    expiresAt: new Date(Date.now() + env.JWT_REFRESH_TTL_DAYS * 24 * 60 * 60 * 1000),
  });
  setRefreshCookie(res, rawRefresh);

  await recordAuditLog({
    actor: user.email,
    action: 'LOGIN_SUCCESS',
    entity: `user:${user._id}`,
    after: { role: user.role },
    ip: req.ip,
  });

  res.json({
    accessToken,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      mobile: user.mobile,
      institution: user.institution,
      department: user.department,
      role: user.role,
      isPrimaryAdmin: user.isPrimaryAdmin,
    },
  });
});

// Rotating Refresh Token
authRouter.post('/refresh', async (req, res) => {
  const raw = req.cookies?.assessiq_refresh as string | undefined;
  if (!raw) {
    res.status(401).json({ error: 'Refresh token missing' });
    return;
  }

  const existing = await RefreshTokenModel.findOne({ tokenHash: hashToken(raw) });
  if (!existing || existing.revoked || existing.expiresAt < new Date()) {
    res.status(401).json({ error: 'Refresh token invalid or expired' });
    return;
  }

  existing.revoked = true;
  await existing.save();

  const user = await UserModel.findById(existing.userId);
  if (!user || user.status === 'suspended') {
    res.status(403).json({ error: 'Account unavailable' });
    return;
  }

  const newRaw = crypto.randomBytes(40).toString('hex');
  await RefreshTokenModel.create({
    userId: user._id,
    tokenHash: hashToken(newRaw),
    expiresAt: new Date(Date.now() + env.JWT_REFRESH_TTL_DAYS * 24 * 60 * 60 * 1000),
  });
  setRefreshCookie(res, newRaw);

  const accessToken = signAccessToken({
    sub: String(user._id),
    email: user.email,
    role: user.role,
    name: user.name,
  });
  res.json({ accessToken });
});

authRouter.post('/logout', async (req, res) => {
  const raw = req.cookies?.assessiq_refresh as string | undefined;
  if (raw) {
    await RefreshTokenModel.updateOne({ tokenHash: hashToken(raw) }, { $set: { revoked: true } });
  }
  res.clearCookie('assessiq_refresh', { path: '/api/auth' });
  res.json({ ok: true });
});

authRouter.get('/me', requireAuth, async (req, res) => {
  const user = await UserModel.findById(req.user!.sub).select('-passwordHash');
  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }
  res.json({ user });
});
