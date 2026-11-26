import { notify } from '../advanced/notifications.js';
import { Router } from 'express';
import { route } from '../core/routes.js';
import { found } from '../core/errors.js';
import { paginate } from '../core/repository.js';
import { Category, Course } from '../db/catalog.js';
import { Payment, Subscription } from '../db/commerce.js';
import { ContactMessage, ModerationReport, PlatformSetting, AuditLog } from '../db/admin.js';
import { User } from '../db/identity.js';
import { Enrollment } from '../db/learning.js';
import { audit, changeStatus } from '../identity/service.js';
export const admin = Router();
route(admin, 'contact', async (_c, b) => {
  await ContactMessage.create(b);
  return { acknowledged: true };
});
route(admin, 'inbox', async (_c, _b, q) => paginate(ContactMessage, {}, q));
route(admin, 'adminPayments', async (_c, _b, q) => paginate(Payment, {}, q));
route(admin, 'adminSubscriptions', async (_c, _b, q) => paginate(Subscription, {}, q));
route(admin, 'users', async (_c, _b, q) =>
  paginate(
    User,
    { ...(q.role ? { role: q.role } : {}), ...(q.search ? { $text: { $search: q.search } } : {}) },
    q,
  ),
);
route(admin, 'approveInstructor', async (c) => {
  const user = found(
    await User.findOneAndUpdate(
      { _id: c.id, role: 'INSTRUCTOR', verified: true, status: 'active' },
      { approved: true },
      { new: true },
    ),
  );
  await notify(
    user.id,
    'instructor',
    'Your instructor account is approved.',
    'instructor-approved',
  );
  await audit(c, 'instructor.approve', c.id);
  return user;
});
route(admin, 'accountStatus', async (c, b) => changeStatus(c, c.id, b.status));
route(admin, 'createCategory', async (c, b) => {
  const row = await Category.create(b);
  await audit(c, 'category.create', row.id);
  return row;
});
route(admin, 'editCategory', async (c, b) => {
  const row = found(await Category.findByIdAndUpdate(c.id, b, { new: true }));
  await audit(c, 'category.edit', c.id);
  return row;
});
route(admin, 'moderationQueue', async (_c, _b, q) =>
  paginate(Course, { status: q.status ?? 'pending' }, q),
);
route(admin, 'feature', async (c, b) => {
  const row = found(
    await Course.findOneAndUpdate({ _id: c.id, status: 'published' }, b, { new: true }),
  );
  await audit(c, 'course.feature', c.id);
  return row;
});
route(admin, 'adminEnrollments', async (_c, _b, q) => paginate(Enrollment, {}, q));
route(admin, 'enrollmentStatus', async (c, b) => {
  const row = found(await Enrollment.findById(c.id));
  row.status = b.status === 'active' && row.percent === 100 ? 'completed' : b.status;
  await row.save();
  await audit(c, 'enrollment.' + b.status, c.id);
  return row;
});
route(admin, 'saveSetting', async (c, b) => {
  const setting = await PlatformSetting.findOneAndUpdate(
    { key: b.key },
    { $set: { value: b.value } },
    { upsert: true, new: true },
  );
  await audit(c, 'setting.update', b.key);
  return setting;
});
route(admin, 'settings', async (_c, _b, q) =>
  paginate(PlatformSetting, { key: { $not: /^_/ } }, q),
);
route(admin, 'audits', async (_c, _b, q) => paginate(AuditLog, {}, q));
route(admin, 'report', async (c, b) => {
  found(await Course.findOne({ _id: c.id, status: 'published' }));
  return ModerationReport.create({ ...b, userId: c.actor.userId, courseId: c.id });
});
route(admin, 'reports', async (_c, _b, q) => paginate(ModerationReport, {}, q));
route(admin, 'resolve', async (c, b) => {
  const row = found(
    await ModerationReport.findOneAndUpdate(
      { _id: c.id, status: 'open' },
      { $set: b },
      { new: true },
    ),
  );
  await audit(c, 'report.' + b.status, c.id);
  return row;
});
