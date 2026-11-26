import type { SortOrder } from 'mongoose';
type Filter = Record<string, unknown>;
interface PageQuery<T> {
  sort(order: Record<string, SortOrder>): {
    skip(count: number): { limit(count: number): PromiseLike<T[]> };
  };
}
interface ReadModel<T> {
  find(filter: Filter): PageQuery<T>;
  countDocuments(filter: Filter): PromiseLike<number>;
}
export async function paginate<T>(
  model: ReadModel<T>,
  filter: Filter,
  q: { page: number; limit: number },
  sort: Record<string, SortOrder> = { createdAt: -1 },
) {
  const items = await model
    .find(filter)
    .sort({ ...sort, _id: 1 })
    .skip((q.page - 1) * q.limit)
    .limit(q.limit);
  const total = await model.countDocuments(filter);
  return { items, total, page: q.page, limit: q.limit };
}
