import { Route, Routes } from 'react-router-dom';
import {
  AdminOverview,
  Users,
  Moderation,
  Categories,
  Commerce,
  AdminReports,
  Administration,
} from './Admin.js';
import { Info } from './Public.js';
export default function AdminRoutes() {
  return (
    <Routes>
      <Route index element={<AdminOverview />} />
      <Route path="users" element={<Users />} />
      <Route path="courses" element={<Moderation />} />
      <Route path="categories" element={<Categories />} />
      <Route path="payments" element={<Commerce />} />
      <Route path="reports" element={<AdminReports />} />
      {['audit', 'settings', 'enrollments'].map((tab) => (
        <Route path={tab} key={tab} element={<Administration key={tab} tab={tab} />} />
      ))}
      <Route path="*" element={<Info name="404" />} />
    </Routes>
  );
}
