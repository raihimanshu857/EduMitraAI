export const algorithmVersion = 'evidence-v1';
export const bands = ['beginner', 'intermediate', 'advanced'] as const;
export type Difficulty = (typeof bands)[number];
export function difficulty(score: number): Difficulty {
  return score < 0.45 ? 'beginner' : score < 0.75 ? 'intermediate' : 'advanced';
}
export function updateMastery(correct: number, weight: number) {
  return { mastery: (correct + 1) / (weight + 2), confidence: weight / (weight + 4) };
}
export function evidenceWeight(level: Difficulty, repeat: number) {
  return (1 + bands.indexOf(level) * 0.5) / Math.sqrt(Math.max(1, repeat));
}
export function nextInterval(previous: number, correct: boolean, hint: boolean) {
  return !correct ? 1 : Math.min(120, Math.max(1, Math.round(previous * (hint ? 1.3 : 2.4))));
}
export function rankCourse(
  mastery: number,
  level: Difficulty,
  goal: boolean,
  format: boolean,
  ready: boolean,
  rating: number,
) {
  const fit = 1 - Math.abs(bands.indexOf(level) - bands.indexOf(difficulty(mastery))) / 2;
  return Math.min(
    1,
    (ready ? 0.42 : 0) +
      fit * 0.3 +
      Number(goal) * 0.16 +
      Number(format) * 0.08 +
      (rating / 5) * 0.04,
  );
}
export function localDay(date: Date, zone: string) {
  const p = new Intl.DateTimeFormat('en-CA', {
    timeZone: zone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  return ['year', 'month', 'day'].map((k) => p.find((x) => x.type === k)?.value).join('-');
}
export function streak(days: string[], today: string) {
  const set = new Set(days);
  let d = Date.parse(today + 'T00:00:00Z'),
    n = 0;
  if (!set.has(today)) d -= 86400000;
  while (set.has(new Date(d).toISOString().slice(0, 10))) {
    n++;
    d -= 86400000;
  }
  return n;
}
