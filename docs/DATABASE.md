# Database relationships

MongoDB Atlas is the production target. Every Mongoose model below uses strict writes, timestamps and a lifecycle status. References are ObjectIds. Scope queries by the authenticated user, course owner or administrator policy before returning records. Phase 2 domain routes authorize every public mutation. Provider writes use separate, signature-verified handlers.

| Model and collection | Relationships | Lifecycle | Indexes in addition to _id |
|---|---|---|---|
| **AIConversation** · `aiconversations` | userId → User<br>courseId → Course | active, archived | userId 1, createdAt 1 |
| **AIMessage** · `aimessages` | conversationId → AIConversation<br>userId → User | active, archived | conversationId 1, createdAt 1 |
| **AIQuota** · `aiquotas` | userId → User | active, archived | userId 1, day 1 (unique)<br>expiresAt 1 (TTL at expiresAt) |
| **AIUsageLog** · `aiusagelogs` | userId → User | active, archived | userId 1, createdAt 1 |
| **Achievement** · `achievements` | Root entity | active, archived | code 1 (unique) |
| **AssessmentDraft** · `assessmentdrafts` | ownerId → User<br>courseId → Course<br>bankId → QuestionBank<br>lessonId → Lesson<br>questionId → Question | pending, approved, rejected | ownerId 1, bankId 1, status 1 |
| **Assignment** · `assignments` | courseId → Course | active, archived | courseId 1, dueAt 1 |
| **AssignmentSubmission** · `assignmentsubmissions` | userId → User<br>courseId → Course<br>assignmentId → Assignment<br>graderId → User | submitted, graded | assignmentId 1, userId 1 (unique) |
| **AuditLog** · `auditlogs` | actorId → User | active, archived | actorId 1, createdAt 1<br>target 1, createdAt 1 |
| **Bookmark** · `bookmarks` | userId → User<br>lessonId → Lesson<br>courseId → Course | active, archived | userId 1, lessonId 1 (unique) |
| **Category** · `categories` | Root entity | active, archived | slug 1 (unique) |
| **Certificate** · `certificates` | userId → User<br>courseId → Course | active, archived | serial 1 (unique)<br>userId 1, courseId 1 (unique) |
| **ContactMessage** · `contactmessages` | Root entity | open, archived | createdAt -1 |
| **Coupon** · `coupons` | Root entity | active, disabled | code 1 (unique) |
| **Course** · `courses` | ownerId → User<br>skillId → Skill<br>categoryId → Category | draft, pending, approved, published, rejected, archived, deleted | title text, description text, tags text<br>status 1, categoryId 1, amount 1<br>ownerId 1, status 1<br>status 1, featured 1, enrollmentCount 1 |
| **CourseModule** · `coursemodules` | courseId → Course | active, archived | courseId 1, position 1 (unique) |
| **Diagnostic** · `diagnostics` | userId → User<br>itemIds → DiagnosticItem | started, submitted | userId 1, status 1<br>expiresAt 1 |
| **DiagnosticItem** · `diagnosticitems` | skillId → Skill | active, archived | skillId 1, difficulty 1, status 1 |
| **Discussion** · `discussions` | userId → User<br>courseId → Course | active, archived | courseId 1, createdAt 1 |
| **DiscussionFlag** · `discussionflags` | userId → User<br>discussionId → Discussion | open, resolved | userId 1, discussionId 1 (unique) |
| **DiscussionReply** · `discussionreplies` | userId → User<br>discussionId → Discussion | active, archived | discussionId 1, createdAt 1 |
| **Enrollment** · `enrollments` | userId → User<br>courseId → Course<br>paymentId → Payment<br>lastLessonId → Lesson | active, completed, revoked | userId 1, courseId 1 (unique)<br>courseId 1, status 1 |
| **Evidence** · `evidences` | userId → User<br>skillId → Skill | active, archived | userId 1, key 1 (unique) |
| **KnowledgeChunk** · `knowledgechunks` | documentId → KnowledgeDocument<br>courseId → Course<br>lessonId → Lesson | active, archived | documentId 1, position 1 (unique) |
| **KnowledgeDocument** · `knowledgedocuments` | courseId → Course<br>ownerId → User<br>lessonId → Lesson | active, archived | lessonId 1 (unique)<br>courseId 1, status 1 |
| **LearningEvent** · `learningevents` | userId → User<br>courseId → Course<br>lessonId → Lesson | active, archived | userId 1, key 1 (unique)<br>userId 1, createdAt 1 |
| **LearningPath** · `learningpaths` | userId → User<br>courseIds → Course | active, archived | userId 1, status 1 |
| **LearningProfile** · `learningprofiles` | userId → User | active, archived | userId 1 (unique) |
| **Lesson** · `lessons` | courseId → Course<br>moduleId → CourseModule<br>skillId → Skill<br>mediaId → MediaAsset<br>prerequisiteId → Lesson | active, archived | moduleId 1, position 1 (unique)<br>courseId 1, status 1 |
| **LessonProgress** · `lessonprogresses` | userId → User<br>courseId → Course<br>lessonId → Lesson | active, archived | userId 1, lessonId 1 (unique)<br>userId 1, courseId 1, completed 1 |
| **MailDelivery** · `maildeliveries` | userId → User | queued, sending, sent, failed | status 1, nextAt 1<br>expiresAt 1 (TTL at expiresAt) |
| **MediaAsset** · `mediaassets` | courseId → Course<br>ownerId → User | pending, verified | publicId 1 (unique)<br>courseId 1, status 1 |
| **ModerationReport** · `moderationreports` | userId → User<br>courseId → Course | open, resolved, dismissed | status 1, createdAt 1 |
| **Notification** · `notifications` | userId → User | active, archived | userId 1, key 1 (unique)<br>userId 1, read 1, createdAt 1 |
| **Order** · `orders` | userId → User<br>courseId → Course | created, paid, cancelled | providerId 1 (unique)<br>userId 1, key 1 (unique) |
| **PasswordResetToken** · `passwordresettokens` | userId → User | active, used | tokenHash 1 (unique)<br>userId 1, status 1<br>expiresAt 1 (TTL at expiresAt) |
| **Payment** · `payments` | orderId → Order | pending, verified, failed, refunded | orderId 1, status 1<br>status 1, createdAt 1<br>providerId 1 (unique) |
| **PlatformSetting** · `platformsettings` | Root entity | active, archived | key 1 (unique) |
| **Question** · `questions` | courseId → Course<br>bankId → QuestionBank<br>skillId → Skill | active, archived | bankId 1, status 1 |
| **QuestionBank** · `questionbanks` | courseId → Course<br>ownerId → User | active, archived | courseId 1, ownerId 1 |
| **Quiz** · `quizzes` | courseId → Course<br>questionIds → Question | active, archived | courseId 1, status 1 |
| **QuizAttempt** · `quizattempts` | userId → User<br>courseId → Course<br>quizId → Quiz | started, submitted, expired | userId 1, quizId 1, number 1 (unique)<br>userId 1, courseId 1 |
| **Recommendation** · `recommendations` | userId → User<br>courseId → Course | active, archived | userId 1, courseId 1 (unique) |
| **RefreshSession** · `refreshsessions` | userId → User | active, rotated, revoked | tokenHash 1 (unique)<br>userId 1, family 1, status 1<br>expiresAt 1 (TTL at expiresAt) |
| **Refund** · `refunds` | paymentId → Payment | requested, processed, failed | key 1 (unique) |
| **Review** · `reviews` | courseId → Course<br>userId → User | active, archived | courseId 1, userId 1 (unique) |
| **RevisionSchedule** · `revisionschedules` | userId → User<br>skillId → Skill | active, archived | userId 1, skillId 1 (unique) |
| **Skill** · `skills` | prerequisites → Skill | active, archived | slug 1 (unique) |
| **SkillMastery** · `skillmasteries` | userId → User<br>skillId → Skill | active, archived | userId 1, skillId 1 (unique) |
| **StudentNote** · `studentnotes` | userId → User<br>lessonId → Lesson<br>courseId → Course | active, archived | userId 1, lessonId 1 |
| **Subscription** · `subscriptions` | userId → User | pending, active, ended | providerId 1 (unique) |
| **User** · `users` | Root entity | active, suspended, deactivated | name text, email text<br>email 1 (unique)<br>googleSub 1 (unique)<br>role 1, status 1 |
| **UserAchievement** · `userachievements` | userId → User<br>achievementId → Achievement | active, archived | userId 1, achievementId 1 (unique) |
| **UserProfile** · `userprofiles` | userId → User | active, archived | userId 1 (unique) |
| **VerificationToken** · `verificationtokens` | userId → User | active, used | tokenHash 1 (unique)<br>userId 1, status 1<br>expiresAt 1 (TTL at expiresAt) |
| **WebhookReceipt** · `webhookreceipts` | Root entity | active, archived | key 1 (unique)<br>expiresAt 1 (TTL at expiresAt) |
| **Work** · `works` | Root entity | queued, running, done, failed | key 1 (unique)<br>status 1, dueAt 1<br>expireAt 1 (TTL at expiresAt) |
| **XPTransaction** · `xptransactions` | userId → User | active, archived | userId 1, key 1 (unique) |

## Atomic boundaries

A registration commits its user, profile, verification digest and encrypted mail job together. Rotation consumes the old token and creates its successor in the same transaction. The family identifier permits replay revocation. Password changes revoke all active sessions.

Enrollment uniqueness is enforced by user and course. Progress updates lock the enrollment, insert a deduplicated event, update the lesson and award XP in one transaction. Enrollment percentage and last lesson are committed with the event. Quiz start serializes attempt numbering. A shared guard document serializes changes to active administrator membership.

Currency amounts use safe integers in minor units. Payment provider IDs, order idempotency keys and refund keys are unique. The commerce service verifies provider state and fulfills captured payments in a transaction.

## Migrations

The operational `schema_migrations` collection records the baseline after every collection and index has been created. `pnpm migrate` and `pnpm indexes` are additive and rerunnable. Future migrations should add a new version, backfill existing records, then advance the service startup requirement. Atlas Vector Search needs an index with the dimensions of the selected embedding model before retrieval is enabled.
