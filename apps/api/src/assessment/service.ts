import { check } from '../core/errors.js';
export function normalize(value: string) {
  return value.normalize('NFKC').trim().toLowerCase().replace(/\s+/g, ' ');
}
export function score(expected: string[], submitted: string[]) {
  check(
    expected.length > 0 && submitted.length === expected.length,
    422,
    'ANSWER_COUNT',
    'Provide one answer per question',
  );
  const correct = expected.filter(
    (answer, index) => normalize(answer) === normalize(submitted[index]!),
  ).length;
  return Math.round((correct / expected.length) * 10000) / 100;
}
