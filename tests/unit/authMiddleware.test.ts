import type { NextFunction, Request, Response } from 'express';
import { describe, expect, it } from 'vitest';
import { requireAuth, requireRole, signAccessToken } from '../../apps/api/src/middleware/auth.js';

function mockRes() {
  const res: Partial<Response> & { statusCode: number; body: unknown } = {
    statusCode: 200,
    body: null,
    status(code: number) {
      this.statusCode = code;
      return this as Response;
    },
    json(payload: unknown) {
      this.body = payload;
      return this as Response;
    },
  };
  return res as Response & { statusCode: number; body: unknown };
}

describe('Auth & RBAC Middleware', () => {
  it('rejects requests without Bearer token with 401', () => {
    const req = { headers: {} } as Request;
    const res = mockRes();
    let called = false;
    requireAuth(req, res, (() => {
      called = true;
    }) as NextFunction);

    expect(called).toBe(false);
    expect(res.statusCode).toBe(401);
  });

  it('allows admin token through requireRole("admin") and blocks teacher token with 403', () => {
    const teacherToken = signAccessToken({
      sub: 'u1',
      email: 'teacher@stxavier.edu',
      role: 'teacher',
      name: 'Teacher',
    });
    const adminToken = signAccessToken({
      sub: 'u2',
      email: 'admin@stxavier.edu',
      role: 'admin',
      name: 'Admin',
    });

    const adminOnly = requireRole('admin');

    // Teacher request -> 403
    const reqTeacher = { headers: { authorization: `Bearer ${teacherToken}` } } as Request;
    const resTeacher = mockRes();
    let teacherAllowed = false;
    requireAuth(reqTeacher, resTeacher, (() => {
      adminOnly(reqTeacher, resTeacher, (() => {
        teacherAllowed = true;
      }) as NextFunction);
    }) as NextFunction);
    expect(teacherAllowed).toBe(false);
    expect(resTeacher.statusCode).toBe(403);

    // Admin request -> allowed
    const reqAdmin = { headers: { authorization: `Bearer ${adminToken}` } } as Request;
    const resAdmin = mockRes();
    let adminAllowed = false;
    requireAuth(reqAdmin, resAdmin, (() => {
      adminOnly(reqAdmin, resAdmin, (() => {
        adminAllowed = true;
      }) as NextFunction);
    }) as NextFunction);
    expect(adminAllowed).toBe(true);
    expect(resAdmin.statusCode).toBe(200);
  });
});
