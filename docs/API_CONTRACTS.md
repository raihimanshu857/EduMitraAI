# API contracts

The complete OpenAPI 3.1 document is [openapi.json](openapi.json). Run the API and open `/docs` for an interactive explorer or `/openapi.json` for the live schema.

## Wire format

Send JSON with `Content-Type: application/json`. Mutations require `X-Edumitra-Request: 1`. Browser requests must originate from FRONTEND_URL. Login and refresh require credentials mode `include` so the browser can receive the refresh cookie. Send access tokens in `Authorization: Bearer <token>`.

Success wraps the typed payload in `{data, requestId}`. Errors use `{error:{code,message,issues?},requestId}`. Validation issues identify their field path. A list returns `{items,page,limit,total}`. Pages start at 1, the default size is 20, and the maximum is 100.

| Operation | Method and path | Access | Success |
|---|---|---|---|
| generateDraft | `POST /api/v1/instructor/banks/:id/ai-drafts` | Approved instructor | 200 |
| reviewDraft | `POST /api/v1/instructor/ai-drafts/:id/review` | Approved instructor | 200 |
| startRevision | `POST /api/v1/learning/revisions/:id/start` | Student | 200 |
| pendingRefunds | `GET /api/v1/admin/refunds` | Administrator | 200 |
| flags | `GET /api/v1/admin/discussion-reports` | Administrator | 200 |
| learnerProfile | `GET /api/v1/learning/profile` | Student | 200 |
| preferences | `PUT /api/v1/learning/preferences` | Student | 200 |
| masteries | `GET /api/v1/learning/mastery` | Student | 200 |
| path | `GET /api/v1/learning/path` | Student | 200 |
| recommendations | `GET /api/v1/learning/recommendations` | Student | 200 |
| dailyPlan | `GET /api/v1/learning/daily-plan` | Student | 200 |
| revisions | `GET /api/v1/learning/revisions` | Student | 200 |
| insights | `GET /api/v1/learning/insights` | Student | 200 |
| diagnose | `POST /api/v1/learning/diagnostic/start` | Student | 200 |
| submitDiagnostic | `POST /api/v1/learning/diagnostic/submit` | Student | 200 |
| diagnosticHint | `POST /api/v1/learning/diagnostic/:id/hint` | Student | 200 |
| feedback | `POST /api/v1/learning/recommendations/:id/feedback` | Student | 200 |
| skill | `POST /api/v1/admin/skills` | Administrator | 200 |
| diagnosticItem | `POST /api/v1/admin/diagnostic-items` | Administrator | 200 |
| mapSkill | `PUT /api/v1/instructor/skills/:id` | Approved instructor | 200 |
| aiChat | `POST /api/v1/ai/chat` | Student | 200 |
| summarize | `POST /api/v1/ai/summarize` | Student | 200 |
| flashcards | `POST /api/v1/ai/flashcards` | Student | 200 |
| practiceQuestions | `POST /api/v1/ai/practice-questions` | Student | 200 |
| explain | `POST /api/v1/ai/explain` | Student | 200 |
| aiPlan | `POST /api/v1/ai/study-plan` | Student | 200 |
| conversations | `GET /api/v1/ai/conversations` | Student | 200 |
| conversation | `GET /api/v1/ai/conversations/:id` | Student | 200 |
| deleteConversation | `DELETE /api/v1/ai/conversations/:id` | Student | 200 |
| aiUsage | `GET /api/v1/ai/usage` | Student | 200 |
| buy | `POST /api/v1/payments/orders` | Student | 200 |
| verifyPayment | `POST /api/v1/payments/verify` | Student | 200 |
| purchaseHistory | `GET /api/v1/payments/history` | Student | 200 |
| receipt | `GET /api/v1/payments/orders/:id` | Student | 200 |
| validateCoupon | `POST /api/v1/payments/coupons/validate` | Student | 200 |
| plans | `GET /api/v1/subscriptions/plans` | Guest | 200 |
| subscribe | `POST /api/v1/subscriptions/create` | Student | 200 |
| currentSubscription | `GET /api/v1/subscriptions/current` | Student | 200 |
| cancelSubscription | `POST /api/v1/subscriptions/cancel` | Student | 200 |
| requestRefund | `POST /api/v1/refunds/request` | Student | 200 |
| processRefund | `POST /api/v1/admin/refunds/:id/process` | Administrator | 200 |
| coupon | `POST /api/v1/admin/coupons` | Administrator | 200 |
| notifications | `GET /api/v1/notifications` | Active verified account | 200 |
| readNotice | `PUT /api/v1/notifications/:id/read` | Active verified account | 200 |
| readAll | `POST /api/v1/notifications/read-all` | Active verified account | 200 |
| discuss | `POST /api/v1/courses/:id/discussions` | Active verified account | 200 |
| discussions | `GET /api/v1/courses/:id/discussions` | Active verified account | 200 |
| reply | `POST /api/v1/discussions/:id/replies` | Active verified account | 200 |
| replies | `GET /api/v1/discussions/:id/replies` | Active verified account | 200 |
| announcement | `POST /api/v1/courses/:id/announcements` | Approved instructor | 200 |
| flag | `POST /api/v1/discussions/:id/report` | Active verified account | 200 |
| moderate | `POST /api/v1/admin/discussions/:id/archive` | Administrator | 200 |
| rewards | `GET /api/v1/learning/rewards` | Student | 200 |
| leaders | `GET /api/v1/learning/leaderboard` | Student | 200 |
| certificates | `GET /api/v1/certificates` | Student | 200 |
| verifyCert | `GET /api/v1/certificates/:id/verify` | Guest | 200 |
| revokeCert | `POST /api/v1/admin/certificates/:id/revoke` | Administrator | 200 |
| erase | `POST /api/v1/privacy/delete-account` | Student | 200 |
| studentAnalytics | `GET /api/v1/analytics/student` | Student | 200 |
| instructorAnalytics | `GET /api/v1/analytics/instructor/:id` | Approved instructor | 200 |
| adminAnalytics | `GET /api/v1/analytics/admin` | Administrator | 200 |
| jobHealth | `GET /api/v1/admin/jobs` | Administrator | 200 |
| attemptResult | `GET /api/v1/attempts/:id/result` | Student | 200 |
| agenda | `GET /api/v1/learning/agenda` | Student | 200 |
| unreadCount | `GET /api/v1/notifications/unread-count` | Active verified account | 200 |
| adminSeries | `GET /api/v1/admin/activity-series` | Administrator | 200 |
| reorderLessons | `PUT /api/v1/modules/:id/lesson-order` | Approved instructor | 200 |
| publicSyllabus | `GET /api/v1/courses/:id/syllabus` | Guest | 200 |
| contact | `POST /api/v1/contact` | Guest | 201 |
| inbox | `GET /api/v1/admin/contact` | Administrator | 200 |
| adminPayments | `GET /api/v1/admin/payments` | Administrator | 200 |
| adminSubscriptions | `GET /api/v1/admin/subscriptions` | Administrator | 200 |
| instructorCourse | `GET /api/v1/instructor/courses/:id` | Approved instructor | 200 |
| register | `POST /api/v1/auth/register` | Guest | 202 |
| login | `POST /api/v1/auth/login` | Guest | 200 |
| logout | `POST /api/v1/auth/logout` | Active verified account | 200 |
| logoutAll | `POST /api/v1/auth/logout-all` | Active verified account | 200 |
| refresh | `POST /api/v1/auth/refresh` | Guest | 200 |
| verify | `POST /api/v1/auth/verify-email` | Guest | 200 |
| resend | `POST /api/v1/auth/resend-verification` | Guest | 202 |
| forgot | `POST /api/v1/auth/forgot-password` | Guest | 202 |
| reset | `POST /api/v1/auth/reset-password` | Guest | 200 |
| changePassword | `POST /api/v1/auth/change-password` | Active verified account | 200 |
| me | `GET /api/v1/auth/me` | Active verified account | 200 |
| sessions | `GET /api/v1/auth/sessions` | Active verified account | 200 |
| revokeSession | `DELETE /api/v1/auth/sessions/:id` | Active verified account | 200 |
| getProfile | `GET /api/v1/profile` | Active verified account | 200 |
| editProfile | `PATCH /api/v1/profile` | Active verified account | 200 |
| deactivate | `POST /api/v1/profile/deactivate` | Active verified account | 200 |
| categories | `GET /api/v1/categories` | Guest | 200 |
| createCategory | `POST /api/v1/admin/categories` | Administrator | 201 |
| editCategory | `PATCH /api/v1/admin/categories/:id` | Administrator | 200 |
| catalog | `GET /api/v1/courses` | Guest | 200 |
| courseDetail | `GET /api/v1/courses/:id` | Guest | 200 |
| createCourse | `POST /api/v1/courses` | Approved instructor | 201 |
| editCourse | `PATCH /api/v1/courses/:id` | Approved instructor | 200 |
| deleteCourse | `DELETE /api/v1/courses/:id` | Approved instructor | 200 |
| manageCourses | `GET /api/v1/instructor/courses` | Approved instructor | 200 |
| transition | `POST /api/v1/courses/:id/transition` | Active verified account | 200 |
| feature | `PATCH /api/v1/admin/courses/:id/featured` | Administrator | 200 |
| moderationQueue | `GET /api/v1/admin/courses` | Administrator | 200 |
| createModule | `POST /api/v1/courses/:id/modules` | Approved instructor | 201 |
| editModule | `PATCH /api/v1/modules/:id` | Approved instructor | 200 |
| modules | `GET /api/v1/courses/:id/modules` | Active verified account | 200 |
| createLesson | `POST /api/v1/modules/:id/lessons` | Approved instructor | 201 |
| editLesson | `PATCH /api/v1/lessons/:id` | Approved instructor | 200 |
| lessons | `GET /api/v1/modules/:id/lessons` | Active verified account | 200 |
| lessonDetail | `GET /api/v1/lessons/:id` | Active verified account | 200 |
| signUpload | `POST /api/v1/courses/:id/uploads` | Approved instructor | 201 |
| confirmUpload | `POST /api/v1/uploads/:id/confirm` | Approved instructor | 200 |
| mediaAccess | `GET /api/v1/lessons/:id/media` | Active verified account | 200 |
| enroll | `POST /api/v1/courses/:id/enroll` | Student | 200 |
| library | `GET /api/v1/library` | Student | 200 |
| track | `POST /api/v1/lessons/:id/progress` | Student | 200 |
| progress | `GET /api/v1/courses/:id/progress` | Student | 200 |
| history | `GET /api/v1/activity` | Student | 200 |
| addNote | `POST /api/v1/lessons/:id/notes` | Student | 201 |
| editNote | `PATCH /api/v1/notes/:id` | Student | 200 |
| removeNote | `DELETE /api/v1/notes/:id` | Student | 200 |
| notes | `GET /api/v1/notes` | Student | 200 |
| addBookmark | `PUT /api/v1/lessons/:id/bookmark` | Student | 200 |
| removeBookmark | `DELETE /api/v1/bookmarks/:id` | Student | 200 |
| bookmarks | `GET /api/v1/bookmarks` | Student | 200 |
| review | `PUT /api/v1/courses/:id/review` | Student | 200 |
| reviews | `GET /api/v1/courses/:id/reviews` | Guest | 200 |
| createBank | `POST /api/v1/courses/:id/banks` | Approved instructor | 201 |
| banks | `GET /api/v1/courses/:id/banks` | Approved instructor | 200 |
| addQuestion | `POST /api/v1/banks/:id/questions` | Approved instructor | 201 |
| questions | `GET /api/v1/banks/:id/questions` | Approved instructor | 200 |
| createQuiz | `POST /api/v1/courses/:id/quizzes` | Approved instructor | 201 |
| quizzes | `GET /api/v1/courses/:id/quizzes` | Active verified account | 200 |
| startQuiz | `POST /api/v1/quizzes/:id/attempts` | Student | 201 |
| submitQuiz | `POST /api/v1/attempts/:id/submit` | Student | 200 |
| attempts | `GET /api/v1/attempts` | Student | 200 |
| createAssignment | `POST /api/v1/courses/:id/assignments` | Approved instructor | 201 |
| assignments | `GET /api/v1/courses/:id/assignments` | Active verified account | 200 |
| submitAssignment | `POST /api/v1/assignments/:id/submissions` | Student | 201 |
| submissions | `GET /api/v1/assignments/:id/submissions` | Active verified account | 200 |
| grade | `PATCH /api/v1/submissions/:id` | Approved instructor | 200 |
| roster | `GET /api/v1/instructor/courses/:id/enrollments` | Approved instructor | 200 |
| performance | `GET /api/v1/instructor/courses/:id/performance` | Approved instructor | 200 |
| users | `GET /api/v1/admin/users` | Administrator | 200 |
| approveInstructor | `POST /api/v1/admin/users/:id/approve` | Administrator | 200 |
| accountStatus | `PATCH /api/v1/admin/users/:id/status` | Administrator | 200 |
| adminEnrollments | `GET /api/v1/admin/enrollments` | Administrator | 200 |
| enrollmentStatus | `PATCH /api/v1/admin/enrollments/:id` | Administrator | 200 |
| settings | `GET /api/v1/admin/settings` | Administrator | 200 |
| saveSetting | `PUT /api/v1/admin/settings` | Administrator | 200 |
| audits | `GET /api/v1/admin/audit` | Administrator | 200 |
| report | `POST /api/v1/courses/:id/reports` | Active verified account | 201 |
| reports | `GET /api/v1/admin/reports` | Administrator | 200 |
| resolve | `PATCH /api/v1/admin/reports/:id` | Administrator | 200 |
| Google sign-in | `GET /api/v1/auth/google` | Guest | 302 |
| Google callback | `GET /api/v1/auth/google/callback` | State, browser cookie, PKCE and ID token | 302 |
| Liveness | `GET /health/live` | Guest | 200 |
| Readiness | `GET /health/ready` | Guest | 200 |
| OpenAPI | `GET /openapi.json` | Guest | 200 |
| Swagger UI | `GET /docs` | Guest | 200 |

## Business conditions

Course transitions are submit, approve, reject, publish and archive. Only an approved owner can edit a draft or rejected course. Administrators review pending submissions. Rejection requires a reason. Deletion soft-deletes an editable draft. Existing enrollments retain access to archived courses.

Enrollment returns 402 for a paid course. Progress requires a unique client-generated UUID per event. Replay the same payload to retry. Reusing a UUID with different values returns 409. Elapsed seconds are a client-reported increment, up to 300 per event.

Quiz submission expects one answer per question in the attempt order. The server enforces the deadline, attempt count and grading. A started attempt is resumed until its deadline. Assignment grading requires course ownership.

404 covers missing and privately owned resources. Other common statuses are 401 for expired sessions, 403 for denied access, 409 for state conflicts, 422 for invalid input, 429 for authentication throttling and 503 for unavailable integrations.

## Additional transports

POST /api/v1/payments/webhook accepts raw Razorpay JSON and X-Razorpay-Signature. GET /api/v1/certificates/:id/download requires the owning student and returns application/pdf. POST /api/v1/ai/chat accepts text/event-stream through the Accept header. Delta frames carry text, done carries the validated result, and error terminates an interrupted generation. Disconnect to cancel.

Socket.IO accepts a JWT in handshake.auth.token. Send course:join with a course ObjectId and an acknowledgement callback. notification and discussion events carry an id. Reconnect with a current JWT and reload the authorized REST collection. Paginate notifications with the before ObjectId cursor.
