import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import {
    Users,
    Plus,
    Search,
    FileSpreadsheet,
    Edit2,
    Trash2,
    AlertCircle,
    X
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import * as XLSX from 'xlsx';

interface Employee {
    id: string;
    employee_code: string;
    full_name: string;
    unit: string;
    tax_id: string;
    id_card: string;
    is_retired: boolean;
}

export default function Employees() {
    const [employees, setEmployees] = useState<Employee[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [showModal, setShowModal] = useState(false);
    const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
    const [error, setError] = useState<string | null>(null);

    // Form state
    const [formData, setFormData] = useState({
        employee_code: '',
        full_name: '',
        unit: '',
        tax_id: '',
        id_card: '',
        is_retired: false
    });

    useEffect(() => {
        fetchEmployees();
    }, []);

    const fetchEmployees = async () => {
        try {
            const { data, error } = await supabase
                .from('employees')
                .select('*')
                .order('employee_code', { ascending: true });
            if (error) throw error;
            setEmployees(data || []);
        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleOpenModal = (employee?: Employee) => {
        if (employee) {
            setEditingEmployee(employee);
            setFormData(employee);
        } else {
            setEditingEmployee(null);
            setFormData({
                employee_code: '',
                full_name: '',
                unit: '',
                tax_id: '',
                id_card: '',
                is_retired: false
            });
        }
        setShowModal(true);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            if (editingEmployee) {
                const { error } = await supabase
                    .from('employees')
                    .update(formData)
                    .eq('id', editingEmployee.id);
                if (error) throw error;
            } else {
                const { error } = await supabase
                    .from('employees')
                    .insert([formData]);
                if (error) throw error;
            }
            setShowModal(false);
            fetchEmployees();
        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id: string) => {
        if (!confirm('Bạn có chắc chắn muốn xóa nhân viên này?')) return;
        try {
            const { error } = await supabase
                .from('employees')
                .delete()
                .eq('id', id);
            if (error) throw error;
            fetchEmployees();
        } catch (err: any) {
            setError(err.message);
        }
    };

    const handleImportExcel = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = async (event) => {
            try {
                const bstr = event.target?.result;
                const wb = XLSX.read(bstr, { type: 'binary' });
                const wsname = wb.SheetNames[0];
                const ws = wb.Sheets[wsname];
                const data = XLSX.utils.sheet_to_json(ws);

                // Map excel columns to database columns
                // Expected columns: MaNV, HoTen, DonVi, MasoThue, CCCD
                const formattedData = data.map((row: any) => ({
                    employee_code: row['MaNV'] || row['Mã nhân viên'],
                    full_name: row['HoTen'] || row['Họ tên'],
                    unit: row['DonVi'] || row['Đơn vị'],
                    tax_id: row['MaSoThue'] || row['Mã số thuế'],
                    id_card: row['CCCD'] || row['Số CCCD'],
                    is_retired: false
                })).filter(emp => emp.employee_code && emp.full_name);

                const { error } = await supabase.from('employees').upsert(formattedData, { onConflict: 'employee_code' });
                if (error) throw error;
                fetchEmployees();
                alert('Import thành công!');
            } catch (err: any) {
                setError('Lỗi khi import file: ' + err.message);
            }
        };
        reader.readAsBinaryString(file);
    };

    const filteredEmployees = employees.filter(emp =>
        emp.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        emp.employee_code.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
                        <Users className="w-6 h-6 text-indigo-600" />
                        Quản lý nhân viên
                    </h1>
                    <p className="text-slate-500">Danh sách nhân viên trong hệ thống.</p>
                </div>
                <div className="flex items-center gap-2">
                    <label className="btn-secondary cursor-pointer">
                        <FileSpreadsheet className="w-4 h-4" />
                        Import Excel
                        <input type="file" className="hidden" accept=".xlsx, .xls" onChange={handleImportExcel} />
                    </label>
                    <button onClick={() => handleOpenModal()} className="btn-primary">
                        <Plus className="w-4 h-4" />
                        Thêm nhân viên
                    </button>
                </div>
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
                                <th className="py-4 px-4">Họ tên</th>
                                <th className="py-4 px-4">Đơn vị</th>
                                <th className="py-4 px-4">MST</th>
                                <th className="py-4 px-4">CCCD</th>
                                <th className="py-4 px-4">Trạng thái</th>
                                <th className="py-4 px-4 text-right">Thao tác</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                            {loading ? (
                                <tr><td colSpan={7} className="py-8 text-center text-slate-400">Đang tải...</td></tr>
                            ) : filteredEmployees.length === 0 ? (
                                <tr><td colSpan={7} className="py-8 text-center text-slate-400">Không tìm thấy nhân viên nào.</td></tr>
                            ) : (
                                filteredEmployees.map((emp) => (
                                    <tr key={emp.id} className="hover:bg-slate-50 transition-colors">
                                        <td className="py-4 px-4 font-medium text-slate-900 uppercase">{emp.employee_code}</td>
                                        <td className="py-4 px-4 text-slate-700">{emp.full_name}</td>
                                        <td className="py-4 px-4 text-slate-500">{emp.unit}</td>
                                        <td className="py-4 px-4 text-slate-500 font-mono text-xs">{emp.tax_id}</td>
                                        <td className="py-4 px-4 text-slate-500 font-mono text-xs">{emp.id_card}</td>
                                        <td className="py-4 px-4">
                                            {emp.is_retired ? (
                                                <span className="px-2 py-1 rounded-full bg-red-100 text-red-600 text-xs font-semibold">Đã nghỉ</span>
                                            ) : (
                                                <span className="px-2 py-1 rounded-full bg-green-100 text-green-600 text-xs font-semibold">Đang làm</span>
                                            )}
                                        </td>
                                        <td className="py-4 px-4 text-right space-x-2">
                                            <button onClick={() => handleOpenModal(emp)} className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all">
                                                <Edit2 className="w-4 h-4" />
                                            </button>
                                            <button onClick={() => handleDelete(emp.id)} className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all">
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
                                    {editingEmployee ? 'Cập nhật nhân viên' : 'Thêm nhân viên mới'}
                                </h3>
                                <button onClick={() => setShowModal(false)} className="p-2 hover:bg-slate-100 rounded-full">
                                    <X className="w-5 h-5 text-slate-500" />
                                </button>
                            </div>

                            <form onSubmit={handleSubmit} className="space-y-4">
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 mb-1">Mã NV *</label>
                                        <input
                                            required
                                            className="input-field"
                                            value={formData.employee_code}
                                            onChange={(e) => setFormData({ ...formData, employee_code: e.target.value.toUpperCase() })}
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 mb-1">Họ tên *</label>
                                        <input
                                            required
                                            className="input-field"
                                            value={formData.full_name}
                                            onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Đơn vị</label>
                                    <input
                                        className="input-field"
                                        value={formData.unit}
                                        onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                                    />
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 mb-1">Mã số thuế</label>
                                        <input
                                            className="input-field"
                                            value={formData.tax_id}
                                            onChange={(e) => setFormData({ ...formData, tax_id: e.target.value })}
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 mb-1">Số CCCD</label>
                                        <input
                                            className="input-field"
                                            value={formData.id_card}
                                            onChange={(e) => setFormData({ ...formData, id_card: e.target.value })}
                                        />
                                    </div>
                                </div>

                                <div className="flex items-center gap-3 py-2">
                                    <input
                                        type="checkbox"
                                        id="is_retired"
                                        className="w-4 h-4 text-indigo-600 rounded"
                                        checked={formData.is_retired}
                                        onChange={(e) => setFormData({ ...formData, is_retired: e.target.checked })}
                                    />
                                    <label htmlFor="is_retired" className="text-sm text-slate-700 font-medium">Nhân viên đã nghỉ việc</label>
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
