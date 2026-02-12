import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import {
    History,
    Search,
    Download,
    AlertCircle,
    Calendar
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { format } from 'date-fns';

interface TaxRecord {
    id: string;
    employee_code: string;
    tax_month: string;
    total_income: number;
    tax_exempt_income: number;
    insurance: number;
    dependent_count: number;
    taxable_income: number;
    tax_amount: number;
    employees: { full_name: string };
}

export default function TaxHistory() {
    const [records, setRecords] = useState<TaxRecord[]>([]);
    const [loading, setLoading] = useState(true);
    const [filterMonth, setFilterMonth] = useState('');
    const [searchTerm, setSearchTerm] = useState('');
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        fetchHistory();
    }, []);

    const fetchHistory = async () => {
        try {
            const { data, error } = await supabase
                .from('tax_records')
                .select(`
          *,
          employees (full_name)
        `)
                .order('tax_month', { ascending: false });
            if (error) throw error;
            setRecords(data as any || []);
        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleExportExcel = () => {
        const dataToExport = filteredRecords.map(r => ({
            'Mã NV': r.employee_code,
            'Họ tên': r.employees?.full_name,
            'Tháng': r.tax_month,
            'Tổng thu nhập': r.total_income,
            'Không chịu thuế': r.tax_exempt_income,
            'Bảo hiểm': r.insurance,
            'Số NPT': r.dependent_count,
            'TN tính thuế': r.taxable_income,
            'Thuế TNCN': r.tax_amount
        }));

        const ws = XLSX.utils.json_to_sheet(dataToExport);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'History');
        XLSX.writeFile(wb, `Lich-su-thue-${filterMonth || 'all'}.xlsx`);
    };

    const filteredRecords = records.filter(rec => {
        const matchSearch = rec.employee_code.toLowerCase().includes(searchTerm.toLowerCase()) ||
            rec.employees?.full_name?.toLowerCase().includes(searchTerm.toLowerCase());
        const matchMonth = filterMonth ? rec.tax_month.startsWith(filterMonth) : true;
        return matchSearch && matchMonth;
    });

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
                        <History className="w-6 h-6 text-indigo-600" />
                        Lịch sử nộp thuế
                    </h1>
                    <p className="text-slate-500">Xem và xuất báo cáo thuế đã lưu.</p>
                </div>
                <button onClick={handleExportExcel} className="btn-secondary">
                    <Download className="w-4 h-4" />
                    Xuất Báo cáo Excel
                </button>
            </div>

            <div className="card space-y-4">
                <div className="flex flex-col md:flex-row gap-4">
                    <div className="relative flex-1">
                        <Search className="w-5 h-5 text-slate-400 absolute left-3 top-2.5" />
                        <input
                            type="text"
                            placeholder="Tìm kiếm nhân viên..."
                            className="input-field pl-10"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                    <div className="relative md:w-48">
                        <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                        <input
                            type="month"
                            className="input-field pl-9"
                            value={filterMonth}
                            onChange={(e) => setFilterMonth(e.target.value)}
                        />
                    </div>
                </div>

                {error && (
                    <div className="p-3 rounded-lg bg-red-50 text-red-600 border border-red-100 flex items-center gap-2">
                        <AlertCircle className="w-4 h-4" />
                        <span className="text-sm">{error}</span>
                    </div>
                )}

                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="border-b border-slate-100 text-slate-400 text-xs font-semibold uppercase">
                                <th className="py-4 px-4">Nhân viên</th>
                                <th className="py-4 px-4">Tháng</th>
                                <th className="py-4 px-4">Thu nhập</th>
                                <th className="py-4 px-4 text-center">NPT</th>
                                <th className="py-4 px-4">TN tính thuế</th>
                                <th className="py-4 px-4 text-right">Thuế TNCN</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                            {loading ? (
                                <tr><td colSpan={6} className="py-8 text-center text-slate-400">Đang tải...</td></tr>
                            ) : filteredRecords.length === 0 ? (
                                <tr><td colSpan={6} className="py-8 text-center text-slate-400">Không có dữ liệu lịch sử.</td></tr>
                            ) : (
                                filteredRecords.map((rec) => (
                                    <tr key={rec.id} className="hover:bg-slate-50 transition-colors">
                                        <td className="py-4 px-4">
                                            <div className="font-medium text-slate-900">{rec.employees?.full_name}</div>
                                            <div className="text-xs text-slate-500 uppercase">{rec.employee_code}</div>
                                        </td>
                                        <td className="py-4 px-4 text-slate-600 font-medium">
                                            {rec.tax_month ? format(new Date(rec.tax_month), 'MM/yyyy') : '-'}
                                        </td>
                                        <td className="py-4 px-4 text-slate-600">{rec.total_income.toLocaleString()}</td>
                                        <td className="py-4 px-4 text-center">
                                            <span className="px-2 py-1 rounded bg-slate-100 text-slate-600 text-xs font-bold">{rec.dependent_count}</span>
                                        </td>
                                        <td className="py-4 px-4 text-slate-600">{rec.taxable_income.toLocaleString()}</td>
                                        <td className="py-4 px-4 text-right font-bold text-indigo-600">
                                            {rec.tax_amount.toLocaleString()}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
