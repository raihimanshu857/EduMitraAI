import { phaseTwo } from '../packages/shared/src/advanced.js';
import { writeFile, mkdir, readFile, readdir } from 'node:fs/promises';
import mongoose from 'mongoose';
import '../apps/api/src/db/models.js';
import { openapi } from '../packages/shared/src/openapi.js';
import { operations, type Operation } from '../packages/shared/src/contracts.js';
const services: Record<Operation, [string, string]> = {
  attemptResult:['assessment','QuizAttempt, Quiz, Question, Enrollment'],
  agenda: ['learning', 'Quiz, Assignment, Enrollment'],
  unreadCount: ['engagement', 'Notification'],
  adminSeries: ['analytics', 'Payment, AIUsageLog'],
  reorderLessons: ['catalog', 'Course, CourseModule, Lesson'],
  publicSyllabus: ['catalog', 'Course, CourseModule, Lesson'],
  instructorCourse: ['catalog', 'Course'],
  contact: ['admin', 'ContactMessage'],
  inbox: ['admin', 'ContactMessage'],
  adminPayments: ['admin', 'Payment'],
  adminSubscriptions: ['admin', 'Subscription'],
  generateDraft: ['tutor', 'AssessmentDraft, Lesson, QuestionBank, AIQuota, AIUsageLog'],
  reviewDraft: ['assessment', 'AssessmentDraft, Question, AuditLog'],
  startRevision: ['adaptive', 'Diagnostic, RevisionSchedule'],
  pendingRefunds: ['commerce', 'Refund'],
  flags: ['engagement', 'DiscussionFlag'],
  learnerProfile: [
    'adaptive',
    'LearningProfile, Skill, SkillMastery, Recommendation, RevisionSchedule, Diagnostic, DiagnosticItem, Evidence, Course, Lesson, Enrollment',
  ],
  preferences: [
    'adaptive',
    'LearningProfile, Skill, SkillMastery, Recommendation, RevisionSchedule, Diagnostic, DiagnosticItem, Evidence, Course, Lesson, Enrollment',
  ],
  masteries: [
    'adaptive',
    'LearningProfile, Skill, SkillMastery, Recommendation, RevisionSchedule, Diagnostic, DiagnosticItem, Evidence, Course, Lesson, Enrollment',
  ],
  path: [
    'adaptive',
    'LearningProfile, Skill, SkillMastery, Recommendation, RevisionSchedule, Diagnostic, DiagnosticItem, Evidence, Course, Lesson, Enrollment',
  ],
  recommendations: [
    'adaptive',
    'LearningProfile, Skill, SkillMastery, Recommendation, RevisionSchedule, Diagnostic, DiagnosticItem, Evidence, Course, Lesson, Enrollment',
  ],
  dailyPlan: [
    'adaptive',
    'LearningProfile, Skill, SkillMastery, Recommendation, RevisionSchedule, Diagnostic, DiagnosticItem, Evidence, Course, Lesson, Enrollment',
  ],
  revisions: [
    'adaptive',
    'LearningProfile, Skill, SkillMastery, Recommendation, RevisionSchedule, Diagnostic, DiagnosticItem, Evidence, Course, Lesson, Enrollment',
  ],
  insights: [
    'adaptive',
    'LearningProfile, Skill, SkillMastery, Recommendation, RevisionSchedule, Diagnostic, DiagnosticItem, Evidence, Course, Lesson, Enrollment',
  ],
  diagnose: [
    'adaptive',
    'LearningProfile, Skill, SkillMastery, Recommendation, RevisionSchedule, Diagnostic, DiagnosticItem, Evidence, Course, Lesson, Enrollment',
  ],
  submitDiagnostic: [
    'adaptive',
    'LearningProfile, Skill, SkillMastery, Recommendation, RevisionSchedule, Diagnostic, DiagnosticItem, Evidence, Course, Lesson, Enrollment',
  ],
  diagnosticHint: [
    'adaptive',
    'LearningProfile, Skill, SkillMastery, Recommendation, RevisionSchedule, Diagnostic, DiagnosticItem, Evidence, Course, Lesson, Enrollment',
  ],
  feedback: [
    'adaptive',
    'LearningProfile, Skill, SkillMastery, Recommendation, RevisionSchedule, Diagnostic, DiagnosticItem, Evidence, Course, Lesson, Enrollment',
  ],
  skill: [
    'adaptive',
    'LearningProfile, Skill, SkillMastery, Recommendation, RevisionSchedule, Diagnostic, DiagnosticItem, Evidence, Course, Lesson, Enrollment',
  ],
  diagnosticItem: [
    'adaptive',
    'LearningProfile, Skill, SkillMastery, Recommendation, RevisionSchedule, Diagnostic, DiagnosticItem, Evidence, Course, Lesson, Enrollment',
  ],
  mapSkill: [
    'adaptive',
    'LearningProfile, Skill, SkillMastery, Recommendation, RevisionSchedule, Diagnostic, DiagnosticItem, Evidence, Course, Lesson, Enrollment',
  ],
  aiChat: [
    'tutor',
    'AIConversation, AIMessage, AIUsageLog, AIQuota, KnowledgeDocument, KnowledgeChunk, QuizAttempt, Enrollment',
  ],
  summarize: [
    'tutor',
    'AIConversation, AIMessage, AIUsageLog, AIQuota, KnowledgeDocument, KnowledgeChunk, QuizAttempt, Enrollment',
  ],
  flashcards: [
    'tutor',
    'AIConversation, AIMessage, AIUsageLog, AIQuota, KnowledgeDocument, KnowledgeChunk, QuizAttempt, Enrollment',
  ],
  practiceQuestions: [
    'tutor',
    'AIConversation, AIMessage, AIUsageLog, AIQuota, KnowledgeDocument, KnowledgeChunk, QuizAttempt, Enrollment',
  ],
  explain: [
    'tutor',
    'AIConversation, AIMessage, AIUsageLog, AIQuota, KnowledgeDocument, KnowledgeChunk, QuizAttempt, Enrollment',
  ],
  aiPlan: [
    'tutor',
    'AIConversation, AIMessage, AIUsageLog, AIQuota, KnowledgeDocument, KnowledgeChunk, QuizAttempt, Enrollment',
  ],
  conversations: [
    'tutor',
    'AIConversation, AIMessage, AIUsageLog, AIQuota, KnowledgeDocument, KnowledgeChunk, QuizAttempt, Enrollment',
  ],
  conversation: [
    'tutor',
    'AIConversation, AIMessage, AIUsageLog, AIQuota, KnowledgeDocument, KnowledgeChunk, QuizAttempt, Enrollment',
  ],
  deleteConversation: [
    'tutor',
    'AIConversation, AIMessage, AIUsageLog, AIQuota, KnowledgeDocument, KnowledgeChunk, QuizAttempt, Enrollment',
  ],
  aiUsage: [
    'tutor',
    'AIConversation, AIMessage, AIUsageLog, AIQuota, KnowledgeDocument, KnowledgeChunk, QuizAttempt, Enrollment',
  ],
  buy: ['commerce', 'Order, Payment, Enrollment, Refund, Subscription, Coupon, WebhookReceipt'],
  verifyPayment: [
    'commerce',
    'Order, Payment, Enrollment, Refund, Subscription, Coupon, WebhookReceipt',
  ],
  purchaseHistory: [
    'commerce',
    'Order, Payment, Enrollment, Refund, Subscription, Coupon, WebhookReceipt',
  ],
  receipt: ['commerce', 'Order, Payment, Enrollment, Refund, Subscription, Coupon, WebhookReceipt'],
  validateCoupon: [
    'commerce',
    'Order, Payment, Enrollment, Refund, Subscription, Coupon, WebhookReceipt',
  ],
  plans: ['commerce', 'Order, Payment, Enrollment, Refund, Subscription, Coupon, WebhookReceipt'],
  subscribe: [
    'commerce',
    'Order, Payment, Enrollment, Refund, Subscription, Coupon, WebhookReceipt',
  ],
  currentSubscription: [
    'commerce',
    'Order, Payment, Enrollment, Refund, Subscription, Coupon, WebhookReceipt',
  ],
  cancelSubscription: [
    'commerce',
    'Order, Payment, Enrollment, Refund, Subscription, Coupon, WebhookReceipt',
  ],
  requestRefund: [
    'commerce',
    'Order, Payment, Enrollment, Refund, Subscription, Coupon, WebhookReceipt',
  ],
  processRefund: [
    'commerce',
    'Order, Payment, Enrollment, Refund, Subscription, Coupon, WebhookReceipt',
  ],
  coupon: ['commerce', 'Order, Payment, Enrollment, Refund, Subscription, Coupon, WebhookReceipt'],
  notifications: [
    'engagement',
    'Notification, Discussion, DiscussionReply, DiscussionFlag, LearningProfile, XPTransaction, Achievement, UserAchievement, Certificate',
  ],
  readNotice: [
    'engagement',
    'Notification, Discussion, DiscussionReply, DiscussionFlag, LearningProfile, XPTransaction, Achievement, UserAchievement, Certificate',
  ],
  readAll: [
    'engagement',
    'Notification, Discussion, DiscussionReply, DiscussionFlag, LearningProfile, XPTransaction, Achievement, UserAchievement, Certificate',
  ],
  discuss: [
    'engagement',
    'Notification, Discussion, DiscussionReply, DiscussionFlag, LearningProfile, XPTransaction, Achievement, UserAchievement, Certificate',
  ],
  discussions: [
    'engagement',
    'Notification, Discussion, DiscussionReply, DiscussionFlag, LearningProfile, XPTransaction, Achievement, UserAchievement, Certificate',
  ],
  reply: [
    'engagement',
    'Notification, Discussion, DiscussionReply, DiscussionFlag, LearningProfile, XPTransaction, Achievement, UserAchievement, Certificate',
  ],
  replies: [
    'engagement',
    'Notification, Discussion, DiscussionReply, DiscussionFlag, LearningProfile, XPTransaction, Achievement, UserAchievement, Certificate',
  ],
  announcement: [
    'engagement',
    'Notification, Discussion, DiscussionReply, DiscussionFlag, LearningProfile, XPTransaction, Achievement, UserAchievement, Certificate',
  ],
  flag: [
    'engagement',
    'Notification, Discussion, DiscussionReply, DiscussionFlag, LearningProfile, XPTransaction, Achievement, UserAchievement, Certificate',
  ],
  moderate: [
    'engagement',
    'Notification, Discussion, DiscussionReply, DiscussionFlag, LearningProfile, XPTransaction, Achievement, UserAchievement, Certificate',
  ],
  rewards: [
    'engagement',
    'Notification, Discussion, DiscussionReply, DiscussionFlag, LearningProfile, XPTransaction, Achievement, UserAchievement, Certificate',
  ],
  leaders: [
    'engagement',
    'Notification, Discussion, DiscussionReply, DiscussionFlag, LearningProfile, XPTransaction, Achievement, UserAchievement, Certificate',
  ],
  certificates: [
    'engagement',
    'Notification, Discussion, DiscussionReply, DiscussionFlag, LearningProfile, XPTransaction, Achievement, UserAchievement, Certificate',
  ],
  verifyCert: [
    'engagement',
    'Notification, Discussion, DiscussionReply, DiscussionFlag, LearningProfile, XPTransaction, Achievement, UserAchievement, Certificate',
  ],
  revokeCert: [
    'engagement',
    'Notification, Discussion, DiscussionReply, DiscussionFlag, LearningProfile, XPTransaction, Achievement, UserAchievement, Certificate',
  ],
  erase: [
    'engagement',
    'Notification, Discussion, DiscussionReply, DiscussionFlag, LearningProfile, XPTransaction, Achievement, UserAchievement, Certificate',
  ],
  studentAnalytics: [
    'analytics',
    'User, Course, Enrollment, LearningEvent, QuizAttempt, AIUsageLog, Order, Payment, SkillMastery, RevisionSchedule',
  ],
  instructorAnalytics: [
    'analytics',
    'User, Course, Enrollment, LearningEvent, QuizAttempt, AIUsageLog, Order, Payment, SkillMastery, RevisionSchedule',
  ],
  adminAnalytics: [
    'analytics',
    'User, Course, Enrollment, LearningEvent, QuizAttempt, AIUsageLog, Order, Payment, SkillMastery, RevisionSchedule',
  ],
  jobHealth: [
    'analytics',
    'User, Course, Enrollment, LearningEvent, QuizAttempt, AIUsageLog, Order, Payment, SkillMastery, RevisionSchedule',
  ],
  register: ['identity', 'User, UserProfile, VerificationToken, MailDelivery'],
  login: ['identity', 'User, RefreshSession'],
  logout: ['identity', 'User, RefreshSession'],
  logoutAll: ['identity', 'User, RefreshSession'],
  refresh: ['identity', 'User, RefreshSession'],
  sessions: ['identity', 'User, RefreshSession'],
  revokeSession: ['identity', 'User, RefreshSession'],
  me: ['identity', 'User'],
  verify: ['identity', 'User, VerificationToken'],
  resend: ['identity', 'User, VerificationToken, MailDelivery'],
  forgot: ['identity', 'User, PasswordResetToken, MailDelivery'],
  reset: ['identity', 'User, RefreshSession, PasswordResetToken'],
  changePassword: ['identity', 'User, RefreshSession'],
  getProfile: ['identity', 'UserProfile'],
  editProfile: ['identity', 'UserProfile'],
  deactivate: ['identity', 'User, RefreshSession, AuditLog, PlatformSetting'],
  categories: ['catalog', 'Category'],
  createCategory: ['admin', 'Category, AuditLog'],
  editCategory: ['admin', 'Category, AuditLog'],
  catalog: ['catalog', 'Course, Enrollment'],
  courseDetail: ['catalog', 'Course'],
  manageCourses: ['catalog', 'Course'],
  deleteCourse: ['catalog', 'Course'],
  createCourse: ['catalog', 'Course, Category'],
  editCourse: ['catalog', 'Course, Category'],
  transition: ['catalog', 'Course, Lesson, AuditLog'],
  feature: ['admin', 'Course, AuditLog'],
  moderationQueue: ['admin', 'Course'],
  createModule: ['catalog', 'Course, CourseModule'],
  editModule: ['catalog', 'Course, CourseModule'],
  modules: ['catalog', 'Course, Enrollment, CourseModule'],
  createLesson: ['catalog', 'Course, CourseModule, Lesson, MediaAsset'],
  editLesson: ['catalog', 'Course, CourseModule, Lesson, MediaAsset'],
  lessons: ['catalog', 'Course, CourseModule, Lesson, Enrollment, LessonProgress'],
  lessonDetail: ['catalog', 'Course, CourseModule, Lesson, Enrollment, LessonProgress'],
  signUpload: ['catalog/media', 'Course, MediaAsset'],
  confirmUpload: ['catalog/media', 'Course, MediaAsset'],
  mediaAccess: ['catalog/media', 'Course, Lesson, Enrollment, LessonProgress, MediaAsset'],
  enroll: ['learning', 'Course, Enrollment'],
  library: ['learning', 'Enrollment, Course'],
  track: ['learning', 'Course, Lesson, Enrollment, LessonProgress, LearningEvent, XPTransaction'],
  progress: ['learning', 'Enrollment, LessonProgress'],
  history: ['learning', 'LearningEvent'],
  addNote: ['learning', 'Course, Lesson, Enrollment, LessonProgress, StudentNote'],
  editNote: ['learning', 'StudentNote'],
  removeNote: ['learning', 'StudentNote'],
  notes: ['learning', 'StudentNote'],
  addBookmark: ['learning', 'Course, Lesson, Enrollment, LessonProgress, Bookmark'],
  removeBookmark: ['learning', 'Bookmark'],
  bookmarks: ['learning', 'Bookmark'],
  review: ['catalog', 'Course, Review, Enrollment'],
  reviews: ['catalog', 'Course, Review'],
  createBank: ['assessment', 'Course, QuestionBank'],
  banks: ['assessment', 'Course, QuestionBank'],
  addQuestion: ['assessment', 'Course, QuestionBank, Question'],
  questions: ['assessment', 'Course, QuestionBank, Question'],
  createQuiz: ['assessment', 'Course, Question, Quiz'],
  quizzes: ['assessment', 'Course, Enrollment, Quiz'],
  startQuiz: ['assessment', 'Enrollment, Question, Quiz, QuizAttempt'],
  submitQuiz: ['assessment', 'Enrollment, Question, Quiz, QuizAttempt'],
  attempts: ['assessment', 'QuizAttempt'],
  performance: ['assessment', 'QuizAttempt'],
  createAssignment: ['assessment', 'Course, Assignment'],
  assignments: ['assessment', 'Course, Enrollment, Assignment'],
  submitAssignment: ['assessment', 'Enrollment, Assignment, AssignmentSubmission'],
  submissions: ['assessment', 'Enrollment, Assignment, AssignmentSubmission'],
  grade: ['assessment', 'Course, Assignment, AssignmentSubmission'],
  roster: ['catalog', 'Course, Enrollment'],
  users: ['admin', 'User'],
  approveInstructor: ['admin', 'User, AuditLog'],
  accountStatus: ['admin', 'User, PlatformSetting, AuditLog, RefreshSession'],
  adminEnrollments: ['admin', 'Enrollment'],
  enrollmentStatus: ['admin', 'Enrollment, AuditLog'],
  settings: ['admin', 'PlatformSetting'],
  saveSetting: ['admin', 'PlatformSetting, AuditLog'],
  audits: ['admin', 'AuditLog'],
  report: ['admin', 'Course, ModerationReport'],
  reports: ['admin', 'ModerationReport'],
  resolve: ['admin', 'ModerationReport, AuditLog'],
};
const permissions = {
  public: 'Guest',
  member: 'Active verified account',
  student: 'Student',
  instructor: 'Approved instructor',
  admin: 'Administrator',
};
const providers = new Set(['signUpload', 'confirmUpload', 'mediaAccess']);
async function main() {
  await mkdir('docs', { recursive: true });
  await writeFile('docs/openapi.json', JSON.stringify(openapi(), null, 2) + '\n');
  const sourceDir='apps/web/src';
  const sourceFiles=(await readdir(sourceDir)).filter(f=>/\.tsx?$/.test(f));
  sourceFiles.push('services/advanced.ts');
  const frontend=await Promise.all(sourceFiles.map(async f=>({file:f,body:await readFile(sourceDir+'/'+f,'utf8')})));
  const testFiles=['tests/workflow.test.ts','tests/advanced.test.ts','tests/contracts.test.ts'];
  const suites=await Promise.all(testFiles.map(async file=>({file,body:await readFile(file,'utf8')})));
  const matrix = [
    '# API integration matrix',
    '',
    'Each operation name indexes the shared Zod contract in `packages/shared/src/contracts.ts`. The `body`, `query`, and `output` fields identify the exact schemas. Every JSON response includes a request ID. Protected operations also read User and RefreshSession. Tests include both allowed and denied requests. See PROJECT_STATUS.md for execution evidence.',
    '',
    '| Feature | Endpoint | Method | Request schema | Response schema | Authentication | Authorization | Backend service | Collections | Test coverage | Verification status |',
    '|---|---|---|---|---|---|---|---|---|---|---|',
  ];
  const contracts = [
    '# API contracts',
    '',
    'The complete OpenAPI 3.1 document is [openapi.json](openapi.json). Run the API and open `/docs` for an interactive explorer or `/openapi.json` for the live schema.',
    '',
    '## Wire format',
    '',
    'Send JSON with `Content-Type: application/json`. Mutations require `X-Edumitra-Request: 1`. Browser requests must originate from FRONTEND_URL. Login and refresh require credentials mode `include` so the browser can receive the refresh cookie. Send access tokens in `Authorization: Bearer <token>`.',
    '',
    'Success wraps the typed payload in `{data, requestId}`. Errors use `{error:{code,message,issues?},requestId}`. Validation issues identify their field path. A list returns `{items,page,limit,total}`. Pages start at 1, the default size is 20, and the maximum is 100.',
    '',
    '| Operation | Method and path | Access | Success |',
    '|---|---|---|---|',
  ];
  for (const key of Object.keys(operations) as Operation[]) {
    const op = operations[key],
      path = '/api/v1' + op.path,
      [module, models] = services[key];
    matrix.push(
      '| ' +
        [
          key,
          path,
          op.method.toUpperCase(),
          key + '.body / .query',
          key + '.output',
          key === 'refresh' ? 'Refresh cookie' : op.auth === 'public' ? 'Public' : 'Bearer JWT',
          permissions[op.auth],
          module,
          models,
          providers.has(key)
            ? key === 'signUpload'
              ? 'SDK signature and unavailable-provider response'
              : 'Unavailable-provider response'
            : key in phaseTwo
              ? 'Shared contract. See Phase 2 workflow tests for exercised scenarios'
              : 'HTTP integration and shared contract',
          providers.has(key) || module === 'commerce' || module === 'tutor'
            ? 'Local checks. Live provider pending'
            : 'Local suite',
        ].join(' | ') +
        ' |',
    );
    contracts.push(
      '| ' +
        key +
        ' | `' +
        op.method.toUpperCase() +
        ' ' +
        path +
        '` | ' +
        permissions[op.auth] +
        ' | ' +
        op.status +
        ' |',
    );
  }
  for (const [feature, path, auth, service, collections, evidence] of [
    [
      'Google sign-in',
      '/api/v1/auth/google',
      'Guest',
      'identity/oauth',
      'Redis',
      'Local redirect and PKCE tested. Live consent pending',
    ],
    [
      'Google callback',
      '/api/v1/auth/google/callback',
      'State, browser cookie, PKCE and ID token',
      'identity/oauth',
      'Redis, User, UserProfile, RefreshSession',
      'Browser binding tested. Live code exchange pending',
    ],
    ['Liveness', '/health/live', 'Guest', 'runtime', 'None', 'Local HTTP test'],
    ['Readiness', '/health/ready', 'Guest', 'runtime', 'MongoDB and Redis', 'Local HTTP test'],
    [
      'OpenAPI',
      '/openapi.json',
      'Guest',
      'documentation',
      'None',
      'Generated from shared contracts',
    ],
    ['Swagger UI', '/docs', 'Guest', 'documentation', 'None', 'Explorer mounted'],
  ] as const) {
    matrix.push(
      '| ' +
        [
          feature,
          path,
          'GET',
          feature === 'Google callback' ? 'code, state' : 'None',
          feature.startsWith('Google')
            ? '302 redirect'
            : feature === 'Swagger UI'
              ? 'HTML'
              : feature === 'OpenAPI'
                ? 'OpenAPI 3.1'
                : 'Health envelope',
          auth,
          auth,
          service,
          collections,
          evidence,
          evidence,
        ].join(' | ') +
        ' |',
    );
    contracts.push(
      '| ' +
        feature +
        ' | `GET ' +
        path +
        '` | ' +
        auth +
        ' | ' +
        (feature.startsWith('Google') ? '302' : '200') +
        ' |',
    );
  }
  contracts.push(
    '',
    '## Business conditions',
    '',
    'Course transitions are submit, approve, reject, publish and archive. Only an approved owner can edit a draft or rejected course. Administrators review pending submissions. Rejection requires a reason. Deletion soft-deletes an editable draft. Existing enrollments retain access to archived courses.',
    '',
    'Enrollment returns 402 for a paid course. Progress requires a unique client-generated UUID per event. Replay the same payload to retry. Reusing a UUID with different values returns 409. Elapsed seconds are a client-reported increment, up to 300 per event.',
    '',
    'Quiz submission expects one answer per question in the attempt order. The server enforces the deadline, attempt count and grading. A started attempt is resumed until its deadline. Assignment grading requires course ownership.',
    '',
    '404 covers missing and privately owned resources. Other common statuses are 401 for expired sessions, 403 for denied access, 409 for state conflicts, 422 for invalid input, 429 for authentication throttling and 503 for unavailable integrations.',
  );
  contracts.push(
    '',
    '## Additional transports',
    '',
    'POST /api/v1/payments/webhook accepts raw Razorpay JSON and X-Razorpay-Signature. GET /api/v1/certificates/:id/download requires the owning student and returns application/pdf. POST /api/v1/ai/chat accepts text/event-stream through the Accept header. Delta frames carry text, done carries the validated result, and error terminates an interrupted generation. Disconnect to cancel.',
    '',
    'Socket.IO accepts a JWT in handshake.auth.token. Send course:join with a course ObjectId and an acknowledgement callback. notification and discussion events carry an id. Reconnect with a current JWT and reload the authorized REST collection. Paginate notifications with the before ObjectId cursor.',
  );
  matrix.push(
    '| Provider webhook | /api/v1/payments/webhook | POST | Raw signed JSON | Acknowledgement | HMAC | Provider state verification | commerce | WebhookReceipt, Order, Payment, Subscription, Enrollment | Replay and reconciliation tests | Local gateway fixture |',
    '| Certificate PDF | /api/v1/certificates/:id/download | GET | Certificate ObjectId | application/pdf | JWT | Issued to learner | certificate | Certificate, Enrollment | Ownership, download and visual inspection | Local suite |',
    '| Tutor SSE | /api/v1/ai/chat | POST | tutorRequest | delta, done, error | JWT | Enrolled learner | tutor | AIConversation, AIMessage, AIQuota | Stream lifecycle | Test provider |',
    '| Live updates | /socket.io | Socket.IO | course:join | notification, discussion | JWT | Rechecked user or course room | realtime | Notification, Discussion, Enrollment | Redis delivery and denied room | Local suite |',
  );
  matrix.push('','## Phase 3 browser integration','','The table records operation references in browser source and named HTTP test suites. A source reference establishes wiring. Browser journey results and screenshots are recorded in PROJECT_STATUS.md. All rows participate in the generated OpenAPI contract check.','','| Operation | Browser source | Additional test references |','|---|---|---|');
  for(const key of Object.keys(operations)){
    const literal="'"+key+"'";
    const ui=frontend.filter(f=>f.body.includes(literal)).map(f=>f.file);
    const tests=suites.filter(f=>f.body.includes(literal)).map(f=>f.file.split('/').pop());
    matrix.push('| '+key+' | '+(ui.join(', ')||'Service-side or indirect caller')+' | '+(tests.join(', ')||'Shared contract check')+' |');
  }
  await writeFile('docs/API_CONTRACTS.md', contracts.join('\n') + '\n');
  await writeFile('docs/INTEGRATION_MATRIX.md', matrix.join('\n') + '\n');
  const rows = [
    '# Database relationships',
    '',
    'MongoDB Atlas is the production target. Every Mongoose model below uses strict writes, timestamps and a lifecycle status. References are ObjectIds. Scope queries by the authenticated user, course owner or administrator policy before returning records. Phase 2 domain routes authorize every public mutation. Provider writes use separate, signature-verified handlers.',
    '',
    '| Model and collection | Relationships | Lifecycle | Indexes in addition to _id |',
    '|---|---|---|---|',
  ];
  for (const name of mongoose.modelNames().sort()) {
    const model = mongoose.model(name),
      refs: string[] = [];
    model.schema.eachPath((k, p) => {
      const ref =
        p.options.ref ?? (Array.isArray(p.options.type) ? p.options.type[0]?.ref : undefined);
      if (ref) refs.push(k + ' → ' + ref);
    });
    const indexes = model.schema
      .indexes()
      .map(
        ([keys, opt]) =>
          Object.entries(keys)
            .map(([k, v]) => k + ' ' + v)
            .join(', ') +
          (opt.unique ? ' (unique)' : '') +
          (opt.expireAfterSeconds === 0 ? ' (TTL at expiresAt)' : ''),
      )
      .join('<br>');
    rows.push(
      '| **' +
        name +
        '** · `' +
        model.collection.name +
        '` | ' +
        (refs.join('<br>') || 'Root entity') +
        ' | ' +
        model.schema.path('status').options.enum.join(', ') +
        ' | ' +
        indexes +
        ' |',
    );
  }
  rows.push(
    '',
    '## Atomic boundaries',
    '',
    'A registration commits its user, profile, verification digest and encrypted mail job together. Rotation consumes the old token and creates its successor in the same transaction. The family identifier permits replay revocation. Password changes revoke all active sessions.',
    '',
    'Enrollment uniqueness is enforced by user and course. Progress updates lock the enrollment, insert a deduplicated event, update the lesson and award XP in one transaction. Enrollment percentage and last lesson are committed with the event. Quiz start serializes attempt numbering. A shared guard document serializes changes to active administrator membership.',
    '',
    'Currency amounts use safe integers in minor units. Payment provider IDs, order idempotency keys and refund keys are unique. The commerce service verifies provider state and fulfills captured payments in a transaction.',
    '',
    '## Migrations',
    '',
    'The operational `schema_migrations` collection records the baseline after every collection and index has been created. `pnpm migrate` and `pnpm indexes` are additive and rerunnable. Future migrations should add a new version, backfill existing records, then advance the service startup requirement. Atlas Vector Search needs an index with the dimensions of the selected embedding model before retrieval is enabled.',
  );
  await writeFile('docs/DATABASE.md', rows.join('\n') + '\n');
  console.log(
    Object.keys(operations).length +
      ' JSON operations, ' +
      mongoose.modelNames().length +
      ' Mongoose models',
  );
}
await main();
