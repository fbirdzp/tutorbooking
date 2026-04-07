import { Link } from 'react-router-dom';

// 教师卡片组件（列表页使用）
export default function TeacherCard({ teacher }) {
  const {
    id, name, avatar, subjects, grade_levels,
    bio, experience, hourly_price, rating, total_lessons,
  } = teacher;

  const subjectList = subjects ? subjects.split(',') : [];
  const gradeList = grade_levels ? grade_levels.split(',') : [];

  return (
    <div className="card hover:shadow-md transition-shadow duration-200">
      {/* 头部：头像 + 基本信息 */}
      <div className="flex items-start gap-4">
        <img
          src={avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${name}`}
          alt={name}
          className="w-16 h-16 rounded-full object-cover flex-shrink-0"
        />
        <div className="flex-1 min-w-0">
          <h3 className="text-lg font-semibold text-gray-900">{name}</h3>
          <div className="flex items-center gap-2 mt-1">
            <span className="text-yellow-500">{'★'.repeat(Math.round(rating || 5))}</span>
            <span className="text-sm text-gray-500">{(rating || 5).toFixed(1)}分</span>
            <span className="text-sm text-gray-400">· 已授课 {total_lessons} 次</span>
          </div>
          {experience > 0 && (
            <p className="text-sm text-gray-500 mt-0.5">从教 {experience} 年</p>
          )}
        </div>
        {/* 价格 */}
        <div className="text-right flex-shrink-0">
          <div className="text-xl font-bold text-primary-600">¥{hourly_price}</div>
          <div className="text-xs text-gray-400">元/小时</div>
        </div>
      </div>

      {/* 科目标签 */}
      <div className="mt-3 flex flex-wrap gap-1.5">
        {subjectList.map(s => (
          <span key={s} className="badge bg-blue-50 text-blue-700">{s}</span>
        ))}
        {gradeList.map(g => (
          <span key={g} className="badge bg-green-50 text-green-700">{g}</span>
        ))}
      </div>

      {/* 简介 */}
      {bio && (
        <p className="mt-3 text-sm text-gray-600 line-clamp-2">{bio}</p>
      )}

      {/* 操作按钮 */}
      <div className="mt-4 flex gap-2">
        <Link
          to={`/teachers/${id}`}
          className="flex-1 btn-primary text-center text-sm"
        >
          查看详情 · 立即预约
        </Link>
      </div>
    </div>
  );
}
