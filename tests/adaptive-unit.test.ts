import { expect, it } from 'vitest';
import {
  updateMastery,
  evidenceWeight,
  nextInterval,
  rankCourse,
  streak,
  localDay,
} from '../apps/api/src/advanced/algorithm.js';
it('adapts course difficulty to opposing histories and bounds confidence', () => {
  for (const correct of [0, 20]) {
    const { mastery, confidence } = updateMastery(correct, 20);
    expect(mastery).toBeGreaterThan(0);
    expect(mastery).toBeLessThan(1);
    expect(confidence).toBeLessThan(1);
    const matching = correct ? 'advanced' : 'beginner',
      other = correct ? 'beginner' : 'advanced';
    expect(rankCourse(mastery, matching, true, true, true, 4)).toBeGreaterThan(
      rankCourse(mastery, other, true, true, true, 4),
    );
  }
  expect(evidenceWeight('advanced', 2)).toBeLessThan(evidenceWeight('advanced', 1));
  expect(nextInterval(10, false, false)).toBe(1);
  expect(nextInterval(100, true, false)).toBe(120);
});
it('counts consecutive local dates once across midnight and a leap day', () => {
  expect(localDay(new Date('2024-02-29T20:00:00Z'), 'Asia/Kolkata')).toBe('2024-03-01');
  expect(streak(['2024-02-29', '2024-02-29', '2024-02-28'], '2024-03-01')).toBe(2);
});
