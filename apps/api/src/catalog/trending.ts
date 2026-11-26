import { Types, type FilterQuery } from 'mongoose';
import { Course, type CourseRecord } from '../db/catalog.js';
import { Enrollment } from '../db/learning.js';
export async function trendingCourses(
  filter: FilterQuery<CourseRecord>,
  q: { page: number; limit: number },
) {
  const match = { ...filter };
  if (typeof match.categoryId === 'string') match.categoryId = new Types.ObjectId(match.categoryId);
  const start = new Date(Date.now() - 7 * 86400000);
  const [result] = await Course.aggregate([
    { $match: match },
    {
      $facet: {
        items: [
          {
            $lookup: {
              from: Enrollment.collection.name,
              localField: '_id',
              foreignField: 'courseId',
              pipeline: [
                {
                  $match: { createdAt: { $gte: start }, status: { $in: ['active', 'completed'] } },
                },
                { $count: 'count' },
              ],
              as: 'recent',
            },
          },
          { $set: { recentEnrollments: { $ifNull: [{ $first: '$recent.count' }, 0] } } },
          { $sort: { recentEnrollments: -1, rating: -1, _id: -1 } },
          { $skip: (q.page - 1) * q.limit },
          { $limit: q.limit },
          { $unset: ['recent', 'recentEnrollments'] },
        ],
        total: [{ $count: 'count' }],
      },
    },
  ]);
  return { items: result.items, total: result.total[0]?.count ?? 0, page: q.page, limit: q.limit };
}
