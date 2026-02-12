import { motion } from 'framer-motion';
import { Users, UserPlus, Calculator, TrendingUp } from 'lucide-react';
import { Link } from 'react-router-dom';

const stats = [
    { id: 1, name: 'Tổng nhân viên', value: '0', icon: Users, color: 'bg-blue-500', href: '/employees' },
    { id: 2, name: 'Người phụ thuộc', value: '0', icon: UserPlus, color: 'bg-green-500', href: '/dependents' },
    { id: 3, name: 'Đã tính thuế tháng này', value: '0', icon: Calculator, color: 'bg-purple-500', href: '/calculate' },
];

export default function Dashboard() {
    return (
        <div className="space-y-8">
            <div>
                <h1 className="text-2xl font-bold text-slate-900">Chào mừng bạn quay trở lại!</h1>
                <p className="text-slate-500">Hệ thống quản lý và tính thuế thu nhập cá nhân.</p>
            </div>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {stats.map((stat, idx) => (
                    <motion.div
                        key={stat.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: idx * 0.1 }}
                        className="card group hover:ring-2 hover:ring-indigo-500 transition-all cursor-pointer"
                    >
                        <Link to={stat.href} className="flex items-center gap-4">
                            <div className={`p-3 rounded-xl ${stat.color} text-white shadow-lg`}>
                                <stat.icon className="w-6 h-6" />
                            </div>
                            <div>
                                <p className="text-sm font-medium text-slate-500">{stat.name}</p>
                                <p className="text-2xl font-bold text-slate-900">{stat.value}</p>
                            </div>
                        </Link>
                    </motion.div>
                ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="card space-y-4">
                    <div className="flex items-center justify-between">
                        <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                            <TrendingUp className="w-5 h-5 text-indigo-600" />
                            Hoạt động gần đây
                        </h2>
                        <Link to="/history" className="text-sm text-indigo-600 font-medium">Xem tất cả</Link>
                    </div>
                    <div className="py-8 text-center text-slate-400 italic">
                        Chưa có dữ liệu hoạt động gần đây.
                    </div>
                </div>

                <div className="card bg-indigo-600 text-white relative overflow-hidden">
                    <div className="relative z-10 space-y-4">
                        <h2 className="text-xl font-bold">Bắt đầu tính thuế</h2>
                        <p className="text-indigo-100">Tính thuế TNCN cho nhân viên nhanh chóng bằng cách import file Excel thu nhập hàng tháng.</p>
                        <Link to="/calculate" className="inline-flex items-center gap-2 bg-white text-indigo-600 px-4 py-2 rounded-lg font-bold hover:bg-indigo-50 transition-colors">
                            Bắt đầu ngay
                            <Calculator className="w-4 h-4" />
                        </Link>
                    </div>
                    <Calculator className="absolute -right-8 -bottom-8 w-48 h-48 text-indigo-500 opacity-30 rotate-12" />
                </div>
            </div>
        </div>
    );
}
