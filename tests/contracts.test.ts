import { describe, it, expect } from 'vitest';
import { operations } from '../packages/shared/src/contracts.js';
import { openapi } from '../packages/shared/src/openapi.js';
import { register, courseInput, progressInput } from '../packages/shared/src/types.js';
import { score } from '../apps/api/src/assessment/service.js';
describe('public contracts', () => {
  it('publishes every typed operation and its permission policy', () => {
    const api = openapi();
    for (const [key, o] of Object.entries(operations)) {
      expect(api.paths['/api/v1' + o.path.replace(':id', '{id}')]?.[o.method]).toMatchObject({
        operationId: key,
        'x-access': o.auth,
        responses: { [o.status]: { description: 'Success' } },
      });
    }
  });
  it('rejects administrator registration, extra privileges and invalid inputs', () => {
    const valid = {
      name: 'Tester',
      email: 'student@example.test',
      password: 'valid-password-123',
      role: 'STUDENT',
    };
    expect(register.safeParse(valid).success).toBe(true);
    for (const value of [
      { ...valid, role: 'ADMIN' },
      { ...valid, approved: true },
      { ...valid, email: {} },
      { ...valid, password: 'small' },
    ])
      expect(register.safeParse(value).success).toBe(false);
    expect(courseInput.shape.amount.safeParse(0.5).success).toBe(false);
    expect(progressInput.shape.seconds.safeParse(-1).success).toBe(false);
  });
  it('scores answers on the server with deterministic normalization', () => {
    expect(score(['True', 'binary tree', 'A'], ['true', ' Binary  Tree ', 'B'])).toBe(66.67);
    expect(() => score(['a'], [])).toThrow('one answer');
  });
});
