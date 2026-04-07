import { Outlet, Link, useNavigate } from 'react-router-dom';
import useAuthStore from '../../hooks/useAuthStore';

export default function MainLayout() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const navLink = () => {
    if (!user) return null;
    if (user.role === 'teacher') return { to: '/teacher/dashboard', label: '教师工作台' };
    if (user.role === 'admin')   return { to: '/admin', label: '管理后台' };
    return { to: '/my/bookings', label: '我的预约' };
  };

  const nav = navLink();

  return (
    <div className="min-h-screen flex flex-col">
      {/* ── 顶部导航栏 ── */}
      <header className="bg-white shadow-sm sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link to="/" className="text-xl font-bold text-primary-600">
            📚 优学1对1
          </Link>

          {/* PC 导航 */}
          <nav className="hidden md:flex items-center gap-6">
            <Link to="/teachers" className="text-gray-600 hover:text-primary-600 transition-colors">
              找老师
            </Link>
            {nav && (
              <Link to={nav.to} className="text-gray-600 hover:text-primary-600 transition-colors">
                {nav.label}
              </Link>
            )}
            {user ? (
              <div className="flex items-center gap-3">
                <span className="text-sm text-gray-500">你好，{user.name}</span>
                <button onClick={handleLogout} className="btn-secondary text-sm py-1.5">
                  退出
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <Link to="/login" className="btn-secondary text-sm py-1.5">登录</Link>
                <Link to="/register" className="btn-primary text-sm py-1.5">免费注册</Link>
              </div>
            )}
          </nav>

          {/* 移动端右侧 */}
          <div className="md:hidden flex items-center gap-2">
            {!user ? (
              <Link to="/login" className="btn-primary text-sm py-1.5 px-4">登录</Link>
            ) : (
              <span className="text-sm text-gray-500">{user.name}</span>
            )}
          </div>
        </div>
      </header>

      {/* ── 主内容 ── */}
      <main className="flex-1 main-content">
        <Outlet />
      </main>

      {/* ── 移动端底部导航 ── */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 z-50">
        <div className="flex">
          <Link to="/" className="flex-1 flex flex-col items-center py-2 text-xs text-gray-500 hover:text-primary-600">
            <span className="text-lg">🏠</span>首页
          </Link>
          <Link to="/teachers" className="flex-1 flex flex-col items-center py-2 text-xs text-gray-500 hover:text-primary-600">
            <span className="text-lg">👨‍🏫</span>找老师
          </Link>
          {user ? (
            <Link to={nav?.to || '/my/bookings'} className="flex-1 flex flex-col items-center py-2 text-xs text-gray-500 hover:text-primary-600">
              <span className="text-lg">📋</span>我的
            </Link>
          ) : (
            <Link to="/login" className="flex-1 flex flex-col items-center py-2 text-xs text-gray-500 hover:text-primary-600">
              <span className="text-lg">👤</span>登录
            </Link>
          )}
        </div>
      </nav>

      {/* ── 页脚 ── */}
      <footer className="hidden md:block bg-gray-800 text-gray-400 text-center py-6 text-sm">
        © 2026 优学1对1 · 专注学科辅导，一对一精品课程
      </footer>
    </div>
  );
}
