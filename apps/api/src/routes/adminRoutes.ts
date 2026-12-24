import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { z } from 'zod';
import { AdminCreateUserSchema, SubjectCodeSchema, USER_ROLES } from '@aims/shared';
import { requireAuth, requireRole, validateBody } from '../middleware/auth.js';
import { AuditLogModel, UserModel } from '../models/index.js';
import { recordAuditLog } from '../services/auditService.js';

export const adminRouter = Router();

// All routes in /api/admin require authenticated Admin role
adminRouter.use(requireAuth, requireRole('admin'));

adminRouter.get('/users', async (_req, res) => {
  const users = await UserModel.find().select('-passwordHash').sort({ createdAt: -1 });
  res.json({ users });
});

adminRouter.get('/activity', async (_req, res) => {
  const logs = await AuditLogModel.find({
    action: {
      $in: [
        'LOGIN_SUCCESS',
        'LOGIN_FAILED_PASSWORD',
        'USER_REGISTERED',
        'ADMIN_CREATED_USER',
        'ADMIN_CHANGED_ROLE',
        'ADMIN_CHANGED_STATUS',
      ],
    },
  })
    .sort({ at: -1 })
    .limit(50);
  res.json({ logs });
});

// Only an existing Admin can create another Admin (or Teacher)
adminRouter.post('/users', validateBody(AdminCreateUserSchema), async (req, res) => {
  const { name, email, mobile, department, subjectName, subjectCode, role, temporaryPassword } = req.body;

  const existing = await UserModel.findOne({ email });
  if (existing) {
    res.status(409).json({ error: 'A user with this email already exists' });
    return;
  }

  const normalizedSubjectCode = subjectCode ? subjectCode.trim().toUpperCase() : undefined;
  if (normalizedSubjectCode) {
    const codeOwner = await UserModel.findOne({ subjectCode: normalizedSubjectCode });
    if (codeOwner) {
      res.status(409).json({
        error: `Subject code ${normalizedSubjectCode} is already assigned to ${codeOwner.name}.`,
      });
      return;
    }
  }

  const creator = await UserModel.findById(req.user!.sub);
  const passwordToHash = temporaryPassword || 'TempAssessIQ@2026';
  const passwordHash = await bcrypt.hash(passwordToHash, 12);

  const created = await UserModel.create({
    name,
    email,
    mobile,
    institution: creator?.institution || 'AssessIQ Institution',
    department,
    subjectName: subjectName || '',
    ...(normalizedSubjectCode ? { subjectCode: normalizedSubjectCode } : {}),
    passwordHash,
    role,
    status: 'active',
    addedBy: req.user!.email,
  });

  await recordAuditLog({
    actor: req.user!.email,
    action: 'ADMIN_CREATED_USER',
    entity: `user:${created._id}`,
    after: { email, role, department, subjectCode: normalizedSubjectCode || '' },
    ip: req.ip,
  });

  res.status(201).json({
    user: {
      id: created._id,
      name: created.name,
      email: created.email,
      mobile: created.mobile,
      department: created.department,
      subjectName: created.subjectName || '',
      subjectCode: created.subjectCode || '',
      role: created.role,
      status: created.status,
      addedBy: created.addedBy,
    },
  });
});

adminRouter.patch(
  '/users/:id/subject',
  validateBody(
    z.object({
      subjectCode: z.union([SubjectCodeSchema, z.literal('')]),
      subjectName: z.string().trim().max(120).optional().default(''),
    })
  ),
  async (req, res) => {
    const target = await UserModel.findById(req.params.id);
    if (!target) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    const code = req.body.subjectCode ? req.body.subjectCode.trim().toUpperCase() : '';
    if (code) {
      const conflict = await UserModel.findOne({ subjectCode: code, _id: { $ne: target._id } });
      if (conflict) {
        res.status(409).json({ error: `Subject code ${code} is already owned by ${conflict.name}.` });
        return;
      }
      target.subjectCode = code;
    } else {
      target.subjectCode = undefined;
    }
    target.subjectName = req.body.subjectName || '';
    await target.save();

    res.json({
      id: target._id,
      subjectCode: target.subjectCode || '',
      subjectName: target.subjectName || '',
    });
  }
);

adminRouter.patch(
  '/users/:id/role',
  validateBody(z.object({ role: z.enum(USER_ROLES) })),
  async (req, res) => {
    const target = await UserModel.findById(req.params.id);
    if (!target) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    if (target.isPrimaryAdmin) {
      res.status(403).json({ error: 'Primary Administrator role cannot be modified' });
      return;
    }

    const beforeRole = target.role;
    target.role = req.body.role;
    await target.save();

    await recordAuditLog({
      actor: req.user!.email,
      action: 'ADMIN_CHANGED_ROLE',
      entity: `user:${target._id}`,
      before: { role: beforeRole },
      after: { role: target.role },
      ip: req.ip,
    });

    res.json({ id: target._id, role: target.role });
  }
);

adminRouter.patch(
  '/users/:id/status',
  validateBody(z.object({ status: z.enum(['active', 'suspended']) })),
  async (req, res) => {
    const target = await UserModel.findById(req.params.id);
    if (!target) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    if (target.isPrimaryAdmin) {
      res.status(403).json({ error: 'Primary Administrator cannot be suspended' });
      return;
    }

    const beforeStatus = target.status;
    target.status = req.body.status;
    await target.save();

    await recordAuditLog({
      actor: req.user!.email,
      action: 'ADMIN_CHANGED_STATUS',
      entity: `user:${target._id}`,
      before: { status: beforeStatus },
      after: { status: target.status },
      ip: req.ip,
    });

    res.json({ id: target._id, status: target.status });
  }
);
