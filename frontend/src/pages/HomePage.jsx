import { Link } from 'react-router-dom';

export default function HomePage() {
  return (
    <div>
      {/* Hero */}
      <section className="bg-gradient-to-br from-primary-600 to-primary-700 text-white py-20 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-4xl md:text-5xl font-bold mb-4">
            专业1对1辅导<br className="md:hidden" />随时随地约课
          </h1>
          <p className="text-xl text-blue-100 mb-8">
            严选优质老师 · 灵活时间预约 · 一对一精品课程
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/teachers" className="bg-white text-primary-600 font-semibold px-8 py-3 rounded-lg hover:bg-blue-50 transition-colors">
              立即找老师
            </Link>
            <Link to="/register" className="border-2 border-white text-white font-semibold px-8 py-3 rounded-lg hover:bg-white/10 transition-colors">
              成为老师
            </Link>
          </div>
        </div>
      </section>

      {/* 特色 */}
      <section className="py-16 px-4 bg-white">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-2xl font-bold text-center mb-12">为什么选择我们</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { icon: '🎯', title: '精准匹配', desc: '按科目、年级、价格筛选，找到最适合的老师' },
              { icon: '📅', title: '灵活约课', desc: '实时查看老师空闲时间，自主选择上课时段' },
              { icon: '🔒', title: '安全保障', desc: '老师资质严格审核，支持退款保障，放心学习' },
            ].map(f => (
              <div key={f.title} className="text-center">
                <div className="text-5xl mb-4">{f.icon}</div>
                <h3 className="text-lg font-semibold mb-2">{f.title}</h3>
                <p className="text-gray-500">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-12 px-4 bg-gray-50 text-center">
        <h2 className="text-2xl font-bold mb-4">立即开始学习</h2>
        <p className="text-gray-500 mb-6">已有 500+ 名优质老师等待你的预约</p>
        <Link to="/teachers" className="btn-primary inline-block px-10 py-3 text-base">
          浏览全部老师
        </Link>
      </section>
    </div>
  );
}
