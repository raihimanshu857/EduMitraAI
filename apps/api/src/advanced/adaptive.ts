import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { route } from '../core/routes.js';
import { owned } from '../catalog/access.js';
import { acknowledged, check, found } from '../core/errors.js';
import {
  Course,
  Lesson,
  Enrollment,
  LessonProgress,
  LearningProfile,
  Skill,
  SkillMastery,
  Recommendation,
  RevisionSchedule,
  Question,
  Diagnostic,
  DiagnosticItem,
  Evidence,
} from '../db/models.js';
import { schedule } from './jobs.js';
import {
  difficulty,
  evidenceWeight,
  nextInterval,
  rankCourse,
  updateMastery,
  type Difficulty,
} from './algorithm.js';
import { tuning } from '../../../../packages/config/src/advanced.js';
export const adaptive = Router();
export async function profile(userId: string) {
  return (await LearningProfile.findOne({ userId })) ?? new LearningProfile({ userId });
}
export async function evidence(
  userId: string,
  skillId: string,
  key: string,
  level: Difficulty,
  correct: boolean,
  hint = false,
  repeat = 1,
) {
  const weight = evidenceWeight(level, repeat),
    credit = Number(correct) * weight * (hint ? 0.65 : 1);
  const entry = await Evidence.updateOne(
    { userId, key },
    { $setOnInsert: { skillId, weight, correct: credit } },
    { upsert: true },
  );
  if (!entry.upsertedCount) return;
  const row = await SkillMastery.findOneAndUpdate(
    { userId, skillId },
    { $inc: { weight, correct: credit, evidence: 1 } },
    { upsert: true, new: true },
  );
  Object.assign(row, updateMastery(row.correct, row.weight));
  await row.save();
  const revision =
    (await RevisionSchedule.findOne({ userId, skillId })) ??
    new RevisionSchedule({ userId, skillId, intervalDays: 1 });
  revision.intervalDays = nextInterval(revision.intervalDays, correct, hint);
  revision.dueAt = new Date(Date.now() + revision.intervalDays * 86400000);
  await revision.save();
  await schedule('recommend', userId, key + ':' + userId);
  await schedule('reward', userId, key + ':' + userId);
}
export async function masteryList(userId: string) {
  const rows = await SkillMastery.find({ userId }).sort({ mastery: 1 }).limit(200);
  const skills = await Skill.find({ _id: { $in: rows.map((r) => r.skillId) } });
  return rows.map((r) => ({
    skillId: String(r.skillId),
    name: skills.find((s) => s._id.equals(r.skillId))?.name ?? 'Archived skill',
    score: Math.round(r.mastery * 100),
    confidence: r.confidence,
    difficulty: difficulty(r.mastery),
    gap: r.mastery < tuning.MASTERY_TARGET,
  }));
}
export async function recalculate(userId: string) {
  const p = await profile(userId);
  const masters = await SkillMastery.find({ userId });
  const scores = new Map(masters.map((r) => [String(r.skillId), r.mastery]));
  const enrolled = await Enrollment.distinct('courseId', { userId, status: { $ne: 'revoked' } });
  const courses = await Course.find({ status: 'published', _id: { $nin: enrolled } })
    .sort({ rating: -1, _id: 1 })
    .limit(250);
  const skills = await Skill.find({
    _id: { $in: courses.flatMap((c) => (c.skillId ? [c.skillId] : [])) },
  });
  const preferred = await Lesson.distinct('courseId', {
    courseId: { $in: courses.map((c) => c._id) },
    kind: { $in: p.preferredFormats },
  });
  const formatSet = new Set(preferred.map(String));
  const ranked = courses
    .map((c) => {
      const skill = skills.find((s) => s._id.equals(c.skillId ?? null));
      const score = scores.get(String(c.skillId)) ?? 0.25;
      const ready =
        !skill ||
        skill.prerequisites.every((k) => (scores.get(String(k)) ?? 0) >= tuning.MASTERY_TARGET);
      const goal = [...p.goals, ...(p.interests ?? [])].some((g) =>
        [c.title, ...c.tags, skill?.name ?? ''].join(' ').toLowerCase().includes(g.toLowerCase()),
      );
      return {
        courseId: c._id,
        score: rankCourse(score, c.difficulty, goal, formatSet.has(c.id), ready, c.rating),
        reason: !ready
          ? 'Build prerequisite mastery first'
          : goal
            ? 'Matches a selected learning goal'
            : masters.length
              ? 'Matches your demonstrated ' + difficulty(score) + ' level'
              : 'Starting point based on goals, difficulty and catalog ratings',
      };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 24);
  await Recommendation.updateMany(
    { userId, courseId: { $nin: ranked.map((r) => r.courseId) } },
    { status: 'archived' },
  );
  for (const r of ranked)
    await Recommendation.updateOne(
      { userId, courseId: r.courseId },
      { $set: { ...r, status: 'active' } },
      { upsert: true },
    );
}
async function recommendations(userId: string) {
  await recalculate(userId);
  const rows = await Recommendation.find({
    userId,
    status: 'active',
    feedback: { $ne: 'dismiss' },
  }).sort({ score: -1, _id: 1 });
  return rows.sort((a, b) => Number(b.feedback === 'pin') - Number(a.feedback === 'pin'));
}
async function sequence(userId: string) {
  const enroll = await Enrollment.find({ userId, status: 'active' })
    .sort({ updatedAt: -1 })
    .limit(50);
  const lessons = await Lesson.find({
    courseId: { $in: enroll.map((e) => e.courseId) },
    status: 'active',
  }).sort({ position: 1, _id: 1 });
  const done = new Set(
    (await LessonProgress.distinct('lessonId', { userId, completed: true })).map(String),
  );
  const scores = await masteryList(userId);
  const p = await profile(userId);
  const priority = (l: (typeof lessons)[number]) =>
    100 -
    (scores.find((s) => s.skillId === String(l.skillId))?.score ?? 50) +
    Number(p.preferredFormats.includes(l.kind)) * 5;
  const prior = await LessonProgress.find({
    userId,
    completed: false,
    lessonId: { $in: lessons.map((l) => l._id) },
  }).select('seconds lessonId');
  const resumed = new Map(
    prior.map((row) => [String(row.lessonId), Math.min(4, row.seconds / 300)]),
  );
  const steps = lessons
    .filter((l) => !done.has(l.id) && (!l.prerequisiteId || done.has(String(l.prerequisiteId))))
    .sort((a, b) => priority(b) + (resumed.get(b.id) ?? 0) - priority(a) - (resumed.get(a.id) ?? 0))
    .map((l) => ({
      lessonId: l.id,
      courseId: String(l.courseId),
      title: l.title,
      reason: 'Available prerequisite chain, skill need and format preference',
    }));
  const rec = await recommendations(userId);
  const courses = await Course.find({
    _id: { $in: rec.map((r) => r.courseId) },
    status: 'published',
  });
  return [
    ...steps,
    ...rec.flatMap((r) => {
      const c = courses.find((c) => c._id.equals(r.courseId));
      return c ? [{ courseId: c.id, title: c.title, reason: r.reason }] : [];
    }),
  ].slice(0, 40);
}
route(adaptive, 'learnerProfile', async (c) => profile(c.actor.userId));
route(adaptive, 'preferences', async (c, b) => {
  const row = await LearningProfile.findOneAndUpdate(
    { userId: c.actor.userId },
    { $set: b },
    { upsert: true, new: true },
  );
  await schedule('recommend', c.actor.userId, randomUUID());
  return row;
});
route(adaptive, 'masteries', async (c) => masteryList(c.actor.userId));
route(adaptive, 'recommendations', async (c) => recommendations(c.actor.userId));
route(adaptive, 'path', async (c) => sequence(c.actor.userId));
route(adaptive, 'feedback', async (c, b) =>
  found(
    await Recommendation.findOneAndUpdate({ _id: c.id, userId: c.actor.userId }, b, { new: true }),
  ),
);
route(adaptive, 'revisions', async (c) =>
  RevisionSchedule.find({ userId: c.actor.userId }).sort({ dueAt: 1 }).limit(100),
);
route(adaptive, 'dailyPlan', async (c) => {
  const userId = c.actor.userId;
  const p = await profile(userId);
  const revisions = await RevisionSchedule.find({ userId, dueAt: { $lte: new Date() } })
    .sort({ dueAt: 1 })
    .limit(Math.max(1, Math.floor(p.dailyMinutes / 5)));
  return {
    minutes: p.dailyMinutes,
    revisions,
    steps: (await sequence(userId)).slice(
      0,
      Math.max(0, Math.ceil((p.dailyMinutes - revisions.length * 5) / 10)),
    ),
  };
});
route(adaptive, 'skill', async (_c, b) => {
  check(
    (await Skill.countDocuments({ _id: { $in: b.prerequisites } })) === b.prerequisites.length,
    422,
    'PREREQUISITES',
    'Unknown or repeated prerequisite',
  );
  return Skill.create(b);
});
route(adaptive, 'mapSkill', async (c, b) => {
  found(await Skill.findById(b.skillId));
  if (b.resource === 'course') {
    const course = await owned(c, c.id, true);
    course.set({ skillId: b.skillId, difficulty: b.difficulty });
    await course.save();
  } else if (b.resource === 'lesson') {
    const l = found(await Lesson.findById(c.id));
    await owned(c, l.courseId, true);
    l.set({ skillId: b.skillId });
    await l.save();
  } else {
    const q = found(await Question.findById(c.id));
    await owned(c, q.courseId, true);
    q.set({ skillId: b.skillId, difficulty: b.difficulty });
    await q.save();
  }
  return acknowledged;
});
route(adaptive, 'diagnosticItem', async (_c, b) => {
  found(await Skill.findById(b.skillId));
  check(
    b.choices.length >= 2 &&
      b.choices.includes(b.answer) &&
      new Set(b.choices).size === b.choices.length,
    422,
    'CHOICES',
    'Choose a distinct correct option',
  );
  return DiagnosticItem.create(b);
});
route(adaptive, 'diagnose', async (c) => {
  const userId = c.actor.userId;
  const masters = await masteryList(userId);
  const records = await DiagnosticItem.find({ status: 'active' }).sort({ _id: 1 }).limit(500);
  const distance = (r: (typeof records)[number]) =>
    Number(
      r.difficulty !==
        (masters.find((m) => m.skillId === String(r.skillId))?.difficulty ?? 'beginner'),
    );
  const bySkill = new Map<string, typeof records>();
  for (const item of records) {
    const key = String(item.skillId);
    const list = bySkill.get(key) ?? [];
    list.push(item);
    bySkill.set(key, list);
  }
  const items = [...bySkill.values()]
    .flatMap((group) => {
      const best = Math.min(...group.map(distance));
      return group.filter((item) => distance(item) === best).slice(0, 3);
    })
    .slice(0, 12);
  check(items.length, 409, 'NO_DIAGNOSTIC', 'An administrator must publish diagnostic questions');
  const attempt = await Diagnostic.create({
    userId,
    itemIds: items.map((i) => i._id),
    expiresAt: new Date(Date.now() + 1800000),
  });
  return { attemptId: attempt.id, items };
});
route(adaptive, 'diagnosticHint', async (c, b) => {
  const item = found(await DiagnosticItem.findById(b.itemId));
  check(item.hint, 404, 'NO_HINT', 'No hint available');
  found(
    await Diagnostic.findOneAndUpdate(
      {
        _id: c.id,
        userId: c.actor.userId,
        itemIds: b.itemId,
        status: 'started',
        expiresAt: { $gt: new Date() },
      },
      { $addToSet: { hinted: b.itemId } },
    ),
  );
  return { hint: item.hint };
});
route(adaptive, 'submitDiagnostic', async (c, b) => {
  const userId = c.actor.userId;
  const attempt = found(
    await Diagnostic.findOne({
      _id: b.attemptId,
      userId,
      status: 'started',
      expiresAt: { $gt: new Date() },
    }),
  );
  check(attempt.itemIds.length === b.answers.length, 422, 'ANSWERS', 'Answer every item');
  attempt.status = 'submitted';
  await attempt.save();
  const items = await DiagnosticItem.find({ _id: { $in: attempt.itemIds } }).select('+answer');
  for (const [i, id] of attempt.itemIds.entries()) {
    const q = found(items.find((q) => q._id.equals(id)));
    await evidence(
      userId,
      String(q.skillId),
      (attempt.revisionKey ? 'revision:' + attempt.revisionKey + ':' : 'diagnostic:') + q.id,
      q.difficulty,
      q.answer === b.answers[i],
      attempt.hinted.includes(q.id),
    );
  }
  return masteryList(userId);
});
route(adaptive, 'startRevision', async (c) => {
  const userId = c.actor.userId;
  const revision = found(
    await RevisionSchedule.findOne({ _id: c.id, userId, dueAt: { $lte: new Date() } }),
  );
  const m = await SkillMastery.findOne({ userId, skillId: revision.skillId });
  const level = difficulty(m?.mastery ?? 0.25);
  const pool = await DiagnosticItem.find({ skillId: revision.skillId, status: 'active' })
    .sort({ _id: 1 })
    .limit(100);
  const matches = pool.filter((item) => item.difficulty === level);
  const items = (matches.length ? matches : pool).slice(0, 3);
  check(items.length, 409, 'NO_DIAGNOSTIC', 'No review questions for this skill');
  const attempt = await Diagnostic.create({
    userId,
    itemIds: items.map((i) => i._id),
    revisionKey: revision.id + ':' + revision.dueAt.toISOString(),
    expiresAt: new Date(Date.now() + 1800000),
  });
  return { attemptId: attempt.id, items };
});
