import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import {
    Users,
    UserPlus,
    Calculator,
    History,
    LayoutDashboard,
    LogOut,
    Menu,
    X
} from 'lucide-react';
import { useState } from 'react';
import { supabase } from '../lib/supabase';
import { clsx } from 'clsx';

const navigation = [
    { name: 'Tổng quan', href: '/', icon: LayoutDashboard },
    { name: 'Quản lý nhân viên', href: '/employees', icon: Users },
    { name: 'Người phụ thuộc', href: '/dependents', icon: UserPlus },
    { name: 'Tính thuế TNCN', href: '/calculate', icon: Calculator },
    { name: 'Lịch sử nộp thuế', href: '/history', icon: History },
];

export default function Layout() {
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const location = useLocation();
    const navigate = useNavigate();

    const handleLogout = async () => {
        await supabase.auth.signOut();
        navigate('/');
    };

    return (
        <div className="flex h-screen bg-slate-50 overflow-hidden">
            {/* Sidebar for desktop */}
            <div className="hidden md:flex md:w-64 md:flex-col">
                <div className="flex flex-col flex-grow pt-5 overflow-y-auto bg-white border-r">
                    <div className="flex items-center flex-shrink-0 px-4 mb-8">
                        <Calculator className="w-8 h-8 text-indigo-600" />
                        <span className="ml-2 text-xl font-bold text-slate-900">VN PIT Calc</span>
                    </div>
                    <div className="flex-grow px-2 space-y-1">
                        {navigation.map((item) => {
                            const isActive = location.pathname === item.href;
                            return (
                                <Link
                                    key={item.name}
                                    to={item.href}
                                    className={clsx(
                                        'group flex items-center px-4 py-3 text-sm font-medium rounded-xl transition-all duration-200',
                                        isActive
                                            ? 'bg-indigo-50 text-indigo-700'
                                            : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                                    )}
                                >
                                    <item.icon className={clsx(
                                        'mr-3 h-5 w-5',
                                        isActive ? 'text-indigo-600' : 'text-slate-400 group-hover:text-slate-500'
                                    )} />
                                    {item.name}
                                </Link>
                            );
                        })}
                    </div>
                    <div className="flex-shrink-0 p-4 border-t">
                        <button
                            onClick={handleLogout}
                            className="flex items-center w-full px-4 py-3 text-sm font-medium text-slate-600 rounded-xl hover:bg-slate-50 hover:text-red-600 transition-all duration-200"
                        >
                            <LogOut className="mr-3 h-5 w-5" />
                            Đăng xuất
                        </button>
                    </div>
                </div>
            </div>

            {/* Mobile bar */}
            <div className="md:hidden">
                <div className="fixed inset-0 z-40 bg-slate-600 bg-opacity-75 transition-opacity lg:hidden"
                    style={{ display: mobileMenuOpen ? 'block' : 'none' }}
                    onClick={() => setMobileMenuOpen(false)}></div>

                <div className={clsx(
                    "fixed inset-y-0 left-0 z-50 w-72 bg-white transform transition-transform duration-300 ease-in-out md:hidden",
                    mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
                )}>
                    {/* Mobile sidebar content */}
                    <div className="flex items-center justify-between px-4 py-5 border-b">
                        <div className="flex items-center">
                            <Calculator className="w-8 h-8 text-indigo-600" />
                            <span className="ml-2 text-xl font-bold text-slate-900">VN PIT Calc</span>
                        </div>
                        <button onClick={() => setMobileMenuOpen(false)}>
                            <X className="w-6 h-6 text-slate-500" />
                        </button>
                    </div>
                    <div className="px-2 py-4 space-y-1">
                        {navigation.map((item) => (
                            <Link
                                key={item.name}
                                to={item.href}
                                onClick={() => setMobileMenuOpen(false)}
                                className={clsx(
                                    'flex items-center px-4 py-3 text-base font-medium rounded-xl transition-all duration-200',
                                    location.pathname === item.href ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-50'
                                )}
                            >
                                <item.icon className="mr-4 h-6 w-6" />
                                {item.name}
                            </Link>
                        ))}
                    </div>
                    <div className="absolute bottom-0 w-full p-4 border-t">
                        <button
                            onClick={handleLogout}
                            className="flex items-center w-full px-4 py-3 text-base font-medium text-slate-600 rounded-xl hover:bg-red-50 hover:text-red-600"
                        >
                            <LogOut className="mr-4 h-6 w-6" />
                            Đăng xuất
                        </button>
                    </div>
                </div>
            </div>

            {/* Content area */}
            <div className="flex flex-col flex-1 overflow-hidden">
                <header className="md:hidden bg-white border-b px-4 py-4 flex items-center justify-between">
                    <div className="flex items-center">
                        <Calculator className="w-7 h-7 text-indigo-600" />
                        <span className="ml-2 text-lg font-bold text-slate-900">VN PIT Calc</span>
                    </div>
                    <button onClick={() => setMobileMenuOpen(true)}>
                        <Menu className="w-6 h-6 text-slate-600" />
                    </button>
                </header>
                <main className="flex-1 relative overflow-y-auto focus:outline-none p-4 md:p-8">
                    <div className="max-w-6xl mx-auto">
                        <Outlet />
                    </div>
                </main>
            </div>
        </div>
    );
}
