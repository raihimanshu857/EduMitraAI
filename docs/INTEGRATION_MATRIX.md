# API integration matrix

Each operation name indexes the shared Zod contract in `packages/shared/src/contracts.ts`. The `body`, `query`, and `output` fields identify the exact schemas. Every JSON response includes a request ID. Protected operations also read User and RefreshSession. Tests include both allowed and denied requests. See PROJECT_STATUS.md for execution evidence.

| Feature | Endpoint | Method | Request schema | Response schema | Authentication | Authorization | Backend service | Collections | Test coverage | Verification status |
|---|---|---|---|---|---|---|---|---|---|---|
| generateDraft | /api/v1/instructor/banks/:id/ai-drafts | POST | generateDraft.body / .query | generateDraft.output | Bearer JWT | Approved instructor | tutor | AssessmentDraft, Lesson, QuestionBank, AIQuota, AIUsageLog | Shared contract. See Phase 2 workflow tests for exercised scenarios | Local checks. Live provider pending |
| reviewDraft | /api/v1/instructor/ai-drafts/:id/review | POST | reviewDraft.body / .query | reviewDraft.output | Bearer JWT | Approved instructor | assessment | AssessmentDraft, Question, AuditLog | Shared contract. See Phase 2 workflow tests for exercised scenarios | Local suite |
| startRevision | /api/v1/learning/revisions/:id/start | POST | startRevision.body / .query | startRevision.output | Bearer JWT | Student | adaptive | Diagnostic, RevisionSchedule | Shared contract. See Phase 2 workflow tests for exercised scenarios | Local suite |
| pendingRefunds | /api/v1/admin/refunds | GET | pendingRefunds.body / .query | pendingRefunds.output | Bearer JWT | Administrator | commerce | Refund | Shared contract. See Phase 2 workflow tests for exercised scenarios | Local checks. Live provider pending |
| flags | /api/v1/admin/discussion-reports | GET | flags.body / .query | flags.output | Bearer JWT | Administrator | engagement | DiscussionFlag | Shared contract. See Phase 2 workflow tests for exercised scenarios | Local suite |
| learnerProfile | /api/v1/learning/profile | GET | learnerProfile.body / .query | learnerProfile.output | Bearer JWT | Student | adaptive | LearningProfile, Skill, SkillMastery, Recommendation, RevisionSchedule, Diagnostic, DiagnosticItem, Evidence, Course, Lesson, Enrollment | Shared contract. See Phase 2 workflow tests for exercised scenarios | Local suite |
| preferences | /api/v1/learning/preferences | PUT | preferences.body / .query | preferences.output | Bearer JWT | Student | adaptive | LearningProfile, Skill, SkillMastery, Recommendation, RevisionSchedule, Diagnostic, DiagnosticItem, Evidence, Course, Lesson, Enrollment | Shared contract. See Phase 2 workflow tests for exercised scenarios | Local suite |
| masteries | /api/v1/learning/mastery | GET | masteries.body / .query | masteries.output | Bearer JWT | Student | adaptive | LearningProfile, Skill, SkillMastery, Recommendation, RevisionSchedule, Diagnostic, DiagnosticItem, Evidence, Course, Lesson, Enrollment | Shared contract. See Phase 2 workflow tests for exercised scenarios | Local suite |
| path | /api/v1/learning/path | GET | path.body / .query | path.output | Bearer JWT | Student | adaptive | LearningProfile, Skill, SkillMastery, Recommendation, RevisionSchedule, Diagnostic, DiagnosticItem, Evidence, Course, Lesson, Enrollment | Shared contract. See Phase 2 workflow tests for exercised scenarios | Local suite |
| recommendations | /api/v1/learning/recommendations | GET | recommendations.body / .query | recommendations.output | Bearer JWT | Student | adaptive | LearningProfile, Skill, SkillMastery, Recommendation, RevisionSchedule, Diagnostic, DiagnosticItem, Evidence, Course, Lesson, Enrollment | Shared contract. See Phase 2 workflow tests for exercised scenarios | Local suite |
| dailyPlan | /api/v1/learning/daily-plan | GET | dailyPlan.body / .query | dailyPlan.output | Bearer JWT | Student | adaptive | LearningProfile, Skill, SkillMastery, Recommendation, RevisionSchedule, Diagnostic, DiagnosticItem, Evidence, Course, Lesson, Enrollment | Shared contract. See Phase 2 workflow tests for exercised scenarios | Local suite |
| revisions | /api/v1/learning/revisions | GET | revisions.body / .query | revisions.output | Bearer JWT | Student | adaptive | LearningProfile, Skill, SkillMastery, Recommendation, RevisionSchedule, Diagnostic, DiagnosticItem, Evidence, Course, Lesson, Enrollment | Shared contract. See Phase 2 workflow tests for exercised scenarios | Local suite |
| insights | /api/v1/learning/insights | GET | insights.body / .query | insights.output | Bearer JWT | Student | adaptive | LearningProfile, Skill, SkillMastery, Recommendation, RevisionSchedule, Diagnostic, DiagnosticItem, Evidence, Course, Lesson, Enrollment | Shared contract. See Phase 2 workflow tests for exercised scenarios | Local suite |
| diagnose | /api/v1/learning/diagnostic/start | POST | diagnose.body / .query | diagnose.output | Bearer JWT | Student | adaptive | LearningProfile, Skill, SkillMastery, Recommendation, RevisionSchedule, Diagnostic, DiagnosticItem, Evidence, Course, Lesson, Enrollment | Shared contract. See Phase 2 workflow tests for exercised scenarios | Local suite |
| submitDiagnostic | /api/v1/learning/diagnostic/submit | POST | submitDiagnostic.body / .query | submitDiagnostic.output | Bearer JWT | Student | adaptive | LearningProfile, Skill, SkillMastery, Recommendation, RevisionSchedule, Diagnostic, DiagnosticItem, Evidence, Course, Lesson, Enrollment | Shared contract. See Phase 2 workflow tests for exercised scenarios | Local suite |
| diagnosticHint | /api/v1/learning/diagnostic/:id/hint | POST | diagnosticHint.body / .query | diagnosticHint.output | Bearer JWT | Student | adaptive | LearningProfile, Skill, SkillMastery, Recommendation, RevisionSchedule, Diagnostic, DiagnosticItem, Evidence, Course, Lesson, Enrollment | Shared contract. See Phase 2 workflow tests for exercised scenarios | Local suite |
| feedback | /api/v1/learning/recommendations/:id/feedback | POST | feedback.body / .query | feedback.output | Bearer JWT | Student | adaptive | LearningProfile, Skill, SkillMastery, Recommendation, RevisionSchedule, Diagnostic, DiagnosticItem, Evidence, Course, Lesson, Enrollment | Shared contract. See Phase 2 workflow tests for exercised scenarios | Local suite |
| skill | /api/v1/admin/skills | POST | skill.body / .query | skill.output | Bearer JWT | Administrator | adaptive | LearningProfile, Skill, SkillMastery, Recommendation, RevisionSchedule, Diagnostic, DiagnosticItem, Evidence, Course, Lesson, Enrollment | Shared contract. See Phase 2 workflow tests for exercised scenarios | Local suite |
| diagnosticItem | /api/v1/admin/diagnostic-items | POST | diagnosticItem.body / .query | diagnosticItem.output | Bearer JWT | Administrator | adaptive | LearningProfile, Skill, SkillMastery, Recommendation, RevisionSchedule, Diagnostic, DiagnosticItem, Evidence, Course, Lesson, Enrollment | Shared contract. See Phase 2 workflow tests for exercised scenarios | Local suite |
| mapSkill | /api/v1/instructor/skills/:id | PUT | mapSkill.body / .query | mapSkill.output | Bearer JWT | Approved instructor | adaptive | LearningProfile, Skill, SkillMastery, Recommendation, RevisionSchedule, Diagnostic, DiagnosticItem, Evidence, Course, Lesson, Enrollment | Shared contract. See Phase 2 workflow tests for exercised scenarios | Local suite |
| aiChat | /api/v1/ai/chat | POST | aiChat.body / .query | aiChat.output | Bearer JWT | Student | tutor | AIConversation, AIMessage, AIUsageLog, AIQuota, KnowledgeDocument, KnowledgeChunk, QuizAttempt, Enrollment | Shared contract. See Phase 2 workflow tests for exercised scenarios | Local checks. Live provider pending |
| summarize | /api/v1/ai/summarize | POST | summarize.body / .query | summarize.output | Bearer JWT | Student | tutor | AIConversation, AIMessage, AIUsageLog, AIQuota, KnowledgeDocument, KnowledgeChunk, QuizAttempt, Enrollment | Shared contract. See Phase 2 workflow tests for exercised scenarios | Local checks. Live provider pending |
| flashcards | /api/v1/ai/flashcards | POST | flashcards.body / .query | flashcards.output | Bearer JWT | Student | tutor | AIConversation, AIMessage, AIUsageLog, AIQuota, KnowledgeDocument, KnowledgeChunk, QuizAttempt, Enrollment | Shared contract. See Phase 2 workflow tests for exercised scenarios | Local checks. Live provider pending |
| practiceQuestions | /api/v1/ai/practice-questions | POST | practiceQuestions.body / .query | practiceQuestions.output | Bearer JWT | Student | tutor | AIConversation, AIMessage, AIUsageLog, AIQuota, KnowledgeDocument, KnowledgeChunk, QuizAttempt, Enrollment | Shared contract. See Phase 2 workflow tests for exercised scenarios | Local checks. Live provider pending |
| explain | /api/v1/ai/explain | POST | explain.body / .query | explain.output | Bearer JWT | Student | tutor | AIConversation, AIMessage, AIUsageLog, AIQuota, KnowledgeDocument, KnowledgeChunk, QuizAttempt, Enrollment | Shared contract. See Phase 2 workflow tests for exercised scenarios | Local checks. Live provider pending |
| aiPlan | /api/v1/ai/study-plan | POST | aiPlan.body / .query | aiPlan.output | Bearer JWT | Student | tutor | AIConversation, AIMessage, AIUsageLog, AIQuota, KnowledgeDocument, KnowledgeChunk, QuizAttempt, Enrollment | Shared contract. See Phase 2 workflow tests for exercised scenarios | Local checks. Live provider pending |
| conversations | /api/v1/ai/conversations | GET | conversations.body / .query | conversations.output | Bearer JWT | Student | tutor | AIConversation, AIMessage, AIUsageLog, AIQuota, KnowledgeDocument, KnowledgeChunk, QuizAttempt, Enrollment | Shared contract. See Phase 2 workflow tests for exercised scenarios | Local checks. Live provider pending |
| conversation | /api/v1/ai/conversations/:id | GET | conversation.body / .query | conversation.output | Bearer JWT | Student | tutor | AIConversation, AIMessage, AIUsageLog, AIQuota, KnowledgeDocument, KnowledgeChunk, QuizAttempt, Enrollment | Shared contract. See Phase 2 workflow tests for exercised scenarios | Local checks. Live provider pending |
| deleteConversation | /api/v1/ai/conversations/:id | DELETE | deleteConversation.body / .query | deleteConversation.output | Bearer JWT | Student | tutor | AIConversation, AIMessage, AIUsageLog, AIQuota, KnowledgeDocument, KnowledgeChunk, QuizAttempt, Enrollment | Shared contract. See Phase 2 workflow tests for exercised scenarios | Local checks. Live provider pending |
| aiUsage | /api/v1/ai/usage | GET | aiUsage.body / .query | aiUsage.output | Bearer JWT | Student | tutor | AIConversation, AIMessage, AIUsageLog, AIQuota, KnowledgeDocument, KnowledgeChunk, QuizAttempt, Enrollment | Shared contract. See Phase 2 workflow tests for exercised scenarios | Local checks. Live provider pending |
| buy | /api/v1/payments/orders | POST | buy.body / .query | buy.output | Bearer JWT | Student | commerce | Order, Payment, Enrollment, Refund, Subscription, Coupon, WebhookReceipt | Shared contract. See Phase 2 workflow tests for exercised scenarios | Local checks. Live provider pending |
| verifyPayment | /api/v1/payments/verify | POST | verifyPayment.body / .query | verifyPayment.output | Bearer JWT | Student | commerce | Order, Payment, Enrollment, Refund, Subscription, Coupon, WebhookReceipt | Shared contract. See Phase 2 workflow tests for exercised scenarios | Local checks. Live provider pending |
| purchaseHistory | /api/v1/payments/history | GET | purchaseHistory.body / .query | purchaseHistory.output | Bearer JWT | Student | commerce | Order, Payment, Enrollment, Refund, Subscription, Coupon, WebhookReceipt | Shared contract. See Phase 2 workflow tests for exercised scenarios | Local checks. Live provider pending |
| receipt | /api/v1/payments/orders/:id | GET | receipt.body / .query | receipt.output | Bearer JWT | Student | commerce | Order, Payment, Enrollment, Refund, Subscription, Coupon, WebhookReceipt | Shared contract. See Phase 2 workflow tests for exercised scenarios | Local checks. Live provider pending |
| validateCoupon | /api/v1/payments/coupons/validate | POST | validateCoupon.body / .query | validateCoupon.output | Bearer JWT | Student | commerce | Order, Payment, Enrollment, Refund, Subscription, Coupon, WebhookReceipt | Shared contract. See Phase 2 workflow tests for exercised scenarios | Local checks. Live provider pending |
| plans | /api/v1/subscriptions/plans | GET | plans.body / .query | plans.output | Public | Guest | commerce | Order, Payment, Enrollment, Refund, Subscription, Coupon, WebhookReceipt | Shared contract. See Phase 2 workflow tests for exercised scenarios | Local checks. Live provider pending |
| subscribe | /api/v1/subscriptions/create | POST | subscribe.body / .query | subscribe.output | Bearer JWT | Student | commerce | Order, Payment, Enrollment, Refund, Subscription, Coupon, WebhookReceipt | Shared contract. See Phase 2 workflow tests for exercised scenarios | Local checks. Live provider pending |
| currentSubscription | /api/v1/subscriptions/current | GET | currentSubscription.body / .query | currentSubscription.output | Bearer JWT | Student | commerce | Order, Payment, Enrollment, Refund, Subscription, Coupon, WebhookReceipt | Shared contract. See Phase 2 workflow tests for exercised scenarios | Local checks. Live provider pending |
| cancelSubscription | /api/v1/subscriptions/cancel | POST | cancelSubscription.body / .query | cancelSubscription.output | Bearer JWT | Student | commerce | Order, Payment, Enrollment, Refund, Subscription, Coupon, WebhookReceipt | Shared contract. See Phase 2 workflow tests for exercised scenarios | Local checks. Live provider pending |
| requestRefund | /api/v1/refunds/request | POST | requestRefund.body / .query | requestRefund.output | Bearer JWT | Student | commerce | Order, Payment, Enrollment, Refund, Subscription, Coupon, WebhookReceipt | Shared contract. See Phase 2 workflow tests for exercised scenarios | Local checks. Live provider pending |
| processRefund | /api/v1/admin/refunds/:id/process | POST | processRefund.body / .query | processRefund.output | Bearer JWT | Administrator | commerce | Order, Payment, Enrollment, Refund, Subscription, Coupon, WebhookReceipt | Shared contract. See Phase 2 workflow tests for exercised scenarios | Local checks. Live provider pending |
| coupon | /api/v1/admin/coupons | POST | coupon.body / .query | coupon.output | Bearer JWT | Administrator | commerce | Order, Payment, Enrollment, Refund, Subscription, Coupon, WebhookReceipt | Shared contract. See Phase 2 workflow tests for exercised scenarios | Local checks. Live provider pending |
| notifications | /api/v1/notifications | GET | notifications.body / .query | notifications.output | Bearer JWT | Active verified account | engagement | Notification, Discussion, DiscussionReply, DiscussionFlag, LearningProfile, XPTransaction, Achievement, UserAchievement, Certificate | Shared contract. See Phase 2 workflow tests for exercised scenarios | Local suite |
| readNotice | /api/v1/notifications/:id/read | PUT | readNotice.body / .query | readNotice.output | Bearer JWT | Active verified account | engagement | Notification, Discussion, DiscussionReply, DiscussionFlag, LearningProfile, XPTransaction, Achievement, UserAchievement, Certificate | Shared contract. See Phase 2 workflow tests for exercised scenarios | Local suite |
| readAll | /api/v1/notifications/read-all | POST | readAll.body / .query | readAll.output | Bearer JWT | Active verified account | engagement | Notification, Discussion, DiscussionReply, DiscussionFlag, LearningProfile, XPTransaction, Achievement, UserAchievement, Certificate | Shared contract. See Phase 2 workflow tests for exercised scenarios | Local suite |
| discuss | /api/v1/courses/:id/discussions | POST | discuss.body / .query | discuss.output | Bearer JWT | Active verified account | engagement | Notification, Discussion, DiscussionReply, DiscussionFlag, LearningProfile, XPTransaction, Achievement, UserAchievement, Certificate | Shared contract. See Phase 2 workflow tests for exercised scenarios | Local suite |
| discussions | /api/v1/courses/:id/discussions | GET | discussions.body / .query | discussions.output | Bearer JWT | Active verified account | engagement | Notification, Discussion, DiscussionReply, DiscussionFlag, LearningProfile, XPTransaction, Achievement, UserAchievement, Certificate | Shared contract. See Phase 2 workflow tests for exercised scenarios | Local suite |
| reply | /api/v1/discussions/:id/replies | POST | reply.body / .query | reply.output | Bearer JWT | Active verified account | engagement | Notification, Discussion, DiscussionReply, DiscussionFlag, LearningProfile, XPTransaction, Achievement, UserAchievement, Certificate | Shared contract. See Phase 2 workflow tests for exercised scenarios | Local suite |
| replies | /api/v1/discussions/:id/replies | GET | replies.body / .query | replies.output | Bearer JWT | Active verified account | engagement | Notification, Discussion, DiscussionReply, DiscussionFlag, LearningProfile, XPTransaction, Achievement, UserAchievement, Certificate | Shared contract. See Phase 2 workflow tests for exercised scenarios | Local suite |
| announcement | /api/v1/courses/:id/announcements | POST | announcement.body / .query | announcement.output | Bearer JWT | Approved instructor | engagement | Notification, Discussion, DiscussionReply, DiscussionFlag, LearningProfile, XPTransaction, Achievement, UserAchievement, Certificate | Shared contract. See Phase 2 workflow tests for exercised scenarios | Local suite |
| flag | /api/v1/discussions/:id/report | POST | flag.body / .query | flag.output | Bearer JWT | Active verified account | engagement | Notification, Discussion, DiscussionReply, DiscussionFlag, LearningProfile, XPTransaction, Achievement, UserAchievement, Certificate | Shared contract. See Phase 2 workflow tests for exercised scenarios | Local suite |
| moderate | /api/v1/admin/discussions/:id/archive | POST | moderate.body / .query | moderate.output | Bearer JWT | Administrator | engagement | Notification, Discussion, DiscussionReply, DiscussionFlag, LearningProfile, XPTransaction, Achievement, UserAchievement, Certificate | Shared contract. See Phase 2 workflow tests for exercised scenarios | Local suite |
| rewards | /api/v1/learning/rewards | GET | rewards.body / .query | rewards.output | Bearer JWT | Student | engagement | Notification, Discussion, DiscussionReply, DiscussionFlag, LearningProfile, XPTransaction, Achievement, UserAchievement, Certificate | Shared contract. See Phase 2 workflow tests for exercised scenarios | Local suite |
| leaders | /api/v1/learning/leaderboard | GET | leaders.body / .query | leaders.output | Bearer JWT | Student | engagement | Notification, Discussion, DiscussionReply, DiscussionFlag, LearningProfile, XPTransaction, Achievement, UserAchievement, Certificate | Shared contract. See Phase 2 workflow tests for exercised scenarios | Local suite |
| certificates | /api/v1/certificates | GET | certificates.body / .query | certificates.output | Bearer JWT | Student | engagement | Notification, Discussion, DiscussionReply, DiscussionFlag, LearningProfile, XPTransaction, Achievement, UserAchievement, Certificate | Shared contract. See Phase 2 workflow tests for exercised scenarios | Local suite |
| verifyCert | /api/v1/certificates/:id/verify | GET | verifyCert.body / .query | verifyCert.output | Public | Guest | engagement | Notification, Discussion, DiscussionReply, DiscussionFlag, LearningProfile, XPTransaction, Achievement, UserAchievement, Certificate | Shared contract. See Phase 2 workflow tests for exercised scenarios | Local suite |
| revokeCert | /api/v1/admin/certificates/:id/revoke | POST | revokeCert.body / .query | revokeCert.output | Bearer JWT | Administrator | engagement | Notification, Discussion, DiscussionReply, DiscussionFlag, LearningProfile, XPTransaction, Achievement, UserAchievement, Certificate | Shared contract. See Phase 2 workflow tests for exercised scenarios | Local suite |
| erase | /api/v1/privacy/delete-account | POST | erase.body / .query | erase.output | Bearer JWT | Student | engagement | Notification, Discussion, DiscussionReply, DiscussionFlag, LearningProfile, XPTransaction, Achievement, UserAchievement, Certificate | Shared contract. See Phase 2 workflow tests for exercised scenarios | Local suite |
| studentAnalytics | /api/v1/analytics/student | GET | studentAnalytics.body / .query | studentAnalytics.output | Bearer JWT | Student | analytics | User, Course, Enrollment, LearningEvent, QuizAttempt, AIUsageLog, Order, Payment, SkillMastery, RevisionSchedule | Shared contract. See Phase 2 workflow tests for exercised scenarios | Local suite |
| instructorAnalytics | /api/v1/analytics/instructor/:id | GET | instructorAnalytics.body / .query | instructorAnalytics.output | Bearer JWT | Approved instructor | analytics | User, Course, Enrollment, LearningEvent, QuizAttempt, AIUsageLog, Order, Payment, SkillMastery, RevisionSchedule | Shared contract. See Phase 2 workflow tests for exercised scenarios | Local suite |
| adminAnalytics | /api/v1/analytics/admin | GET | adminAnalytics.body / .query | adminAnalytics.output | Bearer JWT | Administrator | analytics | User, Course, Enrollment, LearningEvent, QuizAttempt, AIUsageLog, Order, Payment, SkillMastery, RevisionSchedule | Shared contract. See Phase 2 workflow tests for exercised scenarios | Local suite |
| jobHealth | /api/v1/admin/jobs | GET | jobHealth.body / .query | jobHealth.output | Bearer JWT | Administrator | analytics | User, Course, Enrollment, LearningEvent, QuizAttempt, AIUsageLog, Order, Payment, SkillMastery, RevisionSchedule | Shared contract. See Phase 2 workflow tests for exercised scenarios | Local suite |
| attemptResult | /api/v1/attempts/:id/result | GET | attemptResult.body / .query | attemptResult.output | Bearer JWT | Student | assessment | QuizAttempt, Quiz, Question, Enrollment | HTTP integration and shared contract | Local suite |
| agenda | /api/v1/learning/agenda | GET | agenda.body / .query | agenda.output | Bearer JWT | Student | learning | Quiz, Assignment, Enrollment | HTTP integration and shared contract | Local suite |
| unreadCount | /api/v1/notifications/unread-count | GET | unreadCount.body / .query | unreadCount.output | Bearer JWT | Active verified account | engagement | Notification | HTTP integration and shared contract | Local suite |
| adminSeries | /api/v1/admin/activity-series | GET | adminSeries.body / .query | adminSeries.output | Bearer JWT | Administrator | analytics | Payment, AIUsageLog | HTTP integration and shared contract | Local suite |
| reorderLessons | /api/v1/modules/:id/lesson-order | PUT | reorderLessons.body / .query | reorderLessons.output | Bearer JWT | Approved instructor | catalog | Course, CourseModule, Lesson | HTTP integration and shared contract | Local suite |
| publicSyllabus | /api/v1/courses/:id/syllabus | GET | publicSyllabus.body / .query | publicSyllabus.output | Public | Guest | catalog | Course, CourseModule, Lesson | HTTP integration and shared contract | Local suite |
| contact | /api/v1/contact | POST | contact.body / .query | contact.output | Public | Guest | admin | ContactMessage | HTTP integration and shared contract | Local suite |
| inbox | /api/v1/admin/contact | GET | inbox.body / .query | inbox.output | Bearer JWT | Administrator | admin | ContactMessage | HTTP integration and shared contract | Local suite |
| adminPayments | /api/v1/admin/payments | GET | adminPayments.body / .query | adminPayments.output | Bearer JWT | Administrator | admin | Payment | HTTP integration and shared contract | Local suite |
| adminSubscriptions | /api/v1/admin/subscriptions | GET | adminSubscriptions.body / .query | adminSubscriptions.output | Bearer JWT | Administrator | admin | Subscription | HTTP integration and shared contract | Local suite |
| instructorCourse | /api/v1/instructor/courses/:id | GET | instructorCourse.body / .query | instructorCourse.output | Bearer JWT | Approved instructor | catalog | Course | HTTP integration and shared contract | Local suite |
| register | /api/v1/auth/register | POST | register.body / .query | register.output | Public | Guest | identity | User, UserProfile, VerificationToken, MailDelivery | HTTP integration and shared contract | Local suite |
| login | /api/v1/auth/login | POST | login.body / .query | login.output | Public | Guest | identity | User, RefreshSession | HTTP integration and shared contract | Local suite |
| logout | /api/v1/auth/logout | POST | logout.body / .query | logout.output | Bearer JWT | Active verified account | identity | User, RefreshSession | HTTP integration and shared contract | Local suite |
| logoutAll | /api/v1/auth/logout-all | POST | logoutAll.body / .query | logoutAll.output | Bearer JWT | Active verified account | identity | User, RefreshSession | HTTP integration and shared contract | Local suite |
| refresh | /api/v1/auth/refresh | POST | refresh.body / .query | refresh.output | Refresh cookie | Guest | identity | User, RefreshSession | HTTP integration and shared contract | Local suite |
| verify | /api/v1/auth/verify-email | POST | verify.body / .query | verify.output | Public | Guest | identity | User, VerificationToken | HTTP integration and shared contract | Local suite |
| resend | /api/v1/auth/resend-verification | POST | resend.body / .query | resend.output | Public | Guest | identity | User, VerificationToken, MailDelivery | HTTP integration and shared contract | Local suite |
| forgot | /api/v1/auth/forgot-password | POST | forgot.body / .query | forgot.output | Public | Guest | identity | User, PasswordResetToken, MailDelivery | HTTP integration and shared contract | Local suite |
| reset | /api/v1/auth/reset-password | POST | reset.body / .query | reset.output | Public | Guest | identity | User, RefreshSession, PasswordResetToken | HTTP integration and shared contract | Local suite |
| changePassword | /api/v1/auth/change-password | POST | changePassword.body / .query | changePassword.output | Bearer JWT | Active verified account | identity | User, RefreshSession | HTTP integration and shared contract | Local suite |
| me | /api/v1/auth/me | GET | me.body / .query | me.output | Bearer JWT | Active verified account | identity | User | HTTP integration and shared contract | Local suite |
| sessions | /api/v1/auth/sessions | GET | sessions.body / .query | sessions.output | Bearer JWT | Active verified account | identity | User, RefreshSession | HTTP integration and shared contract | Local suite |
| revokeSession | /api/v1/auth/sessions/:id | DELETE | revokeSession.body / .query | revokeSession.output | Bearer JWT | Active verified account | identity | User, RefreshSession | HTTP integration and shared contract | Local suite |
| getProfile | /api/v1/profile | GET | getProfile.body / .query | getProfile.output | Bearer JWT | Active verified account | identity | UserProfile | HTTP integration and shared contract | Local suite |
| editProfile | /api/v1/profile | PATCH | editProfile.body / .query | editProfile.output | Bearer JWT | Active verified account | identity | UserProfile | HTTP integration and shared contract | Local suite |
| deactivate | /api/v1/profile/deactivate | POST | deactivate.body / .query | deactivate.output | Bearer JWT | Active verified account | identity | User, RefreshSession, AuditLog, PlatformSetting | HTTP integration and shared contract | Local suite |
| categories | /api/v1/categories | GET | categories.body / .query | categories.output | Public | Guest | catalog | Category | HTTP integration and shared contract | Local suite |
| createCategory | /api/v1/admin/categories | POST | createCategory.body / .query | createCategory.output | Bearer JWT | Administrator | admin | Category, AuditLog | HTTP integration and shared contract | Local suite |
| editCategory | /api/v1/admin/categories/:id | PATCH | editCategory.body / .query | editCategory.output | Bearer JWT | Administrator | admin | Category, AuditLog | HTTP integration and shared contract | Local suite |
| catalog | /api/v1/courses | GET | catalog.body / .query | catalog.output | Public | Guest | catalog | Course, Enrollment | HTTP integration and shared contract | Local suite |
| courseDetail | /api/v1/courses/:id | GET | courseDetail.body / .query | courseDetail.output | Public | Guest | catalog | Course | HTTP integration and shared contract | Local suite |
| createCourse | /api/v1/courses | POST | createCourse.body / .query | createCourse.output | Bearer JWT | Approved instructor | catalog | Course, Category | HTTP integration and shared contract | Local suite |
| editCourse | /api/v1/courses/:id | PATCH | editCourse.body / .query | editCourse.output | Bearer JWT | Approved instructor | catalog | Course, Category | HTTP integration and shared contract | Local suite |
| deleteCourse | /api/v1/courses/:id | DELETE | deleteCourse.body / .query | deleteCourse.output | Bearer JWT | Approved instructor | catalog | Course | HTTP integration and shared contract | Local suite |
| manageCourses | /api/v1/instructor/courses | GET | manageCourses.body / .query | manageCourses.output | Bearer JWT | Approved instructor | catalog | Course | HTTP integration and shared contract | Local suite |
| transition | /api/v1/courses/:id/transition | POST | transition.body / .query | transition.output | Bearer JWT | Active verified account | catalog | Course, Lesson, AuditLog | HTTP integration and shared contract | Local suite |
| feature | /api/v1/admin/courses/:id/featured | PATCH | feature.body / .query | feature.output | Bearer JWT | Administrator | admin | Course, AuditLog | HTTP integration and shared contract | Local suite |
| moderationQueue | /api/v1/admin/courses | GET | moderationQueue.body / .query | moderationQueue.output | Bearer JWT | Administrator | admin | Course | HTTP integration and shared contract | Local suite |
| createModule | /api/v1/courses/:id/modules | POST | createModule.body / .query | createModule.output | Bearer JWT | Approved instructor | catalog | Course, CourseModule | HTTP integration and shared contract | Local suite |
| editModule | /api/v1/modules/:id | PATCH | editModule.body / .query | editModule.output | Bearer JWT | Approved instructor | catalog | Course, CourseModule | HTTP integration and shared contract | Local suite |
| modules | /api/v1/courses/:id/modules | GET | modules.body / .query | modules.output | Bearer JWT | Active verified account | catalog | Course, Enrollment, CourseModule | HTTP integration and shared contract | Local suite |
| createLesson | /api/v1/modules/:id/lessons | POST | createLesson.body / .query | createLesson.output | Bearer JWT | Approved instructor | catalog | Course, CourseModule, Lesson, MediaAsset | HTTP integration and shared contract | Local suite |
| editLesson | /api/v1/lessons/:id | PATCH | editLesson.body / .query | editLesson.output | Bearer JWT | Approved instructor | catalog | Course, CourseModule, Lesson, MediaAsset | HTTP integration and shared contract | Local suite |
| lessons | /api/v1/modules/:id/lessons | GET | lessons.body / .query | lessons.output | Bearer JWT | Active verified account | catalog | Course, CourseModule, Lesson, Enrollment, LessonProgress | HTTP integration and shared contract | Local suite |
| lessonDetail | /api/v1/lessons/:id | GET | lessonDetail.body / .query | lessonDetail.output | Bearer JWT | Active verified account | catalog | Course, CourseModule, Lesson, Enrollment, LessonProgress | HTTP integration and shared contract | Local suite |
| signUpload | /api/v1/courses/:id/uploads | POST | signUpload.body / .query | signUpload.output | Bearer JWT | Approved instructor | catalog/media | Course, MediaAsset | SDK signature and unavailable-provider response | Local checks. Live provider pending |
| confirmUpload | /api/v1/uploads/:id/confirm | POST | confirmUpload.body / .query | confirmUpload.output | Bearer JWT | Approved instructor | catalog/media | Course, MediaAsset | Unavailable-provider response | Local checks. Live provider pending |
| mediaAccess | /api/v1/lessons/:id/media | GET | mediaAccess.body / .query | mediaAccess.output | Bearer JWT | Active verified account | catalog/media | Course, Lesson, Enrollment, LessonProgress, MediaAsset | Unavailable-provider response | Local checks. Live provider pending |
| enroll | /api/v1/courses/:id/enroll | POST | enroll.body / .query | enroll.output | Bearer JWT | Student | learning | Course, Enrollment | HTTP integration and shared contract | Local suite |
| library | /api/v1/library | GET | library.body / .query | library.output | Bearer JWT | Student | learning | Enrollment, Course | HTTP integration and shared contract | Local suite |
| track | /api/v1/lessons/:id/progress | POST | track.body / .query | track.output | Bearer JWT | Student | learning | Course, Lesson, Enrollment, LessonProgress, LearningEvent, XPTransaction | HTTP integration and shared contract | Local suite |
| progress | /api/v1/courses/:id/progress | GET | progress.body / .query | progress.output | Bearer JWT | Student | learning | Enrollment, LessonProgress | HTTP integration and shared contract | Local suite |
| history | /api/v1/activity | GET | history.body / .query | history.output | Bearer JWT | Student | learning | LearningEvent | HTTP integration and shared contract | Local suite |
| addNote | /api/v1/lessons/:id/notes | POST | addNote.body / .query | addNote.output | Bearer JWT | Student | learning | Course, Lesson, Enrollment, LessonProgress, StudentNote | HTTP integration and shared contract | Local suite |
| editNote | /api/v1/notes/:id | PATCH | editNote.body / .query | editNote.output | Bearer JWT | Student | learning | StudentNote | HTTP integration and shared contract | Local suite |
| removeNote | /api/v1/notes/:id | DELETE | removeNote.body / .query | removeNote.output | Bearer JWT | Student | learning | StudentNote | HTTP integration and shared contract | Local suite |
| notes | /api/v1/notes | GET | notes.body / .query | notes.output | Bearer JWT | Student | learning | StudentNote | HTTP integration and shared contract | Local suite |
| addBookmark | /api/v1/lessons/:id/bookmark | PUT | addBookmark.body / .query | addBookmark.output | Bearer JWT | Student | learning | Course, Lesson, Enrollment, LessonProgress, Bookmark | HTTP integration and shared contract | Local suite |
| removeBookmark | /api/v1/bookmarks/:id | DELETE | removeBookmark.body / .query | removeBookmark.output | Bearer JWT | Student | learning | Bookmark | HTTP integration and shared contract | Local suite |
| bookmarks | /api/v1/bookmarks | GET | bookmarks.body / .query | bookmarks.output | Bearer JWT | Student | learning | Bookmark | HTTP integration and shared contract | Local suite |
| review | /api/v1/courses/:id/review | PUT | review.body / .query | review.output | Bearer JWT | Student | catalog | Course, Review, Enrollment | HTTP integration and shared contract | Local suite |
| reviews | /api/v1/courses/:id/reviews | GET | reviews.body / .query | reviews.output | Public | Guest | catalog | Course, Review | HTTP integration and shared contract | Local suite |
| createBank | /api/v1/courses/:id/banks | POST | createBank.body / .query | createBank.output | Bearer JWT | Approved instructor | assessment | Course, QuestionBank | HTTP integration and shared contract | Local suite |
| banks | /api/v1/courses/:id/banks | GET | banks.body / .query | banks.output | Bearer JWT | Approved instructor | assessment | Course, QuestionBank | HTTP integration and shared contract | Local suite |
| addQuestion | /api/v1/banks/:id/questions | POST | addQuestion.body / .query | addQuestion.output | Bearer JWT | Approved instructor | assessment | Course, QuestionBank, Question | HTTP integration and shared contract | Local suite |
| questions | /api/v1/banks/:id/questions | GET | questions.body / .query | questions.output | Bearer JWT | Approved instructor | assessment | Course, QuestionBank, Question | HTTP integration and shared contract | Local suite |
| createQuiz | /api/v1/courses/:id/quizzes | POST | createQuiz.body / .query | createQuiz.output | Bearer JWT | Approved instructor | assessment | Course, Question, Quiz | HTTP integration and shared contract | Local suite |
| quizzes | /api/v1/courses/:id/quizzes | GET | quizzes.body / .query | quizzes.output | Bearer JWT | Active verified account | assessment | Course, Enrollment, Quiz | HTTP integration and shared contract | Local suite |
| startQuiz | /api/v1/quizzes/:id/attempts | POST | startQuiz.body / .query | startQuiz.output | Bearer JWT | Student | assessment | Enrollment, Question, Quiz, QuizAttempt | HTTP integration and shared contract | Local suite |
| submitQuiz | /api/v1/attempts/:id/submit | POST | submitQuiz.body / .query | submitQuiz.output | Bearer JWT | Student | assessment | Enrollment, Question, Quiz, QuizAttempt | HTTP integration and shared contract | Local suite |
| attempts | /api/v1/attempts | GET | attempts.body / .query | attempts.output | Bearer JWT | Student | assessment | QuizAttempt | HTTP integration and shared contract | Local suite |
| createAssignment | /api/v1/courses/:id/assignments | POST | createAssignment.body / .query | createAssignment.output | Bearer JWT | Approved instructor | assessment | Course, Assignment | HTTP integration and shared contract | Local suite |
| assignments | /api/v1/courses/:id/assignments | GET | assignments.body / .query | assignments.output | Bearer JWT | Active verified account | assessment | Course, Enrollment, Assignment | HTTP integration and shared contract | Local suite |
| submitAssignment | /api/v1/assignments/:id/submissions | POST | submitAssignment.body / .query | submitAssignment.output | Bearer JWT | Student | assessment | Enrollment, Assignment, AssignmentSubmission | HTTP integration and shared contract | Local suite |
| submissions | /api/v1/assignments/:id/submissions | GET | submissions.body / .query | submissions.output | Bearer JWT | Active verified account | assessment | Enrollment, Assignment, AssignmentSubmission | HTTP integration and shared contract | Local suite |
| grade | /api/v1/submissions/:id | PATCH | grade.body / .query | grade.output | Bearer JWT | Approved instructor | assessment | Course, Assignment, AssignmentSubmission | HTTP integration and shared contract | Local suite |
| roster | /api/v1/instructor/courses/:id/enrollments | GET | roster.body / .query | roster.output | Bearer JWT | Approved instructor | catalog | Course, Enrollment | HTTP integration and shared contract | Local suite |
| performance | /api/v1/instructor/courses/:id/performance | GET | performance.body / .query | performance.output | Bearer JWT | Approved instructor | assessment | QuizAttempt | HTTP integration and shared contract | Local suite |
| users | /api/v1/admin/users | GET | users.body / .query | users.output | Bearer JWT | Administrator | admin | User | HTTP integration and shared contract | Local suite |
| approveInstructor | /api/v1/admin/users/:id/approve | POST | approveInstructor.body / .query | approveInstructor.output | Bearer JWT | Administrator | admin | User, AuditLog | HTTP integration and shared contract | Local suite |
| accountStatus | /api/v1/admin/users/:id/status | PATCH | accountStatus.body / .query | accountStatus.output | Bearer JWT | Administrator | admin | User, PlatformSetting, AuditLog, RefreshSession | HTTP integration and shared contract | Local suite |
| adminEnrollments | /api/v1/admin/enrollments | GET | adminEnrollments.body / .query | adminEnrollments.output | Bearer JWT | Administrator | admin | Enrollment | HTTP integration and shared contract | Local suite |
| enrollmentStatus | /api/v1/admin/enrollments/:id | PATCH | enrollmentStatus.body / .query | enrollmentStatus.output | Bearer JWT | Administrator | admin | Enrollment, AuditLog | HTTP integration and shared contract | Local suite |
| settings | /api/v1/admin/settings | GET | settings.body / .query | settings.output | Bearer JWT | Administrator | admin | PlatformSetting | HTTP integration and shared contract | Local suite |
| saveSetting | /api/v1/admin/settings | PUT | saveSetting.body / .query | saveSetting.output | Bearer JWT | Administrator | admin | PlatformSetting, AuditLog | HTTP integration and shared contract | Local suite |
| audits | /api/v1/admin/audit | GET | audits.body / .query | audits.output | Bearer JWT | Administrator | admin | AuditLog | HTTP integration and shared contract | Local suite |
| report | /api/v1/courses/:id/reports | POST | report.body / .query | report.output | Bearer JWT | Active verified account | admin | Course, ModerationReport | HTTP integration and shared contract | Local suite |
| reports | /api/v1/admin/reports | GET | reports.body / .query | reports.output | Bearer JWT | Administrator | admin | ModerationReport | HTTP integration and shared contract | Local suite |
| resolve | /api/v1/admin/reports/:id | PATCH | resolve.body / .query | resolve.output | Bearer JWT | Administrator | admin | ModerationReport, AuditLog | HTTP integration and shared contract | Local suite |
| Google sign-in | /api/v1/auth/google | GET | None | 302 redirect | Guest | Guest | identity/oauth | Redis | Local redirect and PKCE tested. Live consent pending | Local redirect and PKCE tested. Live consent pending |
| Google callback | /api/v1/auth/google/callback | GET | code, state | 302 redirect | State, browser cookie, PKCE and ID token | State, browser cookie, PKCE and ID token | identity/oauth | Redis, User, UserProfile, RefreshSession | Browser binding tested. Live code exchange pending | Browser binding tested. Live code exchange pending |
| Liveness | /health/live | GET | None | Health envelope | Guest | Guest | runtime | None | Local HTTP test | Local HTTP test |
| Readiness | /health/ready | GET | None | Health envelope | Guest | Guest | runtime | MongoDB and Redis | Local HTTP test | Local HTTP test |
| OpenAPI | /openapi.json | GET | None | OpenAPI 3.1 | Guest | Guest | documentation | None | Generated from shared contracts | Generated from shared contracts |
| Swagger UI | /docs | GET | None | HTML | Guest | Guest | documentation | None | Explorer mounted | Explorer mounted |
| Provider webhook | /api/v1/payments/webhook | POST | Raw signed JSON | Acknowledgement | HMAC | Provider state verification | commerce | WebhookReceipt, Order, Payment, Subscription, Enrollment | Replay and reconciliation tests | Local gateway fixture |
| Certificate PDF | /api/v1/certificates/:id/download | GET | Certificate ObjectId | application/pdf | JWT | Issued to learner | certificate | Certificate, Enrollment | Ownership, download and visual inspection | Local suite |
| Tutor SSE | /api/v1/ai/chat | POST | tutorRequest | delta, done, error | JWT | Enrolled learner | tutor | AIConversation, AIMessage, AIQuota | Stream lifecycle | Test provider |
| Live updates | /socket.io | Socket.IO | course:join | notification, discussion | JWT | Rechecked user or course room | realtime | Notification, Discussion, Enrollment | Redis delivery and denied room | Local suite |

## Phase 3 browser integration

The table records operation references in browser source and named HTTP test suites. A source reference establishes wiring. Browser journey results and screenshots are recorded in PROJECT_STATUS.md. All rows participate in the generated OpenAPI contract check.

| Operation | Browser source | Additional test references |
|---|---|---|
| generateDraft | Studio.tsx | advanced.test.ts |
| reviewDraft | Studio.tsx | advanced.test.ts |
| startRevision | Learning.tsx | advanced.test.ts |
| pendingRefunds | Admin.tsx | Shared contract check |
| flags | Admin.tsx | Shared contract check |
| learnerProfile | Learning.tsx | advanced.test.ts |
| preferences | Learning.tsx | advanced.test.ts |
| masteries | Learning.tsx | advanced.test.ts |
| path | Learning.tsx, Workspace.tsx | advanced.test.ts |
| recommendations | Learning.tsx | advanced.test.ts |
| dailyPlan | Learning.tsx | advanced.test.ts |
| revisions | Learning.tsx | advanced.test.ts |
| insights | Learning.tsx | Shared contract check |
| diagnose | Learning.tsx | advanced.test.ts |
| submitDiagnostic | Learning.tsx | advanced.test.ts |
| diagnosticHint | Learning.tsx | advanced.test.ts |
| feedback | Learning.tsx, Studio.tsx | advanced.test.ts |
| skill | Service-side or indirect caller | advanced.test.ts |
| diagnosticItem | Service-side or indirect caller | advanced.test.ts |
| mapSkill | Service-side or indirect caller | Shared contract check |
| aiChat | Tutor.tsx | advanced.test.ts |
| summarize | Tutor.tsx | Shared contract check |
| flashcards | Tutor.tsx | advanced.test.ts |
| practiceQuestions | Tutor.tsx | Shared contract check |
| explain | Tutor.tsx | Shared contract check |
| aiPlan | Tutor.tsx | Shared contract check |
| conversations | Tutor.tsx | Shared contract check |
| conversation | Tutor.tsx | advanced.test.ts |
| deleteConversation | Tutor.tsx | Shared contract check |
| aiUsage | Tutor.tsx | advanced.test.ts |
| buy | billing.tsx | advanced.test.ts |
| verifyPayment | billing.tsx | advanced.test.ts |
| purchaseHistory | billing.tsx, Workspace.tsx | Shared contract check |
| receipt | billing.tsx, Workspace.tsx | advanced.test.ts |
| validateCoupon | billing.tsx | advanced.test.ts |
| plans | billing.tsx, Public.tsx | advanced.test.ts |
| subscribe | billing.tsx | advanced.test.ts |
| currentSubscription | billing.tsx, Workspace.tsx | Shared contract check |
| cancelSubscription | billing.tsx | advanced.test.ts |
| requestRefund | billing.tsx | advanced.test.ts |
| processRefund | Admin.tsx | advanced.test.ts |
| coupon | Admin.tsx | advanced.test.ts |
| notifications | Learning.tsx, Workspace.tsx | advanced.test.ts |
| readNotice | Learning.tsx | advanced.test.ts |
| readAll | Learning.tsx | advanced.test.ts |
| discuss | Player.tsx | advanced.test.ts |
| discussions | Player.tsx | advanced.test.ts |
| reply | Player.tsx | Shared contract check |
| replies | Player.tsx | Shared contract check |
| announcement | Teaching.tsx | Shared contract check |
| flag | Player.tsx | advanced.test.ts |
| moderate | Admin.tsx | advanced.test.ts |
| rewards | Learning.tsx, Workspace.tsx | advanced.test.ts |
| leaders | Learning.tsx | Shared contract check |
| certificates | Learning.tsx, Workspace.tsx | advanced.test.ts |
| verifyCert | main.tsx | advanced.test.ts |
| revokeCert | Service-side or indirect caller | advanced.test.ts |
| erase | Service-side or indirect caller | advanced.test.ts |
| studentAnalytics | Learning.tsx, Workspace.tsx | advanced.test.ts |
| instructorAnalytics | Teaching.tsx | advanced.test.ts |
| adminAnalytics | Admin.tsx | advanced.test.ts |
| jobHealth | Admin.tsx | Shared contract check |
| attemptResult | Player.tsx | workflow.test.ts |
| agenda | Learning.tsx | workflow.test.ts |
| unreadCount | Workspace.tsx | workflow.test.ts |
| adminSeries | Admin.tsx | workflow.test.ts |
| reorderLessons | Teaching.tsx | workflow.test.ts |
| publicSyllabus | Player.tsx, Public.tsx | workflow.test.ts |
| contact | main.tsx, Public.tsx | workflow.test.ts |
| inbox | Admin.tsx | workflow.test.ts |
| adminPayments | Admin.tsx | workflow.test.ts |
| adminSubscriptions | Admin.tsx | workflow.test.ts |
| instructorCourse | Teaching.tsx | workflow.test.ts |
| register | Access.tsx, Admin.tsx, main.tsx | workflow.test.ts |
| login | Access.tsx, client.ts, main.tsx | workflow.test.ts, advanced.test.ts |
| logout | Workspace.tsx | workflow.test.ts |
| logoutAll | Service-side or indirect caller | workflow.test.ts |
| refresh | client.ts | Shared contract check |
| verify | Access.tsx, main.tsx | workflow.test.ts |
| resend | Service-side or indirect caller | workflow.test.ts |
| forgot | Access.tsx, main.tsx | workflow.test.ts |
| reset | Access.tsx, main.tsx | workflow.test.ts |
| changePassword | Learning.tsx | workflow.test.ts |
| me | Service-side or indirect caller | workflow.test.ts, advanced.test.ts |
| sessions | Learning.tsx | workflow.test.ts |
| revokeSession | Learning.tsx | workflow.test.ts |
| getProfile | Learning.tsx | workflow.test.ts |
| editProfile | Learning.tsx | workflow.test.ts |
| deactivate | Service-side or indirect caller | workflow.test.ts |
| categories | Admin.tsx, Public.tsx, Teaching.tsx, Workspace.tsx | workflow.test.ts |
| createCategory | Admin.tsx | workflow.test.ts |
| editCategory | Admin.tsx | workflow.test.ts |
| catalog | Public.tsx | workflow.test.ts |
| courseDetail | Public.tsx, ui.tsx | workflow.test.ts |
| createCourse | Teaching.tsx | workflow.test.ts |
| editCourse | Teaching.tsx | workflow.test.ts |
| deleteCourse | Service-side or indirect caller | workflow.test.ts |
| manageCourses | Teaching.tsx | workflow.test.ts |
| transition | Admin.tsx, Teaching.tsx | workflow.test.ts |
| feature | Admin.tsx | workflow.test.ts |
| moderationQueue | Admin.tsx | workflow.test.ts |
| createModule | Teaching.tsx | workflow.test.ts |
| editModule | Teaching.tsx | workflow.test.ts |
| modules | Player.tsx, Studio.tsx, Teaching.tsx | workflow.test.ts |
| createLesson | Teaching.tsx | workflow.test.ts |
| editLesson | Teaching.tsx | workflow.test.ts |
| lessons | Player.tsx, Studio.tsx, Teaching.tsx | workflow.test.ts |
| lessonDetail | Player.tsx, Teaching.tsx | workflow.test.ts |
| signUpload | Teaching.tsx | workflow.test.ts |
| confirmUpload | Teaching.tsx | workflow.test.ts |
| mediaAccess | Player.tsx | workflow.test.ts |
| enroll | Public.tsx | workflow.test.ts, advanced.test.ts |
| library | Learning.tsx, Tutor.tsx, Workspace.tsx | workflow.test.ts |
| track | Player.tsx | workflow.test.ts, advanced.test.ts |
| progress | Player.tsx | workflow.test.ts |
| history | Service-side or indirect caller | workflow.test.ts |
| addNote | Player.tsx | workflow.test.ts |
| editNote | Player.tsx | workflow.test.ts |
| removeNote | Player.tsx | workflow.test.ts |
| notes | Player.tsx | workflow.test.ts |
| addBookmark | Player.tsx | workflow.test.ts |
| removeBookmark | Player.tsx | workflow.test.ts |
| bookmarks | Player.tsx | workflow.test.ts |
| review | Player.tsx | workflow.test.ts |
| reviews | Public.tsx, Teaching.tsx | workflow.test.ts |
| createBank | Studio.tsx | workflow.test.ts |
| banks | Studio.tsx | workflow.test.ts |
| addQuestion | Studio.tsx | workflow.test.ts |
| questions | Studio.tsx | workflow.test.ts |
| createQuiz | Studio.tsx | workflow.test.ts |
| quizzes | Learning.tsx, Player.tsx, Studio.tsx | workflow.test.ts |
| startQuiz | Player.tsx | workflow.test.ts, advanced.test.ts |
| submitQuiz | Player.tsx | workflow.test.ts, advanced.test.ts |
| attempts | Player.tsx | workflow.test.ts |
| createAssignment | Studio.tsx | workflow.test.ts |
| assignments | Learning.tsx, Player.tsx, Studio.tsx | workflow.test.ts |
| submitAssignment | Player.tsx | workflow.test.ts |
| submissions | Player.tsx, Studio.tsx | workflow.test.ts |
| grade | Studio.tsx | workflow.test.ts |
| roster | Teaching.tsx | workflow.test.ts |
| performance | Teaching.tsx | workflow.test.ts |
| users | Admin.tsx, Workspace.tsx | workflow.test.ts |
| approveInstructor | Admin.tsx | workflow.test.ts |
| accountStatus | Admin.tsx | workflow.test.ts |
| adminEnrollments | Admin.tsx | workflow.test.ts |
| enrollmentStatus | Admin.tsx | workflow.test.ts |
| settings | Admin.tsx, AdminRoutes.tsx, Workspace.tsx | workflow.test.ts |
| saveSetting | Admin.tsx | workflow.test.ts |
| audits | Admin.tsx | workflow.test.ts |
| report | Service-side or indirect caller | workflow.test.ts |
| reports | Admin.tsx, Workspace.tsx | workflow.test.ts |
| resolve | Admin.tsx | workflow.test.ts |
