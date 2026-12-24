import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { LoginSchema, RegisterSchema } from '@aims/shared';
import { env } from '../config/env.js';
import { requireAuth, signAccessToken, validateBody } from '../middleware/auth.js';
import { RefreshTokenModel, UserModel } from '../models/index.js';
import { recordAuditLog } from '../services/auditService.js';

export const authRouter = Router();

type PortalKind = 'teacher' | 'admin';

function resolvePortal(raw: unknown): PortalKind {
  return raw === 'admin' ? 'admin' : 'teacher';
}

function cookieNameForPortal(portal: PortalKind): string {
  return portal === 'admin' ? 'assessiq_admin_refresh' : 'assessiq_teacher_refresh';
}

function hashToken(raw: string): string {
  return crypto.createHash('sha256').update(raw).digest('hex');
}

function refreshCookieOptions() {
  const sameSite: 'lax' | 'strict' | 'none' =
    env.COOKIE_SAME_SITE ?? (env.NODE_ENV === 'production' ? 'none' : 'lax');
  const secure = env.NODE_ENV === 'production' || sameSite === 'none';
  return {
    httpOnly: true,
    sameSite,
    secure,
    path: '/api/auth',
  };
}

function setRefreshCookie(res: import('express').Response, portal: PortalKind, rawToken: string): void {
  res.cookie(cookieNameForPortal(portal), rawToken, {
    ...refreshCookieOptions(),
    maxAge: env.JWT_REFRESH_TTL_DAYS * 24 * 60 * 60 * 1000,
  });
}

// Public registration ALWAYS creates a Teacher account (never an Admin)
authRouter.post('/register', validateBody(RegisterSchema), async (req, res) => {
  const { name, email, mobile, institution, department, subjectName, subjectCode, password } = req.body;
  const existing = await UserModel.findOne({ email });
  if (existing) {
    res.status(409).json({ error: 'An account with this email already exists' });
    return;
  }

  const normalizedSubjectCode = subjectCode ? subjectCode.trim().toUpperCase() : undefined;
  if (normalizedSubjectCode) {
    const codeOwner = await UserModel.findOne({ subjectCode: normalizedSubjectCode });
    if (codeOwner) {
      res.status(409).json({
        error: `Subject code ${normalizedSubjectCode} is already assigned to ${codeOwner.name}. Each teacher must have a unique subject code.`,
      });
      return;
    }
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await UserModel.create({
    name,
    email,
    mobile: mobile || '',
    institution,
    department,
    subjectName: subjectName || '',
    ...(normalizedSubjectCode ? { subjectCode: normalizedSubjectCode } : {}),
    passwordHash,
    role: 'teacher',
    status: 'active',
    addedBy: 'self-register',
  });

  await recordAuditLog({
    actor: email,
    action: 'USER_REGISTERED',
    entity: `user:${user._id}`,
    after: { role: 'teacher', institution, subjectCode: normalizedSubjectCode || '' },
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
  setRefreshCookie(res, 'teacher', rawRefresh);

  res.status(201).json({
    accessToken,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      institution: user.institution,
      department: user.department,
      subjectName: user.subjectName || '',
      subjectCode: user.subjectCode || '',
      role: user.role,
      isPrimaryAdmin: user.isPrimaryAdmin,
    },
  });
});

// Password-locked Sign In (supports independent teacher and admin portal cookies)
authRouter.post('/login', validateBody(LoginSchema), async (req, res) => {
  const { email, password, portal } = req.body;
  const portalKind = resolvePortal(portal);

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
      after: { portal: portalKind },
      ip: req.ip,
    });
    res.status(401).json({ error: 'Invalid email or password' });
    return;
  }

  // Admin portal strictly blocks non-admin Teachers
  if (portalKind === 'admin' && user.role !== 'admin') {
    await recordAuditLog({
      actor: email,
      action: 'LOGIN_FAILED_PASSWORD',
      entity: `user:${user._id}`,
      after: { portal: 'admin', reason: 'teacher_blocked_from_admin_portal' },
      ip: req.ip,
    });
    res.status(403).json({ error: 'Access Denied: Admin Portal is restricted to Administrators only.' });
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
  setRefreshCookie(res, portalKind, rawRefresh);

  await recordAuditLog({
    actor: user.email,
    action: 'LOGIN_SUCCESS',
    entity: `user:${user._id}`,
    after: { role: user.role, portal: portalKind },
    ip: req.ip,
  });

  res.json({
    accessToken,
    portal: portalKind,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      mobile: user.mobile,
      institution: user.institution,
      department: user.department,
      subjectName: user.subjectName || '',
      subjectCode: user.subjectCode || '',
      role: user.role,
      isPrimaryAdmin: user.isPrimaryAdmin,
    },
  });
});

// Rotating Refresh Token (isolated per portal)
authRouter.post('/refresh', async (req, res) => {
  const portalKind = resolvePortal(req.query.portal ?? req.body?.portal);
  const cookieName = cookieNameForPortal(portalKind);
  const raw = req.cookies?.[cookieName] as string | undefined;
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

  if (portalKind === 'admin' && user.role !== 'admin') {
    res.status(403).json({ error: 'Administrator privileges required' });
    return;
  }

  const newRaw = crypto.randomBytes(40).toString('hex');
  await RefreshTokenModel.create({
    userId: user._id,
    tokenHash: hashToken(newRaw),
    expiresAt: new Date(Date.now() + env.JWT_REFRESH_TTL_DAYS * 24 * 60 * 60 * 1000),
  });
  setRefreshCookie(res, portalKind, newRaw);

  const accessToken = signAccessToken({
    sub: String(user._id),
    email: user.email,
    role: user.role,
    name: user.name,
  });
  res.json({
    accessToken,
    portal: portalKind,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      mobile: user.mobile,
      institution: user.institution,
      department: user.department,
      subjectName: user.subjectName || '',
      subjectCode: user.subjectCode || '',
      role: user.role,
      isPrimaryAdmin: user.isPrimaryAdmin,
    },
  });
});

authRouter.post('/logout', async (req, res) => {
  const portalKind = resolvePortal(req.query.portal ?? req.body?.portal);
  const cookieName = cookieNameForPortal(portalKind);
  const raw = req.cookies?.[cookieName] as string | undefined;
  if (raw) {
    await RefreshTokenModel.updateOne({ tokenHash: hashToken(raw) }, { $set: { revoked: true } });
  }
  res.clearCookie(cookieName, refreshCookieOptions());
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
