import { randomUUID } from 'node:crypto';
import type { TestTutor } from '../providers.js';

export async function browserData(ai: TestTutor) {
  const db = await import('../../apps/api/src/db/models.js');
  const { hashPassword } = await import('../../apps/api/src/identity/security.js');
  const { ensureProfile } = await import('../../apps/api/src/identity/service.js');
  const password = randomUUID();
  const passwordHash = await hashPassword(password);
  async function account(role: 'STUDENT' | 'INSTRUCTOR' | 'ADMIN', name: string) {
    const email = role.toLowerCase() + '@browser.example.test';
    const user = await db.User.create({
      name,
      email,
      passwordHash,
      role,
      verified: true,
      approved: true,
    });
    await ensureProfile(user.id);
    return { id: String(user._id), email, password };
  }
  const student = await account('STUDENT', 'Meera Rao');
  const instructor = await account('INSTRUCTOR', 'Anika Sen');
  const admin = await account('ADMIN', 'Sam Roy');
  const cat = await db.Category.create({ name: 'Design', slug: 'design' });
  const skill = await db.Skill.create({ name: 'Visual hierarchy', slug: 'visual-hierarchy' });
  await db.DiagnosticItem.create({
    skillId: skill._id,
    prompt: 'Which tool creates emphasis?',
    choices: ['Scale', 'Randomness'],
    answer: 'Scale',
    hint: 'Compare heading sizes.',
  });
  const common = {
    ownerId: instructor.id,
    categoryId: cat._id,
    skillId: skill._id,
    currency: 'INR',
    status: 'published',
    tags: ['design', 'typography'],
    objectives: ['Create a clear typographic hierarchy'],
    description: 'Use scale, spacing and contrast to guide a reader through a page.',
  };
  const course = await db.Course.create({
    ...common,
    title: 'Foundations of visual design',
    amount: 0,
    featured: true,
  });
  const paid = await db.Course.create({
    ...common,
    title: 'Design systems in practice',
    amount: 25900,
  });
  const module = await db.CourseModule.create({
    courseId: course._id,
    title: 'Reading a page',
    position: 1,
  });
  const lesson = await db.Lesson.create({
    courseId: course._id,
    moduleId: module._id,
    skillId: skill._id,
    title: 'Working with type',
    position: 1,
    duration: 180,
    content: '<p>Scale and spacing establish a visual hierarchy.</p>',
  });
  const bank = await db.QuestionBank.create({
    ownerId: instructor.id,
    courseId: course._id,
    title: 'Type and space',
  });
  const question = await db.Question.create({
    courseId: course._id,
    bankId: bank._id,
    skillId: skill._id,
    kind: 'choice',
    prompt: 'Which technique helps a heading stand out?',
    choices: ['Increase the type size', 'Remove all spacing'],
    answer: 'Increase the type size',
  });
  await db.Quiz.create({
    courseId: course._id,
    title: 'Check your visual hierarchy',
    questionIds: [question._id],
    duration: 300,
    limit: 2,
  });
  const { ingest } = await import('../../apps/api/src/advanced/rag.js');
  await ingest(course.id, ai);
  return {
    student,
    instructor,
    admin,
    course: String(course._id),
    paid: String(paid._id),
    lesson: String(lesson._id),
  };
}
