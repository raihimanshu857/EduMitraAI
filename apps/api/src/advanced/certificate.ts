import { randomUUID } from 'node:crypto';
import PDFDocument from 'pdfkit';
import QRCode from 'qrcode';
import { Router } from 'express';
import {
  Certificate,
  User,
  Course,
  Quiz,
  QuizAttempt,
  Assignment,
  AssignmentSubmission,
  Enrollment,
  Lesson,
  LessonProgress,
} from '../db/models.js';
import { env } from '../core/runtime.js';
import { authorize } from '../identity/security.js';
import { notify } from './notifications.js';
import { id } from '../../../../packages/shared/src/types.js';
import { found } from '../core/errors.js';
export async function issueCertificate(enrollmentId: string) {
  const enrollment = await Enrollment.findOne({
    _id: enrollmentId,
    status: 'completed',
    percent: 100,
  });
  if (!enrollment) return;
  const { courseId, userId } = enrollment;
  const total = await Lesson.countDocuments({ courseId, status: 'active' });
  if (
    !total ||
    (await LessonProgress.countDocuments({ courseId, userId, completed: true })) < total
  )
    return;
  const quizzes = await Quiz.distinct('_id', { courseId, status: 'active' });
  const passed = await QuizAttempt.distinct('quizId', {
    courseId,
    userId,
    status: 'submitted',
    score: { $gte: 70 },
    quizId: { $in: quizzes },
  });
  if (quizzes.length !== passed.length) return;
  const assignments = await Assignment.find({ courseId, status: 'active' });
  for (const a of assignments)
    if (
      !(await AssignmentSubmission.exists({
        assignmentId: a._id,
        userId,
        status: 'graded',
        points: { $gte: a.maxPoints * 0.7 },
      }))
    )
      return;
  const user = await User.findOne({ _id: userId, status: 'active' });
  const course = await Course.findById(courseId);
  if (!user || !course) return;
  const row = await Certificate.findOneAndUpdate(
    { userId, courseId },
    { $setOnInsert: { serial: randomUUID(), studentName: user.name, courseTitle: course.title } },
    { upsert: true, new: true },
  ).select('+pdf');
  if (row.status === 'active' && !row.pdf) {
    const pdf = await certificatePdf({
      studentName: row.studentName ?? user.name,
      courseTitle: row.courseTitle ?? course.title,
      issued: row.createdAt,
      serial: row.serial,
      url: env.FRONTEND_URL + '/certificates/' + row.id,
    });
    await Certificate.updateOne({ _id: row._id, status: 'active' }, { $set: { pdf } });
  }
  if (row.status === 'active')
    await notify(
      String(userId),
      'certificate',
      'Your completion certificate is available.',
      'cert:' + row.id,
    );
  return row;
}
export async function certificatePdf(data: {
  studentName: string;
  courseTitle: string;
  serial: string;
  issued: Date;
  url: string;
}) {
  const qr = await QRCode.toBuffer(data.url, { width: 160, margin: 2 });
  const doc = new PDFDocument({
    size: 'A4',
    layout: 'landscape',
    margin: 0,
    info: { Title: 'EduMitra certificate of completion' },
  });
  const parts: Buffer[] = [];
  const ready = new Promise<Buffer>((resolve, reject) => {
    doc.on('data', (b) => parts.push(b));
    doc.once('end', () => resolve(Buffer.concat(parts)));
    doc.once('error', reject);
  });
  const width = doc.page.width,
    height = doc.page.height;
  doc
    .rect(0, 0, width, height)
    .fill('#faf9f3')
    .rect(20, 20, width - 40, height - 40)
    .lineWidth(1)
    .stroke('#a59b79');
  doc.fillColor('#174b3d').font('Helvetica-Bold').fontSize(18).text('EduMitra', 54, 48);
  doc
    .fillColor('#283b33')
    .font('Times-Roman')
    .fontSize(43)
    .text('Certificate of Completion', 54, 109, { width: width - 108 });
  const fit = (value: string, y: number, max: number, h: number) => {
    doc.font('Times-Roman');
    let size = max;
    while (size > 10 && doc.fontSize(size).heightOfString(value, { width: width - 114 }) > h)
      size--;
    doc.fontSize(size).text(value, 55, y, { width: width - 114, height: h });
  };
  doc.font('Helvetica').fontSize(12).text('Awarded to', 55, 192);
  fit(data.studentName, 216, 36, 72);
  doc.font('Helvetica').fontSize(12).text('for successfully completing', 55, 307);
  fit(data.courseTitle, 333, 25, 77);
  doc
    .moveTo(54, 430)
    .lineTo(width - 54, 430)
    .stroke('#b7b59d');
  doc
    .font('Helvetica')
    .fontSize(11)
    .text('Issued ' + data.issued.toISOString().slice(0, 10), 55, 457)
    .fontSize(9)
    .text('Certificate ' + data.serial, 55, 486)
    .text('Scan to verify this certificate.', 55, 510);
  doc.image(qr, width - 137, 445, { width: 82 });
  doc.end();
  return ready;
}
export const certificateFiles = Router();
certificateFiles.get('/certificates/:id/download', async (req, res) => {
  const actor = await authorize(req, 'student');
  const row = found(
    await Certificate.findOne({
      _id: id.parse(req.params.id),
      userId: actor.userId,
      status: 'active',
    }).select('+pdf'),
  );
  found(
    await Enrollment.exists({ courseId: row.courseId, userId: actor.userId, status: 'completed' }),
  );
  const bytes =
    row.pdf ??
    (await certificatePdf({
      studentName: row.studentName ?? found(await User.findById(actor.userId)).name,
      courseTitle: row.courseTitle ?? found(await Course.findById(row.courseId)).title,
      issued: row.createdAt,
      serial: row.serial,
      url: env.FRONTEND_URL + '/certificates/' + row.id,
    }));
  res.attachment('edumitra-' + row.serial + '.pdf').send(bytes);
});
