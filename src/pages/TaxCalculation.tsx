import { useState } from 'react';
import { supabase } from '../lib/supabase';
import {
    Calculator,
    FileSpreadsheet,
    AlertCircle,
    X,
    CheckCircle2,
    Calendar,
    Save
} from 'lucide-react';
import { motion } from 'framer-motion';
import * as XLSX from 'xlsx';
import { format } from 'date-fns';

interface CalculationResult {
    employee_code: string;
    full_name: string;
    total_income: number;
    tax_exempt_income: number;
    insurance: number;
    dependent_count: number;
    taxable_income: number;
    tax_amount: number;
}

const SELF_DEDUCTION = 11000000;
const DEPENDENT_DEDUCTION = 4400000;

export default function TaxCalculation() {
    const [loading, setLoading] = useState(false);
    const [taxMonth, setTaxMonth] = useState(format(new Date(), 'yyyy-MM'));
    const [results, setResults] = useState<CalculationResult[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState<string | null>(null);

    const calculatePIT = (taxableIncome: number) => {
        if (taxableIncome <= 0) return 0;

        if (taxableIncome <= 5000000) return taxableIncome * 0.05;
        if (taxableIncome <= 10000000) return taxableIncome * 0.1 - 250000;
        if (taxableIncome <= 18000000) return taxableIncome * 0.15 - 750000;
        if (taxableIncome <= 32000000) return taxableIncome * 0.2 - 1650000;
        if (taxableIncome <= 52000000) return taxableIncome * 0.25 - 3250000;
        if (taxableIncome <= 80000000) return taxableIncome * 0.3 - 5850000;
        return taxableIncome * 0.35 - 9850000;
    };

    const handleImportExcel = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setLoading(true);
        setError(null);

        const reader = new FileReader();
        reader.onload = async (event) => {
            try {
                const bstr = event.target?.result;
                const wb = XLSX.read(bstr, { type: 'binary' });
                const wsname = wb.SheetNames[0];
                const ws = wb.Sheets[wsname];
                const rawData = XLSX.utils.sheet_to_json(ws) as any[];

                // Fetch all employees and dependents to validate and count
                const { data: employees } = await supabase.from('employees').select('employee_code, full_name').eq('is_retired', false);
                const { data: dependents } = await supabase.from('dependents').select('*').eq('is_inactive', false);

                const currentMonth = `${taxMonth}-01`;
                const calculationResults: CalculationResult[] = rawData.map(row => {
                    const empCode = String(row['MaNV'] || '').toUpperCase();
                    const totalIncome = Number(row['TongThuNhap'] || 0);
                    const exemptIncome = Number(row['KhgChiuThue'] || 0);
                    const insurance = Number(row['BaoHiem'] || 0);

                    const employee = employees?.find(e => e.employee_code === empCode);
                    if (!employee) return null;

                    // Count valid dependents for this month
                    const validDependents = dependents?.filter(d => {
                        if (d.employee_id !== empCode) return false;

                        const start = d.start_date ? new Date(d.start_date) : null;
                        const end = d.end_date ? new Date(d.end_date) : null;
                        const target = new Date(currentMonth);

                        if (start && target < start) return false;
                        if (end && target > end) return false;

                        return true;
                    });

                    const depCount = validDependents?.length || 0;
                    const taxableIncome = totalIncome - exemptIncome - SELF_DEDUCTION - (depCount * DEPENDENT_DEDUCTION) - insurance;
                    const taxAmount = calculatePIT(max0(taxableIncome));

                    return {
                        employee_code: empCode,
                        full_name: employee.full_name,
                        total_income: totalIncome,
                        tax_exempt_income: exemptIncome,
                        insurance: insurance,
                        dependent_count: depCount,
                        taxable_income: max0(taxableIncome),
                        tax_amount: taxAmount
                    };
                }).filter(r => r !== null) as CalculationResult[];

                setResults(calculationResults);
            } catch (err: any) {
                setError('Lỗi khi tính toán: ' + err.message);
            } finally {
                setLoading(false);
            }
        };
        reader.readAsBinaryString(file);
    };

    const max0 = (num: number) => Math.max(0, num);

    const handleSaveResults = async () => {
        if (results.length === 0) return;
        setLoading(true);
        try {
            const recordsToSave = results.map(r => ({
                employee_code: r.employee_code,
                tax_month: `${taxMonth}-01`,
                total_income: r.total_income,
                tax_exempt_income: r.tax_exempt_income,
                insurance: r.insurance,
                dependent_count: r.dependent_count,
                taxable_income: r.taxable_income,
                tax_amount: r.tax_amount
            }));

            const { error } = await supabase.from('tax_records').upsert(recordsToSave, {
                onConflict: 'employee_code, tax_month'
            });

            if (error) throw error;
            setSuccess('Đã lưu kết quả tính thuế thành công!');
            setTimeout(() => setSuccess(null), 3000);
        } catch (err: any) {
            setError('Lỗi khi lưu kết quả: ' + err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
                        <Calculator className="w-6 h-6 text-indigo-600" />
                        Tính thuế TNCN
                    </h1>
                    <p className="text-slate-500">Tính toán thuế thu nhập cá nhân hàng tháng.</p>
                </div>
                <div className="flex items-center gap-2">
                    <div className="relative">
                        <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                        <input
                            type="month"
                            className="input-field pl-9 py-1.5"
                            value={taxMonth}
                            onChange={(e) => setTaxMonth(e.target.value)}
                        />
                    </div>
                    <label className="btn-primary cursor-pointer">
                        <FileSpreadsheet className="w-4 h-4" />
                        Import Thu nhập
                        <input type="file" className="hidden" accept=".xlsx, .xls" onChange={handleImportExcel} />
                    </label>
                </div>
            </div>

            {error && (
                <div className="p-4 rounded-xl bg-red-50 text-red-600 border border-red-100 flex items-center gap-2">
                    <AlertCircle className="w-5 h-5" />
                    <span className="font-medium">{error}</span>
                    <button onClick={() => setError(null)} className="ml-auto p-1 hover:bg-red-100 rounded"><X className="w-4 h-4" /></button>
                </div>
            )}

            {success && (
                <div className="p-4 rounded-xl bg-green-50 text-green-600 border border-green-100 flex items-center gap-2 animate-bounce">
                    <CheckCircle2 className="w-5 h-5" />
                    <span className="font-medium">{success}</span>
                </div>
            )}

            <div className="card space-y-4">
                <div className="flex items-center justify-between">
                    <h2 className="text-lg font-bold text-slate-900">Chi tiết bảng tính - Tháng {taxMonth}</h2>
                    {results.length > 0 && (
                        <button onClick={handleSaveResults} disabled={loading} className="btn-secondary text-indigo-600 border-indigo-200 bg-indigo-50">
                            <Save className="w-4 h-4" />
                            {loading ? 'Đang lưu...' : 'Lưu vào lịch sử'}
                        </button>
                    )}
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="border-b border-slate-100 text-slate-400 text-xs font-semibold uppercase tracking-wider">
                                <th className="py-4 px-4">Nhân viên</th>
                                <th className="py-4 px-4">Tổng thu nhập</th>
                                <th className="py-4 px-4">Miễn thuế</th>
                                <th className="py-4 px-4">Bảo hiểm</th>
                                <th className="py-4 px-4 text-center">NPT</th>
                                <th className="py-4 px-4">Thu nhập tính thuế</th>
                                <th className="py-4 px-4 text-right text-indigo-600">Thuế TNCN</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                            {results.length === 0 ? (
                                <tr><td colSpan={7} className="py-12 text-center text-slate-400 italic">Hãy Import file Excel thu nhập để bắt đầu tính toán.</td></tr>
                            ) : (
                                results.map((res, idx) => (
                                    <motion.tr
                                        initial={{ opacity: 0, x: -10 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        transition={{ delay: idx * 0.05 }}
                                        key={res.employee_code}
                                        className="hover:bg-slate-50 transition-colors"
                                    >
                                        <td className="py-4 px-4">
                                            <div className="font-bold text-slate-900">{res.full_name}</div>
                                            <div className="text-xs text-slate-500">{res.employee_code}</div>
                                        </td>
                                        <td className="py-4 px-4 font-medium">{res.total_income.toLocaleString()}</td>
                                        <td className="py-4 px-4 text-slate-500">{res.tax_exempt_income.toLocaleString()}</td>
                                        <td className="py-4 px-4 text-slate-500">{res.insurance.toLocaleString()}</td>
                                        <td className="py-4 px-4 text-center">
                                            <span className="px-2 py-1 rounded-full bg-slate-100 text-slate-600 text-xs font-bold">{res.dependent_count}</span>
                                        </td>
                                        <td className="py-4 px-4 font-semibold text-slate-700">{res.taxable_income.toLocaleString()}</td>
                                        <td className="py-4 px-4 text-right">
                                            <div className="text-lg font-bold text-indigo-600">{res.tax_amount.toLocaleString()}</div>
                                        </td>
                                    </motion.tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="card bg-slate-50 border-dashed">
                    <h3 className="text-sm font-bold text-slate-700 mb-2 uppercase tracking-wide">Quy tắc tính toán (Theo Luật VN)</h3>
                    <ul className="text-xs text-slate-500 space-y-2 list-disc pl-4">
                        <li>Giảm trừ bản thân: 11.000.000 đ/tháng</li>
                        <li>Giảm trừ gia cảnh (NPT): 4.400.000 đ/người/tháng</li>
                        <li>Thời gian giảm trừ NPT được kiểm tra dựa trên cấu hình 'Từ tháng' và 'Đến tháng'</li>
                        <li>Bảo hiểm được trừ trực tiếp trước khi tính thuế</li>
                        <li>Thu nhập tính thuế = Tổng TN - Miễn thuế - BH - Giảm trừ bản thân - Giảm trừ NPT</li>
                    </ul>
                </div>
                <div className="card bg-indigo-50 border-indigo-100">
                    <h3 className="text-sm font-bold text-indigo-700 mb-2 uppercase tracking-wide">Hướng dẫn File Excel</h3>
                    <p className="text-xs text-indigo-600 mb-2">File excel cần có các tiêu đề cột chính xác:</p>
                    <div className="grid grid-cols-2 gap-2 text-[10px] font-mono text-indigo-500">
                        <div className="bg-white p-1.5 rounded border border-indigo-100">MaNV</div>
                        <div className="bg-white p-1.5 rounded border border-indigo-100">TongThuNhap</div>
                        <div className="bg-white p-1.5 rounded border border-indigo-100">KhgChiuThue</div>
                        <div className="bg-white p-1.5 rounded border border-indigo-100">BaoHiem</div>
                    </div>
                </div>
            </div>
        </div>
    );
}
