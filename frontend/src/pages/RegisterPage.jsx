import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../utils/api';
import useAuthStore from '../hooks/useAuthStore';

export default function RegisterPage() {
  const [form, setForm] = useState({ phone: '', password: '', name: '', role: 'student' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { login } = useAuthStore();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/auth/register', form);
      if (res.code === 0) {
        login(res.data, res.data.token);
        navigate(res.data.role === 'teacher' ? '/teacher/profile' : '/teachers', { replace: true });
      }
    } catch (err) {
      setError(err.message || '注册失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-8">
      <div className="card w-full max-w-md">
        <h1 className="text-2xl font-bold text-center mb-6">创建账号</h1>
        {error && <div className="bg-red-50 text-red-600 text-sm px-4 py-2 rounded-lg mb-4">{error}</div>}

        {/* 角色选择 */}
        <div className="flex gap-3 mb-6">
          {[
            { value: 'student', label: '🎓 我是学员', desc: '寻找优质老师' },
            { value: 'teacher', label: '📚 我是老师', desc: '提供辅导服务' },
          ].map(r => (
            <button key={r.value} type="button" onClick={() => setForm(f => ({...f, role: r.value}))}
              className={`flex-1 py-3 rounded-xl border-2 text-center transition-all ${
                form.role === r.value ? 'border-primary-600 bg-primary-50' : 'border-gray-200'
              }`}>
              <div className="font-medium text-sm">{r.label}</div>
              <div className="text-xs text-gray-400 mt-0.5">{r.desc}</div>
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-sm font-medium text-gray-700 mb-1 block">真实姓名</label>
            <input value={form.name} onChange={e => setForm(f => ({...f, name: e.target.value}))}
              placeholder="请输入真实姓名" className="input" required />
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 mb-1 block">手机号</label>
            <input type="tel" value={form.phone} onChange={e => setForm(f => ({...f, phone: e.target.value}))}
              placeholder="请输入手机号" className="input" maxLength={11} required />
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 mb-1 block">登录密码</label>
            <input type="password" value={form.password} onChange={e => setForm(f => ({...f, password: e.target.value}))}
              placeholder="至少6位密码" className="input" minLength={6} required />
          </div>
          <button type="submit" disabled={loading} className="btn-primary w-full py-3">
            {loading ? '注册中...' : '立即注册'}
          </button>
        </form>
        {form.role === 'teacher' && (
          <p className="text-xs text-gray-400 text-center mt-3">
            教师账号注册后需完善资料并通过审核才能接单
          </p>
        )}
        <p className="text-center text-sm text-gray-500 mt-4">
          已有账号？<Link to="/login" className="text-primary-600 font-medium">直接登录</Link>
        </p>
      </div>
    </div>
  );
}
