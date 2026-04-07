import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import TeacherCard from '../components/coach/TeacherCard';
import api from '../utils/api';

const SUBJECTS = ['数学', '语文', '英语', '物理', '化学', '生物', '历史', '地理', '政治'];
const GRADES = ['小学', '初中', '高中', '大学'];

export default function TeacherListPage() {
  const [teachers, setTeachers] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState({
    subject: '', grade: '', min_price: '', max_price: '', sort: 'rating'
  });
  const [page, setPage] = useState(1);

  const fetchTeachers = async (params = {}) => {
    setLoading(true);
    try {
      const res = await api.get('/teachers', { params: { ...filters, ...params, page } });
      if (res.code === 0) {
        setTeachers(res.data.list);
        setTotal(res.data.total);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTeachers();
  }, [page, filters]);

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">找老师</h1>

      {/* 筛选栏 */}
      <div className="card mb-6">
        <div className="flex flex-wrap gap-4">
          {/* 科目 */}
          <div>
            <label className="text-sm text-gray-500 mb-1 block">科目</label>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setFilters(f => ({ ...f, subject: '' }))}
                className={`px-3 py-1 rounded-full text-sm border transition-colors ${
                  !filters.subject ? 'bg-primary-600 text-white border-primary-600' : 'border-gray-300 text-gray-600 hover:border-primary-400'
                }`}
              >全部</button>
              {SUBJECTS.map(s => (
                <button
                  key={s}
                  onClick={() => setFilters(f => ({ ...f, subject: s }))}
                  className={`px-3 py-1 rounded-full text-sm border transition-colors ${
                    filters.subject === s ? 'bg-primary-600 text-white border-primary-600' : 'border-gray-300 text-gray-600 hover:border-primary-400'
                  }`}
                >{s}</button>
              ))}
            </div>
          </div>

          {/* 年级 */}
          <div>
            <label className="text-sm text-gray-500 mb-1 block">年级</label>
            <div className="flex gap-2">
              {GRADES.map(g => (
                <button
                  key={g}
                  onClick={() => setFilters(f => ({ ...f, grade: filters.grade === g ? '' : g }))}
                  className={`px-3 py-1 rounded-full text-sm border transition-colors ${
                    filters.grade === g ? 'bg-green-600 text-white border-green-600' : 'border-gray-300 text-gray-600 hover:border-green-400'
                  }`}
                >{g}</button>
              ))}
            </div>
          </div>

          {/* 排序 */}
          <div className="ml-auto">
            <label className="text-sm text-gray-500 mb-1 block">排序</label>
            <select
              value={filters.sort}
              onChange={e => setFilters(f => ({ ...f, sort: e.target.value }))}
              className="input py-1 text-sm w-32"
            >
              <option value="rating">评分最高</option>
              <option value="lessons">最多授课</option>
              <option value="price_asc">价格最低</option>
              <option value="price_desc">价格最高</option>
            </select>
          </div>
        </div>
      </div>

      {/* 结果数量 */}
      <p className="text-sm text-gray-500 mb-4">共找到 <strong>{total}</strong> 位老师</p>

      {/* 列表 */}
      {loading ? (
        <div className="flex justify-center py-20">
          <div className="animate-spin w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full"></div>
        </div>
      ) : teachers.length === 0 ? (
        <div className="text-center py-20 text-gray-400">
          <div className="text-5xl mb-4">🔍</div>
          <p>暂无符合条件的老师</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {teachers.map(t => <TeacherCard key={t.id} teacher={t} />)}
        </div>
      )}

      {/* 分页 */}
      {total > 12 && (
        <div className="flex justify-center mt-8 gap-2">
          <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
            className="btn-secondary px-4 py-2 text-sm disabled:opacity-40">上一页</button>
          <span className="px-4 py-2 text-sm text-gray-600">第 {page} 页</span>
          <button onClick={() => setPage(p => p + 1)} disabled={page * 12 >= total}
            className="btn-secondary px-4 py-2 text-sm disabled:opacity-40">下一页</button>
        </div>
      )}
    </div>
  );
}
