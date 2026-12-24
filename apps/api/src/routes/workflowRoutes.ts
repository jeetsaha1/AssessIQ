import { Router } from 'express';
import { z } from 'zod';
import { ScriptBatchUploadSchema, SubjectCodeSchema } from '@aims/shared';
import { requireAuth, validateBody } from '../middleware/auth.js';
import { StudentScriptRecordModel, UserModel } from '../models/index.js';
import { recordAuditLog } from '../services/auditService.js';

export const workflowRouter = Router();

workflowRouter.use(requireAuth);

// List teachers & their unique subject codes for multi-subject routing
workflowRouter.get('/teacher-subjects', async (_req, res) => {
  const teachers = await UserModel.find({
    status: 'active',
    subjectCode: { $exists: true, $ne: '' },
  })
    .select('name email role department subjectName subjectCode')
    .sort({ subjectCode: 1 });

  res.json({ teachers });
});

// Fetch persisted student answer copies (with 10-digit enrollment numbers & subject separation)
workflowRouter.get('/scripts', async (req, res) => {
  const filter: Record<string, unknown> = {};
  if (typeof req.query.subjectCode === 'string' && req.query.subjectCode.trim()) {
    filter.subjectCode = req.query.subjectCode.trim().toUpperCase();
  }
  if (typeof req.query.enrollmentNumber === 'string' && req.query.enrollmentNumber.trim()) {
    filter.enrollmentNumber = req.query.enrollmentNumber.trim();
  }
  const records = await StudentScriptRecordModel.find(filter).sort({ createdAt: -1 }).limit(300);
  res.json({ scripts: records });
});

// Persist batch of uploaded answer copies, validate 10-digit enrollment numbers, and separate by unique teacher subject code
workflowRouter.post('/scripts/batch', validateBody(ScriptBatchUploadSchema), async (req, res) => {
  const items = req.body.scripts as z.infer<typeof ScriptBatchUploadSchema>['scripts'];
  const uniqueCodes = Array.from(new Set(items.map((s) => s.subjectCode)));

  const matchedTeachers = await UserModel.find({
    subjectCode: { $in: uniqueCodes },
    status: 'active',
  }).select('name email subjectCode subjectName');

  const teacherByCode = new Map(
    matchedTeachers.map((t) => [String(t.subjectCode).toUpperCase(), t])
  );

  const savedRecords = [];
  for (const item of items) {
    const owner = teacherByCode.get(item.subjectCode.toUpperCase());
    const doc = await StudentScriptRecordModel.findOneAndUpdate(
      {
        examKey: item.examKey,
        enrollmentNumber: item.enrollmentNumber,
        subjectCode: item.subjectCode.toUpperCase(),
      },
      {
        $set: {
          examName: item.examName,
          studentName: item.studentName,
          rollNumber: item.rollNumber,
          enrollmentNumber: item.enrollmentNumber,
          subjectCode: item.subjectCode.toUpperCase(),
          subjectName: item.subjectName || owner?.subjectName || '',
          fileName: item.fileName,
          uploadedByEmail: req.user!.email,
          assignedTeacherEmail: owner?.email || '',
          assignedTeacherName: owner?.name || '',
          processingStatus: 'Uploaded',
          progress: 25,
        },
      },
      { upsert: true, new: true, runValidators: true }
    );
    savedRecords.push(doc);
  }

  await recordAuditLog({
    actor: req.user!.email,
    action: 'SCRIPTS_BATCH_SAVED',
    entity: `batch:${savedRecords.length}`,
    after: {
      count: savedRecords.length,
      subjectCodes: uniqueCodes,
      enrollmentNumbers: items.map((i) => i.enrollmentNumber),
    },
    ip: req.ip,
  });

  res.status(201).json({
    savedCount: savedRecords.length,
    scripts: savedRecords,
  });
});

// Verify a student's answer copy against the signed-in teacher's unique subject code
workflowRouter.post('/scripts/:id/verify-subject', async (req, res) => {
  const script = await StudentScriptRecordModel.findById(req.params.id);
  if (!script) {
    res.status(404).json({ error: 'Student script record not found' });
    return;
  }

  const actorUser = await UserModel.findById(req.user!.sub);
  if (!actorUser) {
    res.status(401).json({ error: 'User account not found' });
    return;
  }

  const actorCode = (actorUser.subjectCode || '').toUpperCase();
  const scriptCode = (script.subjectCode || '').toUpperCase();

  if (actorUser.role !== 'admin' && actorCode !== scriptCode) {
    res.status(403).json({
      error: `Subject verification blocked: Copy belongs to subject code ${scriptCode}, whereas your unique subject code is ${actorCode || 'UNASSIGNED'}.`,
    });
    return;
  }

  script.subjectVerified = true;
  script.verifiedByEmail = actorUser.email;
  script.verifiedAt = new Date();
  await script.save();

  await recordAuditLog({
    actor: actorUser.email,
    action: 'SUBJECT_CODE_VERIFIED',
    entity: `script:${script._id}`,
    after: {
      enrollmentNumber: script.enrollmentNumber,
      subjectCode: scriptCode,
    },
    ip: req.ip,
  });

  res.json({ script });
});

// Update signed-in teacher's own unique subject code and subject name
workflowRouter.patch(
  '/profile/subject',
  validateBody(
    z.object({
      subjectCode: SubjectCodeSchema,
      subjectName: z.string().trim().min(2).max(120),
    })
  ),
  async (req, res) => {
    const user = await UserModel.findById(req.user!.sub);
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    const code = req.body.subjectCode.trim().toUpperCase();
    const conflict = await UserModel.findOne({ subjectCode: code, _id: { $ne: user._id } });
    if (conflict) {
      res.status(409).json({ error: `Subject code ${code} is already assigned to ${conflict.name}.` });
      return;
    }

    user.subjectCode = code;
    user.subjectName = req.body.subjectName.trim();
    await user.save();

    res.json({
      subjectCode: user.subjectCode,
      subjectName: user.subjectName,
    });
  }
);
