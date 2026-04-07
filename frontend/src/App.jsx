import { Routes, Route, Navigate } from 'react-router-dom';
import useAuthStore from './hooks/useAuthStore';

// 布局
import MainLayout from './components/layout/MainLayout';

// 公开页面
import HomePage from './pages/HomePage';
import TeacherListPage from './pages/TeacherListPage';
import TeacherDetailPage from './pages/TeacherDetailPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';

// 学员页面
import MyBookingsPage from './pages/student/MyBookingsPage';
import BookingConfirmPage from './pages/student/BookingConfirmPage';
import PaymentPage from './pages/student/PaymentPage';
import PaymentSuccessPage from './pages/student/PaymentSuccessPage';

// 教师页面
import TeacherDashboard from './pages/teacher/TeacherDashboard';
import TeacherSchedulePage from './pages/teacher/TeacherSchedulePage';
import TeacherProfilePage from './pages/teacher/TeacherProfilePage';

// 管理员页面
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminTeachersPage from './pages/admin/AdminTeachersPage';

// 路由守卫
function PrivateRoute({ children, roles }) {
  const { user, token } = useAuthStore();
  if (!token || !user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<MainLayout />}>
        {/* 公开路由 */}
        <Route index element={<HomePage />} />
        <Route path="teachers" element={<TeacherListPage />} />
        <Route path="teachers/:id" element={<TeacherDetailPage />} />
        <Route path="login" element={<LoginPage />} />
        <Route path="register" element={<RegisterPage />} />

        {/* 学员路由 */}
        <Route path="booking/:availabilityId" element={
          <PrivateRoute roles={['student']}><BookingConfirmPage /></PrivateRoute>
        } />
        <Route path="payment/:bookingId" element={
          <PrivateRoute roles={['student']}><PaymentPage /></PrivateRoute>
        } />
        <Route path="booking/success" element={
          <PrivateRoute roles={['student']}><PaymentSuccessPage /></PrivateRoute>
        } />
        <Route path="my/bookings" element={
          <PrivateRoute roles={['student']}><MyBookingsPage /></PrivateRoute>
        } />

        {/* 教师路由 */}
        <Route path="teacher/dashboard" element={
          <PrivateRoute roles={['teacher']}><TeacherDashboard /></PrivateRoute>
        } />
        <Route path="teacher/schedule" element={
          <PrivateRoute roles={['teacher']}><TeacherSchedulePage /></PrivateRoute>
        } />
        <Route path="teacher/profile" element={
          <PrivateRoute roles={['teacher']}><TeacherProfilePage /></PrivateRoute>
        } />

        {/* 管理员路由 */}
        <Route path="admin" element={
          <PrivateRoute roles={['admin']}><AdminDashboard /></PrivateRoute>
        } />
        <Route path="admin/teachers" element={
          <PrivateRoute roles={['admin']}><AdminTeachersPage /></PrivateRoute>
        } />
      </Route>
    </Routes>
  );
}
