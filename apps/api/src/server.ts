import bcrypt from 'bcryptjs';
import { createApp } from './app.js';
import { connectMongoAtlas } from './config/db.js';
import { env } from './config/env.js';
import { UserModel } from './models/index.js';

async function seedPrimaryAdminIfMissing(): Promise<void> {
  if (!env.SEED_ADMIN_EMAIL || !env.SEED_ADMIN_PASSWORD) return;
  const existing = await UserModel.findOne({ email: env.SEED_ADMIN_EMAIL.toLowerCase() });
  if (existing) return;

  const passwordHash = await bcrypt.hash(env.SEED_ADMIN_PASSWORD, 12);
  await UserModel.create({
    name: env.SEED_ADMIN_NAME,
    email: env.SEED_ADMIN_EMAIL.toLowerCase(),
    mobile: env.SEED_ADMIN_MOBILE,
    institution: "St. Xavier's Institute of Technology",
    department: 'Examination & Academic Administration',
    passwordHash,
    role: 'admin',
    isPrimaryAdmin: true,
    status: 'active',
    addedBy: 'system-bootstrap',
  });
  console.info(`[AssessIQ] Seeded Primary Admin: ${env.SEED_ADMIN_EMAIL}`);
}

async function main() {
  if (env.MONGODB_URI) {
    await connectMongoAtlas(env.MONGODB_URI);
    console.info('[AssessIQ] Connected to MongoDB Atlas');
    await seedPrimaryAdminIfMissing();
  } else {
    console.warn('[AssessIQ] MONGODB_URI not set — API starting without database connection');
  }

  const app = createApp();
  app.listen(env.PORT, () => {
    console.info(`[AssessIQ API] Listening on http://localhost:${env.PORT}`);
  });
}

main().catch((err) => {
  console.error('[AssessIQ API] Fatal startup error:', err);
  process.exit(1);
});
