import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import {
    UserPlus,
    Plus,
    Search,
    Edit2,
    Trash2,
    AlertCircle,
    X
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface Dependent {
    id: string;
    employee_id: string;
    full_name: string;
    relationship: string;
    dob: string;
    tax_id: string;
    id_card: string;
    start_date: string | null;
    end_date: string | null;
    is_inactive: boolean;
}

export default function Dependents() {
    const [dependents, setDependents] = useState<Dependent[]>([]);
    const [employees, setEmployees] = useState<{ employee_code: string, full_name: string }[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [showModal, setShowModal] = useState(false);
    const [editingDependent, setEditingDependent] = useState<Dependent | null>(null);
    const [error, setError] = useState<string | null>(null);

    const [formData, setFormData] = useState({
        employee_id: '',
        full_name: '',
        relationship: '',
        dob: '',
        tax_id: '',
        id_card: '',
        start_date: '',
        end_date: '',
        is_inactive: false
    });

    useEffect(() => {
        fetchDependents();
        fetchEmployees();
    }, []);

    const fetchEmployees = async () => {
        const { data } = await supabase.from('employees').select('employee_code, full_name').eq('is_retired', false);
        setEmployees(data || []);
    };

    const fetchDependents = async () => {
        try {
            const { data, error } = await supabase
                .from('dependents')
                .select('*')
                .order('created_at', { ascending: false });
            if (error) throw error;
            setDependents(data || []);
        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleOpenModal = (dependent?: Dependent) => {
        if (dependent) {
            setEditingDependent(dependent);
            setFormData({
                ...dependent,
                start_date: dependent.start_date || '',
                end_date: dependent.end_date || ''
            } as any);
        } else {
            setEditingDependent(null);
            setFormData({
                employee_id: '',
                full_name: '',
                relationship: '',
                dob: '',
                tax_id: '',
                id_card: '',
                start_date: '',
                end_date: '',
                is_inactive: false
            });
        }
        setShowModal(true);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            const dataToSave = {
                ...formData,
                start_date: formData.start_date || null,
                end_date: formData.end_date || null
            };

            if (editingDependent) {
                const { error } = await supabase
                    .from('dependents')
                    .update(dataToSave)
                    .eq('id', editingDependent.id);
                if (error) throw error;
            } else {
                const { error } = await supabase
                    .from('dependents')
                    .insert([dataToSave]);
                if (error) throw error;
            }
            setShowModal(false);
            fetchDependents();
        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id: string) => {
        if (!confirm('Bạn có chắc chắn muốn xóa người phụ thuộc này?')) return;
        try {
            const { error } = await supabase
                .from('dependents')
                .delete()
                .eq('id', id);
            if (error) throw error;
            fetchDependents();
        } catch (err: any) {
            setError(err.message);
        }
    };

    const filteredDependents = dependents.filter(dep =>
        dep.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        dep.employee_id.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
                        <UserPlus className="w-6 h-6 text-indigo-600" />
                        Quản lý người phụ thuộc
                    </h1>
                    <p className="text-slate-500">Giảm trừ gia cảnh cho nhân viên.</p>
                </div>
                <button onClick={() => handleOpenModal()} className="btn-primary">
                    <Plus className="w-4 h-4" />
                    Thêm người phụ thuộc
                </button>
            </div>

            <div className="card space-y-4">
                <div className="relative">
                    <Search className="w-5 h-5 text-slate-400 absolute left-3 top-2.5" />
                    <input
                        type="text"
                        placeholder="Tìm kiếm theo tên hoặc mã nhân viên..."
                        className="input-field pl-10"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>

                {error && (
                    <div className="p-3 rounded-lg bg-red-50 text-red-600 border border-red-100 flex items-center gap-2">
                        <AlertCircle className="w-4 h-4" />
                        <span className="text-sm">{error}</span>
                        <button onClick={() => setError(null)} className="ml-auto"><X className="w-4 h-4" /></button>
                    </div>
                )}

                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="border-b border-slate-100 text-slate-400 text-sm font-medium">
                                <th className="py-4 px-4">Mã NV</th>
                                <th className="py-4 px-4">Người phụ thuộc</th>
                                <th className="py-4 px-4">Mối quan hệ</th>
                                <th className="py-4 px-4">MST / CCCD</th>
                                <th className="py-4 px-4">Thời gian giảm trừ</th>
                                <th className="py-4 px-4">Trạng thái</th>
                                <th className="py-4 px-4 text-right">Thao tác</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                            {loading ? (
                                <tr><td colSpan={7} className="py-8 text-center text-slate-400">Đang tải...</td></tr>
                            ) : filteredDependents.length === 0 ? (
                                <tr><td colSpan={7} className="py-8 text-center text-slate-400">Không tìm thấy người phụ thuộc nào.</td></tr>
                            ) : (
                                filteredDependents.map((dep) => (
                                    <tr key={dep.id} className="hover:bg-slate-50 transition-colors">
                                        <td className="py-4 px-4 font-medium text-slate-900 uppercase">{dep.employee_id}</td>
                                        <td className="py-4 px-4">
                                            <div className="text-slate-700 font-medium">{dep.full_name}</div>
                                            <div className="text-xs text-slate-400">{dep.dob}</div>
                                        </td>
                                        <td className="py-4 px-4 text-slate-500">{dep.relationship}</td>
                                        <td className="py-4 px-4">
                                            <div className="text-xs text-slate-500 font-mono">MST: {dep.tax_id || '-'}</div>
                                            <div className="text-xs text-slate-500 font-mono">CCCD: {dep.id_card || '-'}</div>
                                        </td>
                                        <td className="py-4 px-4 text-slate-500 text-sm">
                                            {dep.start_date ? `Từ: ${dep.start_date}` : 'N/A'}
                                            <br />
                                            {dep.end_date ? `Đến: ${dep.end_date}` : 'Không thời hạn'}
                                        </td>
                                        <td className="py-4 px-4">
                                            {dep.is_inactive ? (
                                                <span className="px-2 py-1 rounded-full bg-red-100 text-red-600 text-xs font-semibold">Ngưng GT</span>
                                            ) : (
                                                <span className="px-2 py-1 rounded-full bg-green-100 text-green-600 text-xs font-semibold">Đang GT</span>
                                            )}
                                        </td>
                                        <td className="py-4 px-4 text-right space-x-2">
                                            <button onClick={() => handleOpenModal(dep)} className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all">
                                                <Edit2 className="w-4 h-4" />
                                            </button>
                                            <button onClick={() => handleDelete(dep.id)} className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all">
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Modal CRUD */}
            <AnimatePresence>
                {showModal && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setShowModal(false)}
                            className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
                        />
                        <motion.div
                            initial={{ scale: 0.95, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.95, opacity: 0 }}
                            className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg p-8"
                        >
                            <div className="flex items-center justify-between mb-6">
                                <h3 className="text-xl font-bold text-slate-900">
                                    {editingDependent ? 'Cập nhật người phụ thuộc' : 'Thêm người phụ thuộc mới'}
                                </h3>
                                <button onClick={() => setShowModal(false)} className="p-2 hover:bg-slate-100 rounded-full">
                                    <X className="w-5 h-5 text-slate-500" />
                                </button>
                            </div>

                            <form onSubmit={handleSubmit} className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Nhân viên chủ quản *</label>
                                    <select
                                        required
                                        className="input-field"
                                        value={formData.employee_id}
                                        onChange={(e) => setFormData({ ...formData, employee_id: e.target.value })}
                                    >
                                        <option value="">-- Chọn nhân viên --</option>
                                        {employees.map(emp => (
                                            <option key={emp.employee_code} value={emp.employee_code}>
                                                {emp.employee_code} - {emp.full_name}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 mb-1">Họ tên *</label>
                                        <input
                                            required
                                            className="input-field"
                                            value={formData.full_name}
                                            onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 mb-1">Mối quan hệ</label>
                                        <input
                                            className="input-field"
                                            value={formData.relationship}
                                            onChange={(e) => setFormData({ ...formData, relationship: e.target.value })}
                                            placeholder="Con, Bố, Mẹ..."
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 mb-1">Ngày sinh</label>
                                        <input
                                            type="date"
                                            className="input-field"
                                            value={formData.dob}
                                            onChange={(e) => setFormData({ ...formData, dob: e.target.value })}
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 mb-1">Mã số thuế</label>
                                        <input
                                            className="input-field"
                                            value={formData.tax_id}
                                            onChange={(e) => setFormData({ ...formData, tax_id: e.target.value })}
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Số CCCD</label>
                                    <input
                                        className="input-field"
                                        value={formData.id_card}
                                        onChange={(e) => setFormData({ ...formData, id_card: e.target.value })}
                                    />
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 mb-1">Giảm trừ từ tháng</label>
                                        <input
                                            type="month"
                                            className="input-field"
                                            value={formData.start_date}
                                            onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 mb-1">Đến tháng</label>
                                        <input
                                            type="month"
                                            className="input-field"
                                            value={formData.end_date}
                                            onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                                        />
                                    </div>
                                </div>

                                <div className="flex items-center gap-3 py-2">
                                    <input
                                        type="checkbox"
                                        id="is_inactive"
                                        className="w-4 h-4 text-indigo-600 rounded"
                                        checked={formData.is_inactive}
                                        onChange={(e) => setFormData({ ...formData, is_inactive: e.target.checked })}
                                    />
                                    <label htmlFor="is_inactive" className="text-sm text-slate-700 font-medium">Ngưng sử dụng (Không tính giảm trừ)</label>
                                </div>

                                <div className="flex gap-3 pt-4">
                                    <button type="button" onClick={() => setShowModal(false)} className="btn-secondary w-full">Hủy</button>
                                    <button type="submit" className="btn-primary w-full" disabled={loading}>
                                        {loading ? 'Đang lưu...' : 'Lưu thông tin'}
                                    </button>
                                </div>
                            </form>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
}
