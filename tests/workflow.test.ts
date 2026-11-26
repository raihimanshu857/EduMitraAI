import { service, unusedPort } from './process.js';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { beforeAll, afterAll, describe, it, expect } from 'vitest';
import request from 'supertest';
import { randomUUID } from 'node:crypto';
import mongoose from 'mongoose';
import { startDependencies } from './dependencies.js';
import {
  operations,
  type Operation,
  type Input,
  type Output,
} from '../packages/shared/src/contracts.js';
import type { Express } from 'express';
let app: Express,
  services: Awaited<ReturnType<typeof startDependencies>>,
  runtime: typeof import('../apps/api/src/core/runtime.js'),
  models: typeof import('../apps/api/src/db/models.js'),
  security: typeof import('../apps/api/src/identity/security.js');
const password = 'Test-only phrase ' + randomUUID(),
  adminEmail = 'admin@example.test';
let admin = '',
  teacher = '',
  student = '',
  studentId = '',
  course = '',
  lesson = '',
  cat = '',
  quiz = '',
  assignment = '',
  other = '',
  bank = '',
  refreshCookie = '';
async function call<K extends Operation>(
  op: K,
  token = '',
  body: Input<K> = {} as Input<K>,
  id = '',
  status: number = operations[op].status,
) {
  const spec = operations[op];
  const req = request(app)
    [spec.method](('/api/v1' + spec.path).replace(':id', id))
    .set('X-Edumitra-Request', '1');
  if (token) req.set('Authorization', 'Bearer ' + token);
  if (spec.method !== 'get') req.send(body);
  const res = await req;
  expect(res.status, op + ' ' + JSON.stringify(res.body.error ?? {})).toBe(status);
  expect(res.body.requestId).toBeTruthy();
  return res.body.data as Output<K>;
}
async function registerAccount(email: string, role: 'STUDENT' | 'INSTRUCTOR') {
  await call('register', '', { email, name: role, password, role });
  const job = await models.MailDelivery.findOne({ to: email, kind: 'verify' })
    .select('+payload')
    .orFail();
  await call('verify', '', { token: security.unseal(job.payload!) });
  return call('login', '', { email, password });
}
beforeAll(async () => {
  services = await startDependencies();
  runtime = await import('../apps/api/src/core/runtime.js');
  models = await import('../apps/api/src/db/models.js');
  security = await import('../apps/api/src/identity/security.js');
  await runtime.connect();
  await (await import('../apps/api/src/db/migrations.js')).migrate();
  app = (await import('../apps/api/src/app.js')).createApp();
  const provision = () =>
    service('scripts/bootstrap-admin.ts', services.sandbox, {
      BOOTSTRAP_ADMIN_EMAIL: adminEmail,
      BOOTSTRAP_ADMIN_PASSWORD: password,
    }).finish();
  await provision();
  await expect(provision()).rejects.toThrow('An administrator already exists');
  admin = (await call('login', '', { email: adminEmail, password })).accessToken;
});
afterAll(async () => {
  if (runtime) await runtime.close();
  if (services) await services.stop();
});
describe.sequential('EduMitra acceptance workflow', () => {
  it('checks liveness, dependency readiness, private fields and model indexes', async () => {
    expect((await request(app).get('/health/live')).status).toBe(200);
    expect((await request(app).get('/health/ready')).status).toBe(200);
    for (const name of mongoose.modelNames()) {
      const model = mongoose.model(name);
      expect(model.schema.path('status')).toBeTruthy();
      expect(model.schema.path('createdAt')).toBeTruthy();
      expect((await model.collection.indexes()).length).toBeGreaterThan(1);
    }
    expect(new models.Order({ amount: 0.5 }).validateSync()).toBeDefined();
    expect(JSON.stringify(await models.User.findOne().select('+passwordHash'))).not.toContain(
      'passwordHash',
    );
  });
  it('registers and approves instructors and checks administrative access', async () => {
    const account = await registerAccount('teacher@example.test', 'INSTRUCTOR');
    teacher = account.accessToken;
    await call('manageCourses', teacher, {}, '', 403);
    await call('approveInstructor', admin, {}, account.user._id);
    await call('manageCourses', teacher);
    await call('users', teacher, {}, '', 403);
    const second = await registerAccount('other@example.test', 'INSTRUCTOR');
    await call('approveInstructor', admin, {}, second.user._id);
    other = second.accessToken;
    cat = (await call('createCategory', admin, { name: 'Computing', slug: 'computing' }))._id;
  });
  it('builds a draft curriculum and applies owner and moderation rules', async () => {
    course = (
      await call('createCourse', teacher, {
        title: 'Algorithms',
        description: 'A study of algorithms.',
        categoryId: cat,
        currency: 'INR',
        amount: 0,
      })
    )._id;
    await call('editCourse', other, { title: 'Other' }, course, 404);
    const mod = await call('createModule', teacher, { title: 'Foundations', position: 1 }, course);
    const row = await call(
      'createLesson',
      teacher,
      {
        title: 'Reasoning',
        position: 1,
        kind: 'text',
        content: '<p>Practice</p><script>ignore</script>',
      },
      mod._id,
    );
    lesson = row._id;
    expect(row.content).toBe('<p>Practice</p>');
    bank = (await call('createBank', teacher, { title: 'Fundamentals' }, course))._id;
    const question = await call(
      'addQuestion',
      teacher,
      { kind: 'choice', prompt: 'Two plus two?', choices: ['3', '4'], answer: '4' },
      bank,
    );
    expect(question).not.toHaveProperty('answer');
    quiz = (
      await call(
        'createQuiz',
        teacher,
        { title: 'Quiz', questionIds: [question._id], duration: 60, limit: 1 },
        course,
      )
    )._id;
    assignment = (
      await call(
        'createAssignment',
        teacher,
        {
          title: 'Show your work',
          instructions: 'Explain your reasoning.',
          maxPoints: 10,
          dueAt: new Date(Date.now() + 86400000).toISOString(),
        },
        course,
      )
    )._id;
    await call('transition', teacher, { action: 'submit' }, course);
    await call('transition', teacher, { action: 'approve' }, course, 403);
    await call('transition', admin, { action: 'reject', reason: 'Clarify objectives' }, course);
    await call('editCourse', teacher, { objectives: ['Recognize a proof'] }, course);
    await call('transition', teacher, { action: 'submit' }, course);
    await call('transition', admin, { action: 'approve' }, course);
    await call('transition', teacher, { action: 'publish' }, course);
    expect((await call('catalog')).items[0]?._id).toBe(course);
  });
  it('enrolls once, persists completion once and protects course content', async () => {
    const s = await registerAccount('student@example.test', 'STUDENT');
    student = s.accessToken;
    studentId = s.user._id;
    await call('lessonDetail', student, {}, lesson, 404);
    await call('enroll', student, {}, course);
    await call('enroll', student, {}, course);
    expect((await call('library', student)).total).toBe(1);
    const update = { key: randomUUID(), seconds: 30, position: 0, completed: true };
    await call('track', student, update, lesson);
    const again = await call('track', student, update, lesson);
    expect(again).toMatchObject({
      percent: 100,
      seconds: 30,
      status: 'completed',
      lastLessonId: lesson,
    });
    await call('track', student, { ...update, seconds: 10 }, lesson, 409);
    expect(await models.XPTransaction.countDocuments()).toBe(1);
    expect((await call('history', student)).total).toBe(1);
  });
  it('scores a timed quiz, enforces limits and restricts grading', async () => {
    const start = await call('startQuiz', student, {}, quiz);
    expect(start.questions[0]).not.toHaveProperty('answer');
    await call('attemptResult',student,{},start.attempt._id,409);
    expect((await call('submitQuiz', student, { answers: ['4'] }, start.attempt._id)).score).toBe(
      100,
    );
    expect((await call('attemptResult',student,{},start.attempt._id)).items[0]).toMatchObject({correct:true,submitted:'4'});
    await call('startQuiz', student, {}, quiz, 409);
    const submission = await call(
      'submitAssignment',
      student,
      { body: 'Two pairs make four.' },
      assignment,
    );
    await call('grade', other, { points: 8, feedback: 'Good' }, submission._id, 404);
    await call('grade', teacher, { points: 8, feedback: 'Good' }, submission._id);
    expect((await call('submissions', student, {}, assignment)).items[0]?.points).toBe(8);
  });
  it('reopens the database connection and reads committed progress through a fresh app', async () => {
    await mongoose.disconnect();
    expect((await request(app).get('/health/ready')).status).toBe(503);
    await mongoose.connect(runtime.env.MONGODB_URI, { dbName: runtime.env.MONGODB_DATABASE });
    app = (await import('../apps/api/src/app.js')).createApp();
    expect((await call('progress', student, {}, course)).items[0]).toMatchObject({
      completed: true,
      seconds: 30,
    });
    expect((await call('attempts', student)).items[0]?.score).toBe(100);
  });
  it('keeps previews public, assessment discovery private and the support inbox administrative', async () => {
    const syllabus = await call('publicSyllabus', '', {}, course);
    expect(syllabus.flatMap((m) => m.lessons).find((l) => l._id === lesson)).toMatchObject({
      title: 'Reasoning',
      kind: 'text',
    });
    expect(JSON.stringify(syllabus)).not.toContain('Practice');
    await call('contact', '', {
      email: 'learner@example.test',
      message: 'Please clarify the course schedule.',
    });
    expect((await call('inbox', admin)).items[0]?.message).toContain('schedule');
    await call('inbox', student, {}, '', 403);
    expect((await call('agenda', student)).quizzes.some((x) => x._id === quiz)).toBe(true);
    expect((await call('unreadCount', student)).count).toBeGreaterThan(0);
    for (const key of ['adminPayments', 'adminSubscriptions', 'adminSeries'] as const) {
      await call(key, student, {}, '', 403);
      await call(key, admin);
    }
  });
  it('detects stale course drafts and reorders an entire module atomically', async () => {
    const draft = await call('createCourse', teacher, {
      title: 'Editable course',
      description: 'Authoring test',
      categoryId: cat,
      amount: 0,
      currency: 'INR',
    });
    await call('publicSyllabus', '', {}, draft._id, 404);
    const current = await call('instructorCourse', teacher, {}, draft._id);
    await call(
      'editCourse',
      teacher,
      { title: 'Saved draft', expectedRevision: current.revision },
      draft._id,
    );
    await call(
      'editCourse',
      teacher,
      { title: 'Stale draft', expectedRevision: current.revision },
      draft._id,
      409,
    );
    const m = await call('createModule', teacher, { title: 'Module', position: 0 }, draft._id);
    const a = await call(
      'createLesson',
      teacher,
      { title: 'First', kind: 'text', position: 0, content: 'First lesson' },
      m._id,
    );
    const b = await call(
      'createLesson',
      teacher,
      { title: 'Second', kind: 'text', position: 1, content: 'Second lesson' },
      m._id,
    );
    await call('reorderLessons', teacher, { ids: [b._id, a._id] }, m._id);
    expect((await call('lessons', teacher, {}, m._id)).items.map((l) => l._id)).toEqual([
      b._id,
      a._id,
    ]);
    await call('reorderLessons', teacher, { ids: [a._id] }, m._id, 409);
    await call('instructorCourse', student, {}, draft._id, 403);
  });
  it('keeps paid enrollment gated and note ownership private', async () => {
    const paid = await models.Course.create({
      title: 'Premium',
      description: 'Paid course',
      ownerId: (await call('me', teacher))._id,
      categoryId: cat,
      amount: 1000,
      currency: 'INR',
      status: 'published',
    });
    await call('enroll', student, {}, paid.id, 402);
    const note = await call('addNote', student, { body: 'A private observation' }, lesson);
    const outsider = await registerAccount('another@example.test', 'STUDENT');
    await call('editNote', outsider.accessToken, { body: 'Updated' }, note._id, 404);
    expect((await call('bookmarks', student)).total).toBe(0);
    await call('addBookmark', student, {}, lesson);
    await call('addBookmark', student, {}, lesson);
    expect((await call('bookmarks', student)).total).toBe(1);
  });
  it('rejects disallowed registration and missing CSRF headers', async () => {
    expect((await request(app).post('/api/v1/auth/register').send({})).status).toBe(403);
    expect(
      (
        await request(app)
          .post('/api/v1/auth/register')
          .set('X-Edumitra-Request', '1')
          .send({ role: 'ADMIN', name: 'Test', email: 'a@example.test', password })
      ).status,
    ).toBe(422);
  });
  it('rotates refresh cookies and revokes the family on reuse', async () => {
    const login = await request(app)
      .post('/api/v1/auth/login')
      .set('X-Edumitra-Request', '1')
      .send({ email: 'student@example.test', password });
    expect(login.status).toBe(200);
    const setCookie = login.get('set-cookie')![0]!;
    expect(setCookie).toContain('HttpOnly');
    refreshCookie = setCookie.split(';')[0]!;
    const rotate = () =>
      request(app)
        .post('/api/v1/auth/refresh')
        .set('Cookie', refreshCookie)
        .set('X-Edumitra-Request', '1');
    const rotated = await rotate();
    expect(rotated.status).toBe(200);
    expect(rotated.get('set-cookie')![0]).not.toBe(setCookie);
    expect((await rotate()).status).toBe(401);
    await call('me', rotated.body.data.accessToken, {}, '', 401);
  });

  it('edits drafts without clearing omitted fields and serves protected curriculum', async () => {
    const draft = await call('createCourse', teacher, {
      title: 'Working draft',
      description: 'Curriculum sandbox',
      tags: ['math'],
      amount: 0,
      currency: 'INR',
      categoryId: cat,
    });
    expect((await call('editCourse', teacher, { title: 'Updated draft' }, draft._id)).tags).toEqual(
      ['math'],
    );
    const module = await call(
      'createModule',
      teacher,
      { title: 'Section', position: 1 },
      draft._id,
    );
    await call('editModule', teacher, { position: 2 }, module._id);
    const part = await call(
      'createLesson',
      teacher,
      { title: 'Draft lesson', kind: 'text', content: '<p>First</p>', position: 1 },
      module._id,
    );
    await call('editLesson', teacher, { content: '<p>Second</p>' }, part._id);
    expect((await call('modules', teacher, {}, draft._id)).items[0]?.position).toBe(2);
    expect((await call('lessons', teacher, {}, module._id)).items[0]).not.toHaveProperty('content');
    await call('lessonDetail', teacher, {}, part._id);
    await call(
      'signUpload',
      teacher,
      { kind: 'video', format: 'mp4', bytes: 1000 },
      draft._id,
      503,
    );
    await call('confirmUpload', teacher, {}, part._id, 503);
    await call('mediaAccess', teacher, {}, part._id, 503);
    await call('deleteCourse', teacher, {}, draft._id);
    await call('courseDetail', '', {}, course);
    expect((await call('categories')).items).toHaveLength(1);
  });
  it('filters, ranks and moderates real catalog data', async () => {
    await call('feature', admin, { featured: true }, course);
    const res = await request(app).get('/api/v1/courses').query({
      sort: 'trending',
      categoryId: cat,
      featured: 'true',
      maxAmount: '0',
      page: '1',
      limit: '1',
    });
    expect(res.status).toBe(200);
    expect(res.body.data.items[0]._id).toBe(course);
    await call('review', student, { rating: 5, body: 'Clear explanations' }, course);
    expect((await call('reviews', '', {}, course)).items[0]?.rating).toBe(5);
    expect((await call('courseDetail', '', {}, course)).rating).toBe(5);
    await call('editCategory', admin, { name: 'Computer science', status: 'active' }, cat);
    expect((await call('roster', teacher, {}, course)).items[0]?.userId).toBe(studentId);
    expect((await call('performance', teacher, {}, course)).items[0]?.score).toBe(100);
    expect((await call('banks', teacher, {}, course)).items[0]?._id).toBe(bank);
    expect((await call('questions', teacher, {}, bank)).items[0]).not.toHaveProperty('answer');
    expect((await call('quizzes', student, {}, course)).total).toBe(1);
    expect((await call('assignments', student, {}, course)).total).toBe(1);
    await call('moderationQueue', admin);
    const report = await call('report', student, { reason: 'Please review terminology' }, course);
    await call(
      'resolve',
      admin,
      { status: 'resolved', resolution: 'Reviewed with instructor' },
      report._id,
    );
    expect((await call('reports', admin)).items[0]?.status).toBe('resolved');
    await call('saveSetting', admin, { key: 'catalog.title', value: 'Course catalog' });
    expect((await call('settings', admin)).items[0]?.key).toBe('catalog.title');
    const entry = (await call('adminEnrollments', admin)).items.find(
      (e) => e.userId === studentId,
    )!;
    await call('enrollmentStatus', admin, { status: 'revoked' }, entry._id);
    await call('lessonDetail', student, {}, lesson, 404);
    await call('enrollmentStatus', admin, { status: 'active' }, entry._id);
  });
  it('keeps simultaneous learning retries atomic and supports personal resources', async () => {
    const update = { key: randomUUID(), seconds: 7, position: 0, completed: true };
    const [a, b] = await Promise.all([
      call('track', student, update, lesson),
      call('track', student, update, lesson),
    ]);
    expect(a.seconds).toBe(37);
    expect(b.seconds).toBe(37);
    expect(await models.XPTransaction.countDocuments()).toBe(1);
    const mark = (await call('bookmarks', student)).items[0]!;
    await call('removeBookmark', student, {}, mark._id);
    const note = (await call('notes', student)).items[0]!;
    await call('editNote', student, { body: 'Revised' }, note._id);
    await call('removeNote', student, {}, note._id);
    await call('editProfile', student, { bio: 'Learning algorithms', goals: ['Master recursion'] });
    expect((await call('getProfile', student)).goals).toEqual(['Master recursion']);
  });
  it('delivers verification and password recovery with the BullMQ worker and development mail adapter', async () => {
    const email = 'recovery@example.test';
    await call('register', '', { email, password, role: 'STUDENT', name: 'Recovery' });
    await call('resend', '', { email });
    const job = await models.MailDelivery.findOne({ to: email, kind: 'verify' })
      .sort({ createdAt: -1 })
      .orFail();
    const worker = service('apps/worker/src/main.ts', services.sandbox);
    async function delivered(id: string) {
      return worker.until(async () => {
        const sent = await models.MailDelivery.exists({ _id: id, status: 'sent' });
        return sent
          ? (JSON.parse(await readFile(join(services.sandbox, '.dev-mail', id + '.json'), 'utf8'))
              .text as string)
          : false;
      });
    }
    try {
      const verify = (await delivered(job.id)).split('#')[1]!;
      await call('verify', '', { token: verify });
      await call('forgot', '', { email });
      const reset = await models.MailDelivery.findOne({ to: email, kind: 'reset' }).orFail();
      const token = (await delivered(reset.id)).split('#')[1]!;
      await call('reset', '', { token, password: password + '2' });
      await call('reset', '', { token, password }, '', 400);
      const login = await call('login', '', { email, password: password + '2' });
      await call('changePassword', login.accessToken, {
        currentPassword: password + '2',
        password,
      });
      await call('me', login.accessToken, {}, '', 401);
      const login2 = await call('login', '', { email, password });
      await call('logout', login2.accessToken);
      await call('me', login2.accessToken, {}, '', 401);
      const login3 = await call('login', '', { email, password });
      const s = (await call('sessions', login3.accessToken)).items[0]!;
      await call('revokeSession', login3.accessToken, {}, s._id);
      await call('me', login3.accessToken, {}, '', 401);
      const login4 = await call('login', '', { email, password });
      await call('logoutAll', login4.accessToken);
      const login5 = await call('login', '', { email, password });
      await call('deactivate', login5.accessToken);
      await call('login', '', { email, password }, '', 401);
    } finally {
      await worker.stop();
    }
  });
  it('starts fresh API processes on the same database and reruns the migration CLI', async () => {
    const migrate = service('scripts/database.ts', services.sandbox, {}, ['migrate']);
    await migrate.finish();
    const port = await unusedPort();
    for (let i = 0; i < 2; i++) {
      const api = service('apps/api/src/server.ts', services.sandbox, { PORT: String(port) });
      try {
        await api.until(async () => {
          try {
            return (await fetch('http://127.0.0.1:' + port + '/health/ready')).ok;
          } catch {
            return false;
          }
        });
        const res = await fetch(
          'http://127.0.0.1:' + port + '/api/v1/courses/' + course + '/progress',
          { headers: { Authorization: 'Bearer ' + student } },
        );
        expect(res.status).toBe(200);
        expect((await res.json()).data.items[0]).toMatchObject({ completed: true, seconds: 37 });
      } finally {
        await api.stop();
      }
    }
  });

  it('closes expired assessments and reports loss of Redis readiness', async () => {
    const temp = await models.Quiz.create({
      courseId: course,
      title: 'Timed',
      questionIds: (await models.Quiz.findById(quiz).orFail()).questionIds,
      duration: 30,
      limit: 1,
    });
    const start = await call('startQuiz', student, {}, temp.id);
    await models.QuizAttempt.updateOne(
      { _id: start.attempt._id },
      { deadline: new Date(Date.now() - 1000) },
    );
    await call('submitQuiz', student, { answers: ['4'] }, start.attempt._id, 409);
    expect((await models.QuizAttempt.findById(start.attempt._id).orFail()).status).toBe('expired');
    runtime.redis.disconnect();
    await new Promise((r) => runtime.redis.once('end', r));
    expect((await request(app).get('/health/ready')).status).toBe(503);
    await runtime.redis.connect();
    expect((await request(app).get('/health/ready')).status).toBe(200);
  });
  it('prepares a signed upload and binds Google sign-in state to the starting browser', async () => {
    const config = runtime.env;
    const original = {
      CLOUDINARY_CLOUD_NAME: config.CLOUDINARY_CLOUD_NAME,
      CLOUDINARY_API_KEY: config.CLOUDINARY_API_KEY,
      CLOUDINARY_API_SECRET: config.CLOUDINARY_API_SECRET,
      CLOUDINARY_UPLOAD_PRESET: config.CLOUDINARY_UPLOAD_PRESET,
      GOOGLE_CLIENT_ID: config.GOOGLE_CLIENT_ID,
      GOOGLE_CLIENT_SECRET: config.GOOGLE_CLIENT_SECRET,
    };
    Object.assign(config, {
      CLOUDINARY_CLOUD_NAME: 'test-account',
      CLOUDINARY_API_KEY: randomUUID(),
      CLOUDINARY_API_SECRET: randomUUID(),
      CLOUDINARY_UPLOAD_PRESET: 'authenticated-test',
      GOOGLE_CLIENT_ID: 'local-test-client',
      GOOGLE_CLIENT_SECRET: randomUUID(),
    });
    try {
      const draft = await call('createCourse', teacher, {
        title: 'Media lesson',
        description: 'Provider contract test',
        amount: 0,
        currency: 'INR',
        categoryId: cat,
      });
      const ticket = await call(
        'signUpload',
        teacher,
        { kind: 'video', format: 'mp4', bytes: 24000 },
        draft._id,
      );
      expect(ticket.params).toMatchObject({
        type: 'authenticated',
        overwrite: 'false',
        allowed_formats: 'mp4',
      });
      expect(ticket.params.signature).toEqual(expect.any(String));
      expect(JSON.stringify(ticket)).not.toContain(config.CLOUDINARY_API_SECRET);
      await call('signUpload', teacher, { kind: 'raw', format: 'mp4', bytes: 40 }, draft._id, 422);
      await call('deleteCourse', teacher, {}, draft._id);
      const redirect = await request(app).get('/api/v1/auth/google');
      expect(redirect.status).toBe(302);
      const location = new URL(redirect.headers.location!);
      expect(location.hostname).toBe('accounts.google.com');
      expect(location.searchParams.get('code_challenge_method')).toBe('S256');
      expect(location.searchParams.get('nonce')).toBeTruthy();
      expect(redirect.get('set-cookie')![0]).toContain('HttpOnly');
      const state = location.searchParams.get('state')!;
      expect(await runtime.redis.ttl('edu:oauth:' + security.digest(state))).toBeGreaterThan(0);
      expect(
        (await request(app).get('/api/v1/auth/google/callback').query({ state, code: 'unused' }))
          .status,
      ).toBe(400);
    } finally {
      Object.assign(config, original);
    }
  });
  it('preserves the last administrator and revokes suspended sessions', async () => {
    const me = await call('me', admin);
    await call('accountStatus', admin, { status: 'suspended' }, me._id, 409);
    await call('accountStatus', admin, { status: 'suspended' }, studentId);
    await call('me', student, {}, '', 401);
    expect((await call('audits', admin)).total).toBeGreaterThan(1);
  });
});
