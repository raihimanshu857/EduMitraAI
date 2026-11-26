import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';

import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { io as socketClient } from 'socket.io-client';
import type { Express } from 'express';
import { startDependencies } from './dependencies.js';
import { TestTutor, TestGateway } from './providers.js';
import {
  operations,
  type Operation,
  type Input,
  type Output,
} from '../packages/shared/src/contracts.js';
import {
  difficulty,
  updateMastery,
  streak,
  rankCourse,
  localDay,
} from '../apps/api/src/advanced/algorithm.js';
const ai = new TestTutor(),
  gateway = new TestGateway();
let app: Express,
  services: Awaited<ReturnType<typeof startDependencies>>,
  db: typeof import('../apps/api/src/db/models.js'),
  runtime: typeof import('../apps/api/src/core/runtime.js'),
  execute: typeof import('../apps/worker/src/tasks.js').executeWork;
let student = '',
  other = '',
  admin = '',
  teacher = '',
  userId = '',
  course = '',
  skill = '',
  lesson = '',
  quiz = '',
  enrollment = '',
  paid = '',
  orderId = '',
  paymentId = '',
  certificate = '',
  thread = '',
  convo = '';
async function call<K extends Operation>(
  op: K,
  token = '',
  body: Input<K> = {} as Input<K>,
  id = '',
  status = 200,
) {
  const s = operations[op];
  const r = request(app)
    [s.method](('/api/v1' + s.path).replace(':id', id))
    .set('X-Edumitra-Request', '1');
  if (token) r.set('Authorization', 'Bearer ' + token);
  if (s.method !== 'get') r.send(body);
  const res = await r;
  expect(res.status, op + ' ' + JSON.stringify(res.body.error ?? {})).toBe(status);
  return res.body.data as Output<K>;
}
async function webhook(event: string, id: string, subscription = false, bad = false) {
  const data = JSON.stringify({
    event,
    payload: { [subscription ? 'subscription' : 'payment']: { entity: { id } } },
  });
  return request(app)
    .post('/api/v1/payments/webhook')
    .set('Content-Type', 'application/json')
    .set('x-razorpay-signature', bad ? '0'.repeat(64) : gateway.sign(data, true))
    .send(data);
}
beforeAll(async () => {
  services = await startDependencies();
  Object.assign(process.env, {
    RAZORPAY_MONTHLY_PLAN: 'plan_test_month',
    RAZORPAY_YEARLY_PLAN: 'plan_test_year',
    AI_INPUT_USD_PER_MILLION: '1',
    AI_OUTPUT_USD_PER_MILLION: '2',
  });
  runtime = await import('../apps/api/src/core/runtime.js');
  db = await import('../apps/api/src/db/models.js');
  await runtime.connect();
  await (await import('../apps/api/src/db/migrations.js')).migrate();
  execute = (await import('../apps/worker/src/tasks.js')).executeWork;
  app = (await import('../apps/api/src/app.js')).createApp({
    ai,
    gateway,
    search: async (courseId) => {
      const rows = await db.KnowledgeChunk.find({ courseId });
      return rows.map((r) => ({
        chunkId: r.id,
        lessonId: String(r.lessonId),
        title: 'Number pairs',
        body: r.body,
      }));
    },
  });
  const password = randomUUID(),
    passwordHash = await (
      await import('../apps/api/src/identity/security.js')
    ).hashPassword(password);
  async function account(name: string, role: string) {
    const email = name + '@example.test';
    const u = await db.User.create({
      name,
      email,
      role,
      verified: true,
      approved: true,
      passwordHash,
    });
    return { u, token: (await call('login', '', { email, password })).accessToken };
  }
  const s = await account('Learner', 'STUDENT');
  student = s.token;
  userId = s.u.id;
  other = (await account('Peer', 'STUDENT')).token;
  admin = (await account('Admin', 'ADMIN')).token;
  const t = await account('Teacher', 'INSTRUCTOR');
  teacher = t.token;
  const cat = await db.Category.create({ name: 'Computing', slug: 'computing' });
  skill = (await call('skill', admin, { name: 'Arithmetic', slug: 'arithmetic' }))._id;
  for (const [name, level, price] of [
    ['Number pairs', 'beginner', 0],
    ['Proofs', 'advanced', 0],
    ['Tutored proofs', 'intermediate', 15000],
  ] as const) {
    const c = await db.Course.create({
      ownerId: t.u._id,
      categoryId: cat._id,
      title: name,
      description: 'Study arithmetic',
      tags: ['arithmetic'],
      currency: 'INR',
      amount: price,
      status: 'published',
      skillId: skill,
      difficulty: level,
    });
    if (name === 'Number pairs') course = c.id;
    if (price) paid = c.id;
  }
  const module = await db.CourseModule.create({
    courseId: course,
    title: 'Arithmetic',
    position: 1,
  });
  lesson = (
    await db.Lesson.create({
      courseId: course,
      moduleId: module._id,
      title: 'Number pairs',
      position: 1,
      kind: 'text',
      content: '<p>Two pairs make four objects.</p>',
      skillId: skill,
    })
  ).id;
  const bank = await db.QuestionBank.create({ ownerId: t.u._id, courseId: course, title: 'Exam' });
  const q = await db.Question.create({
    courseId: course,
    bankId: bank._id,
    skillId: skill,
    difficulty: 'advanced',
    kind: 'short',
    prompt: 'How many?',
    answer: 'four',
  });
  quiz = (
    await db.Quiz.create({
      courseId: course,
      title: 'Counting',
      questionIds: [q._id],
      limit: 2,
      duration: 120,
    })
  ).id;
  for (const level of ['beginner', 'intermediate', 'advanced'] as const)
    await call('diagnosticItem', admin, {
      prompt: 'Select the number four (' + level + ')',
      choices: ['4', '5'],
      answer: '4',
      hint: 'Count two pairs',
      difficulty: level,
      skillId: skill,
    });
});
afterAll(async () => {
  if (runtime) await runtime.close();
  if (services) await services.stop();
});
describe.sequential('Phase 2 workflow', () => {
  it('simulates different paths and dated streaks', () => {
    const weak = updateMastery(1, 8),
      strong = updateMastery(8, 8);
    expect(difficulty(weak.mastery)).toBe('beginner');
    expect(difficulty(strong.mastery)).toBe('advanced');
    for (const [learner, preferred] of [
      [weak, 'beginner'],
      [strong, 'advanced'],
    ] as const) {
      const rank = (l: 'beginner' | 'advanced') =>
        rankCourse(learner.mastery, l, false, false, true, 4);
      expect(rank(preferred)).toBeGreaterThan(
        rank(preferred === 'advanced' ? 'beginner' : 'advanced'),
      );
    }
    expect(localDay(new Date('2026-11-24T20:00:00Z'), 'Asia/Kolkata')).toBe('2026-11-25');
    expect(streak(['2026-11-23', '2026-11-24'], '2026-11-25')).toBe(2);
  });
  it('onboards, diagnoses, schedules revision and explains a changed path', async () => {
    await call('preferences', student, {
      goals: ['arithmetic'],
      preferredFormats: ['text'],
      timezone: 'Asia/Kolkata',
      dailyMinutes: 30,
      weeklyDays: 4,
      leaderboard: true,
      reminders: true,
      emails: false,
    });
    expect((await call('learnerProfile', student)).dailyMinutes).toBe(30);
    const cold = await call('recommendations', student);
    expect(cold[0]?.courseId).toBe(course);
    const d = await call('diagnose', student);
    expect(d.items[0]).not.toHaveProperty('answer');
    await call('diagnosticHint', student, { itemId: d.items[0]!._id }, d.attemptId);
    const results = await call('submitDiagnostic', student, {
      attemptId: d.attemptId,
      answers: d.items.map(() => '4'),
    });
    expect(results[0]!.confidence).toBeGreaterThan(0);
    await call(
      'submitDiagnostic',
      student,
      { attemptId: d.attemptId, answers: d.items.map(() => '4') },
      '',
      404,
    );
    expect(await call('revisions', student)).toHaveLength(1);
    const rec = await call('recommendations', student);
    expect(rec[0]?.courseId).not.toBe(cold[0]?.courseId);
    await call('feedback', student, { feedback: 'dismiss' }, rec[0]!._id);
    expect((await call('path', student)).some((s) => s.courseId === rec[0]!.courseId)).toBe(false);
    await call('dailyPlan', student);
  });
  it('updates quiz mastery and awards certificate only after the graded work', async () => {
    enrollment = (await call('enroll', student, {}, course))._id;
    const b = { key: randomUUID(), seconds: 42, position: 0, completed: true };
    await call('track', student, b, lesson);
    await call('track', student, b, lesson);
    await execute('certificate', enrollment);
    expect(await db.Certificate.countDocuments()).toBe(0);
    const attempt = await call('startQuiz', student, {}, quiz, 201);
    await call('aiChat', student, { courseId: course, message: 'Help me' }, '', 409);
    const before = (await call('masteries', student))[0]!.score;
    await call('submitQuiz', student, { answers: ['four'] }, attempt.attempt._id);
    expect((await call('masteries', student))[0]!.score).toBeGreaterThan(before);
    await execute('reward', userId);
    await execute('certificate', enrollment);
    await execute('certificate', enrollment);
    const certs = await call('certificates', student);
    expect(certs).toHaveLength(1);
    certificate = certs[0]!._id;
    expect((await call('verifyCert', '', {}, certificate)).valid).toBe(true);
    const pdf = await request(app)
      .get('/api/v1/certificates/' + certificate + '/download')
      .set('Authorization', 'Bearer ' + student);
    expect(pdf.status).toBe(200);
    expect(pdf.body.subarray(0, 5).toString()).toBe('%PDF-');
    expect(
      (
        await request(app)
          .get('/api/v1/certificates/' + certificate + '/download')
          .set('Authorization', 'Bearer ' + other)
      ).status,
    ).toBe(404);
    const reward = await call('rewards', student);
    expect(reward.xp).toBe(10);
    expect(reward.badges).toContain('Course finisher');
    expect((await call('studentAnalytics', student)).metrics.learningSeconds).toBe(42);
  });
  it('ingests versioned content and exercises tutoring, SSE, isolation and quota', async () => {
    const { ingest } = await import('../apps/api/src/advanced/rag.js');
    await ingest(course, ai);
    await ingest(course, ai);
    expect(await db.KnowledgeChunk.countDocuments({ courseId: course })).toBe(1);
    await call('aiChat', other, { courseId: course, message: 'Explain pairs' }, '', 404);
    const result = await call('aiChat', student, { courseId: course, message: 'Explain pairs' });
    expect(result.grounded).toBe(true);
    expect(result.sources[0]?.lessonId).toBe(lesson);
    convo = result.conversationId;
    expect((await call('conversation', student, {}, convo)).messages).toHaveLength(2);
    await call('conversation', other, {}, convo, 404);
    const stream = await request(app)
      .post('/api/v1/ai/chat')
      .set('Accept', 'text/event-stream')
      .set('Authorization', 'Bearer ' + student)
      .set('X-Edumitra-Request', '1')
      .send({ courseId: course, conversationId: convo, message: 'Give an example' });
    expect(stream.text).toContain('event: delta');
    expect(stream.text).toContain('event: done');
    expect((await call('aiUsage', student)).output).toBe(24);
    const quota = await db.AIQuota.findOne({ userId }).orFail();
    await db.AIQuota.updateOne({ _id: quota._id }, { tokens: 60000 });
    await call('flashcards', student, { courseId: course, message: 'Make cards' }, '', 429);
    await db.AIQuota.updateOne({ _id: quota._id }, { tokens: 0 });
  });
  it('verifies prices, signatures, failed payments, webhook replay and reconciliation', async () => {
    await call('coupon', admin, {
      code: 'STUDY',
      currency: 'INR',
      discountMinor: 500,
      expiresAt: new Date(Date.now() + 86400000).toISOString(),
    });
    expect(
      (await call('validateCoupon', student, { courseId: paid, coupon: 'STUDY' })).amount,
    ).toBe(14500);
    const key = randomUUID();
    const order = await call('buy', student, { courseId: paid, key, coupon: 'STUDY' });
    orderId = order._id;
    expect((await call('buy', student, { courseId: paid, key, coupon: 'STUDY' }))._id).toBe(
      orderId,
    );
    await call('receipt', other, {}, orderId, 404);
    const p = gateway.charge(order.providerId!, 'failed', 14500, 'INR');
    paymentId = p.id;
    await call(
      'verifyPayment',
      student,
      { orderId, paymentId: p.id, signature: '0'.repeat(64) },
      '',
      400,
    );
    expect((await webhook('payment.failed', p.id, false, true)).status).toBe(400);
    expect((await webhook('payment.failed', p.id)).status).toBe(200);
    expect(await db.Enrollment.exists({ courseId: paid })).toBeNull();
    p.status = 'captured';
    const signature = gateway.sign(order.providerId + '|' + p.id);
    await call('verifyPayment', student, { orderId, paymentId: p.id, signature });
    await webhook('payment.captured', p.id);
    await webhook('payment.captured', p.id);
    await (await import('../apps/api/src/advanced/commerce.js')).reconcile(gateway, orderId);
    expect(await db.Payment.countDocuments({ orderId })).toBe(1);
    expect(await db.Enrollment.countDocuments({ courseId: paid })).toBe(1);
    expect((await call('adminAnalytics', admin)).metrics.verifiedRevenueMinor_INR).toBe(14500);
  });
  it('refunds only through an administrator and synchronizes subscription access', async () => {
    const refund = await call('requestRefund', student, { orderId });
    await call('processRefund', student, {}, refund._id, 403);
    expect((await call('processRefund', admin, {}, refund._id)).status).toBe('processed');
    await webhook('payment.captured', paymentId);
    expect((await db.Enrollment.findOne({ courseId: paid }))?.status).toBe('revoked');
    expect(await call('plans')).toHaveLength(2);
    const sub = await call('subscribe', student, { frequency: 'monthly' });
    const live = gateway.subs.get(sub.providerId)!;
    live.status = 'active';
    live.current_end = Math.floor(Date.now() / 1000) + 86400;
    await webhook('subscription.activated', live.id, true);
    expect((await call('aiUsage', student)).dailyLimit).toBe(120000);
    expect((await call('cancelSubscription', student)).status).toBe('ended');
    expect((await call('aiUsage', student)).dailyLimit).toBe(60000);
  });
  it('delivers committed notification and authorized discussion events across Redis', async () => {
    const http = app.listen(0, '127.0.0.1');
    await once(http, 'listening');
    const stop = await (await import('../apps/api/src/advanced/realtime.js')).realtime(http);
    const addr = http.address();
    if (!addr || typeof addr === 'string') throw Error('Missing socket port');
    const socket = socketClient('http://127.0.0.1:' + addr.port, {
      auth: { token: student },
      transports: ['websocket'],
      reconnection: false,
    });
    try {
      await new Promise<void>((r) => socket.once('connect', r));
      expect(await socket.timeout(3000).emitWithAck('course:join', course)).toEqual({ ok: true });
      expect(await socket.timeout(3000).emitWithAck('course:join', paid)).toEqual({ ok: false });
      thread = (await call('discuss', student, { title: 'Pairs', body: '<b>Discuss</b>' }, course))
        ._id;
      const discussion = new Promise<unknown>((r) => socket.once('discussion', r));
      await execute('discussion', thread);
      expect(await discussion).toEqual({ id: thread });
      const n = (await call('notifications', student))[0]!;
      const notice = new Promise<unknown>((r) => socket.once('notification', r));
      await execute('notify', n._id);
      expect(await notice).toEqual({ id: n._id });
      await call('readNotice', other, {}, n._id, 404);
      await call('readAll', student);
      await call('flag', student, { reason: 'Review' }, thread);
      await call('moderate', admin, {}, thread);
      expect(await call('discussions', student, {}, course)).toHaveLength(0);
    } finally {
      socket.close();
      await stop();
    }
  });
  it('selects revision items at the demonstrated level and enforces the due date', async () => {
    const schedule = (await call('revisions', student))[0]!;
    await call('startRevision', student, {}, schedule._id, 404);
    await db.RevisionSchedule.updateOne(
      { _id: schedule._id },
      { dueAt: new Date(Date.now() - 1000) },
    );
    const review = await call('startRevision', student, {}, schedule._id);
    const level = (await call('masteries', student))[0]!.difficulty;
    expect(review.items.every((i) => i.difficulty === level)).toBe(true);
    await call('submitDiagnostic', student, {
      attemptId: review.attemptId,
      answers: review.items.map(() => '5'),
    });
    expect((await call('revisions', student))[0]?.intervalDays).toBe(1);
  });
  it('withholds unsafe or failed tutor replies and verifies production HMAC against raw bytes', async () => {
    await call('aiChat', student, { courseId: course, message: 'test-blocked-input' }, '', 422);
    const count = await db.AIMessage.countDocuments({ userId });
    ai.fail = true;
    try {
      await call('aiChat', student, { courseId: course, message: 'A concept' }, '', 500);
    } finally {
      ai.fail = false;
    }
    expect(await db.AIMessage.countDocuments({ userId })).toBe(count);
    const { hmacValid } = await import('../apps/api/src/advanced/payment-provider.js');
    const bytes = Buffer.from('{"event": "payment.captured"}');
    expect(hmacValid(bytes, gateway.sign(bytes, true), gateway.hook)).toBe(true);
    expect(
      hmacValid(
        Buffer.from('{"event":"payment.captured"}'),
        gateway.sign(bytes, true),
        gateway.hook,
      ),
    ).toBe(false);
  });
  it('dispatches persisted background work through BullMQ', async () => {
    const { schedule } = await import('../apps/api/src/advanced/jobs.js');
    await schedule('reward', userId, 'worker-proof');
    const stop = await (await import('../apps/worker/src/tasks.js')).advancedWorker();
    try {
      const deadline = Date.now() + 20000;
      while (
        Date.now() < deadline &&
        !(await db.Work.exists({ key: 'reward:worker-proof', status: 'done' }))
      )
        await new Promise((r) => setTimeout(r, 100));
      expect(await db.Work.exists({ key: 'reward:worker-proof', status: 'done' })).toBeTruthy();
      expect(await db.XPTransaction.countDocuments({ userId })).toBe(1);
    } finally {
      await stop();
    }
  });
  it('keeps generated assessment material private until explicit instructor approval', async () => {
    const existing = await db.Course.findById(course).orFail();
    const draft = await db.Course.create({
      title: 'Draft unit',
      description: 'Authoring workspace',
      ownerId: existing.ownerId,
      categoryId: existing.categoryId,
      amount: 0,
      currency: 'INR',
    });
    const mod = await db.CourseModule.create({ courseId: draft._id, title: 'A unit', position: 1 });
    const l = await db.Lesson.create({
      courseId: draft._id,
      moduleId: mod._id,
      title: 'Practice',
      kind: 'text',
      content: 'Two pairs make four.',
      position: 1,
    });
    const bank = await db.QuestionBank.create({
      ownerId: existing.ownerId,
      courseId: draft._id,
      title: 'Practice bank',
    });
    const proposal = await call('generateDraft', teacher, { lessonId: l.id }, bank.id);
    expect(proposal.status).toBe('pending');
    expect(await db.Question.countDocuments({ bankId: bank._id })).toBe(0);
    await call('reviewDraft', student, { decision: 'approve' }, proposal._id, 403);
    const approved = await call('reviewDraft', teacher, { decision: 'approve' }, proposal._id);
    expect(approved.questionId).toBeTruthy();
    expect(await db.Question.countDocuments({ bankId: bank._id })).toBe(1);
  });
  it('revokes public certification and deletes learner private history', async () => {
    await call('revokeCert', admin, {}, certificate);
    expect((await call('verifyCert', '', {}, certificate)).valid).toBe(false);
    expect((await call('instructorAnalytics', teacher, {}, course)).metrics.meanScore).toBe(100);
    await call('erase', student, { confirmation: 'DELETE' });
    expect(await db.AIMessage.countDocuments({ userId })).toBe(0);
    await call('me', student, {}, '', 401);
    expect(await db.Order.countDocuments({ _id: orderId })).toBe(1);
  });
});
