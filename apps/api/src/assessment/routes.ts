import { evidence } from '../advanced/adaptive.js';
import { notify } from '../advanced/notifications.js';
import { schedule } from '../advanced/jobs.js';
import { Enrollment } from '../db/learning.js';
import { Router } from 'express';
import { route } from '../core/routes.js';
import { ApiError, check, found } from '../core/errors.js';
import { paginate } from '../core/repository.js';
import { owned, entitled, readable } from '../catalog/access.js';
import {
  QuestionBank,
  Question,
  Quiz,
  QuizAttempt,
  Assignment,
  AssignmentSubmission,
} from '../db/assessment.js';
import { normalize, score } from './service.js';
export const assessments = Router();
route(assessments, 'createBank', async (c, b) => {
  await owned(c, c.id, true);
  return QuestionBank.create({ ...b, courseId: c.id, ownerId: c.actor.userId });
});
route(assessments, 'banks', async (c, _b, q) => {
  await owned(c, c.id);
  return paginate(QuestionBank, { courseId: c.id }, q);
});
route(assessments, 'addQuestion', async (c, b) => {
  const bank = found(await QuestionBank.findOne({ _id: c.id, ownerId: c.actor.userId }));
  await owned(c, bank.courseId, true);
  if (b.kind === 'choice')
    check(
      b.choices.length >= 2 &&
        new Set(b.choices.map(normalize)).size === b.choices.length &&
        b.choices.includes(b.answer),
      422,
      'CHOICES',
      'Provide distinct choices including the answer',
    );
  else
    check(
      b.choices.length === 0 &&
        (b.kind === 'short' || ['true', 'false'].includes(normalize(b.answer))),
      422,
      'ANSWER',
      'Invalid question options',
    );
  return Question.create({ ...b, bankId: c.id, courseId: bank.courseId });
});
route(assessments, 'questions', async (c, _b, q) => {
  found(await QuestionBank.findOne({ _id: c.id, ownerId: c.actor.userId }));
  return paginate(Question, { bankId: c.id }, q);
});
route(assessments, 'createQuiz', async (c, b) => {
  await owned(c, c.id, true);
  check(
    (await Question.countDocuments({
      _id: { $in: b.questionIds },
      courseId: c.id,
      status: 'active',
    })) === b.questionIds.length,
    422,
    'QUESTIONS',
    'Quiz must contain distinct questions from this course',
  );
  return Quiz.create({ ...b, courseId: c.id });
});
route(assessments, 'quizzes', async (c, _b, q) => {
  await readable(c, c.id);
  return paginate(Quiz, { courseId: c.id, status: 'active' }, q);
});
route(assessments, 'startQuiz', async (c) => {
  const quiz = found(await Quiz.findOne({ _id: c.id, status: 'active' }));
  await entitled(c, quiz.courseId);
  const now = Date.now();
  const deadline = new Date(
    Math.min(now + quiz.duration * 1000, quiz.dueAt?.getTime() ?? Infinity),
  );
  check(deadline.getTime() > now, 409, 'CLOSED', 'Assessment has closed');
  const filter = { userId: c.actor.userId, quizId: c.id };
  const latest = await QuizAttempt.findOne(filter).sort({ number: -1 });
  let attempt = latest;
  if (!latest || latest.status !== 'started' || latest.deadline.getTime() <= now) {
    const number = (latest?.number ?? 0) + 1;
    check(number <= quiz.limit, 409, 'ATTEMPT_LIMIT', 'Attempt limit reached');
    if (latest?.status === 'started') {
      latest.status = 'expired';
      await latest.save();
    }
    quiz.revision++;
    await quiz.save();
    attempt = await QuizAttempt.create({ ...filter, courseId: quiz.courseId, deadline, number });
  }
  const rows = await Question.find({ _id: { $in: quiz.questionIds }, courseId: quiz.courseId });
  return {
    attempt,
    questions: quiz.questionIds.map((id) => found(rows.find((q) => q._id.equals(id)))),
  };
});
route(assessments, 'submitQuiz', async (c, b) => {
  const attempt = found(await QuizAttempt.findOne({ _id: c.id, userId: c.actor.userId }));
  await entitled(c, attempt.courseId);
  check(attempt.status === 'started', 409, 'CLOSED', 'Attempt is closed');
  if (attempt.deadline <= new Date()) {
    attempt.status = 'expired';
    await attempt.save();
    return new ApiError(409, 'EXPIRED', 'Attempt deadline has passed');
  }
  const quiz = found(await Quiz.findById(attempt.quizId));
  const rows = await Question.find({
    _id: { $in: quiz.questionIds },
    courseId: quiz.courseId,
  }).select('+answer');
  attempt.score = score(
    quiz.questionIds.map((id) => found(rows.find((q) => q._id.equals(id))).answer!),
    b.answers,
  );
  attempt.answers = b.answers;
  attempt.status = 'submitted';
  for (const [index, qid] of quiz.questionIds.entries()) {
    const q = found(rows.find((q) => q._id.equals(qid)));
    if (q.skillId)
      await evidence(
        c.actor.userId,
        String(q.skillId),
        'quiz:' + attempt.id + ':' + q.id,
        q.difficulty,
        normalize(q.answer!) === normalize(b.answers[index]!),
        false,
        attempt.number,
      );
  }
  await notify(
    c.actor.userId,
    'assessment',
    'Assessment scored ' + attempt.score + '%.',
    'score:' + attempt.id,
  );
  const entry = await Enrollment.findOne({ userId: c.actor.userId, courseId: quiz.courseId });
  if (entry) await schedule('certificate', entry.id, 'quiz:' + attempt.id);
  return attempt.save();
});
route(assessments, 'attempts', async (c, _b, q) =>
  paginate(QuizAttempt, { userId: c.actor.userId }, q),
);
route(assessments, 'performance', async (c, _b, q) => {
  await owned(c, c.id);
  return paginate(QuizAttempt, { courseId: c.id }, q);
});
route(assessments, 'createAssignment', async (c, b) => {
  await owned(c, c.id, true);
  check(Date.parse(b.dueAt) > Date.now(), 422, 'DUE_DATE', 'Deadline must be in the future');
  return Assignment.create({ ...b, courseId: c.id });
});
route(assessments, 'assignments', async (c, _b, q) => {
  await readable(c, c.id);
  return paginate(Assignment, { courseId: c.id, status: 'active' }, q);
});
route(assessments, 'submitAssignment', async (c, b) => {
  const assignment = found(await Assignment.findOne({ _id: c.id, status: 'active' }));
  await entitled(c, assignment.courseId);
  check(assignment.dueAt > new Date(), 409, 'CLOSED', 'Submission deadline has passed');
  return AssignmentSubmission.create({
    ...b,
    userId: c.actor.userId,
    courseId: assignment.courseId,
    assignmentId: c.id,
  });
});
route(assessments, 'submissions', async (c, _b, q) => {
  const assignment = found(await Assignment.findById(c.id));
  await readable(c, assignment.courseId);
  return paginate(
    AssignmentSubmission,
    { assignmentId: c.id, ...(c.actor.role === 'STUDENT' ? { userId: c.actor.userId } : {}) },
    q,
  );
});
route(assessments, 'grade', async (c, b) => {
  const row = found(await AssignmentSubmission.findById(c.id));
  await owned(c, row.courseId);
  const assignment = found(await Assignment.findById(row.assignmentId));
  check(b.points <= assignment.maxPoints, 422, 'POINTS', 'Grade exceeds maximum points');
  row.set({ ...b, graderId: c.actor.userId, status: 'graded' });
  const entry = await Enrollment.findOne({ userId: row.userId, courseId: row.courseId });
  if (entry) await schedule('certificate', entry.id, 'grade:' + row.id + ':' + b.points);
  return row.save();
});
route(assessments,'attemptResult',async(c)=>{
 const attempt=found(await QuizAttempt.findOne({_id:c.id,userId:c.actor.userId}).select('+answers'));
 await entitled(c,attempt.courseId);check(attempt.status==='submitted',409,'NOT_SUBMITTED','Submit your attempt to view feedback');
 const quiz=found(await Quiz.findById(attempt.quizId)), questions=await Question.find({_id:{$in:quiz.questionIds},courseId:quiz.courseId}).select('+answer');
 return {attempt,items:quiz.questionIds.map((id,i)=>{const q=found(questions.find(q=>q._id.equals(id))), submitted=attempt.answers[i]??'';return {questionId:id,prompt:q.prompt,submitted,correct:normalize(q.answer!)===normalize(submitted)}})};
});
