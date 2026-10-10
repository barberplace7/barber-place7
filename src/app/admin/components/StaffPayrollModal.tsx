'use client';
import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '@/lib/api/admin';

interface StaffPayrollModalProps {
  staff: any;
  dateFrom: string;
  dateTo: string;
  onClose: () => void;
}

export default function StaffPayrollModal({ staff, dateFrom, dateTo, onClose }: StaffPayrollModalProps) {
  const queryClient = useQueryClient();
  const [deductKasbon, setDeductKasbon] = useState(false);
  const [deductAmount, setDeductAmount] = useState('');
  const [deductedKasbon, setDeductedKasbon] = useState<any>(null);
  
  if (!staff) return null;

  const targetStaffId = staff.capsterId || staff.staffId;
  const targetBranchId = staff.branchId;

  const { data: transactions = [], isLoading } = useQuery({
    queryKey: ['staff-service-breakdown', targetStaffId, targetBranchId, dateFrom, dateTo],
    queryFn: async () => {
      const params = new URLSearchParams({
        staffId: targetStaffId,
        dateFrom,
        dateTo,
        ...(targetBranchId ? { branchId: targetBranchId } : {})
      });
      const res = await fetch(`/api/admin/staff-service-breakdown?${params}`);
      if (!res.ok) return [];
      return res.json();
    },
    enabled: !!targetStaffId,
  });

  const { data: advances = [] } = useQuery({
    queryKey: ['staff-advances', targetStaffId, targetBranchId],
    queryFn: async () => {
      const params = new URLSearchParams({
        staffId: targetStaffId,
        ...(targetBranchId ? { branchId: targetBranchId } : {})
      });
      const res = await fetch(`/api/admin/advances?${params}`);
      if (!res.ok) return [];
      return res.json();
    },
    enabled: !!targetStaffId,
  });

  // Fetch deductions dalam periode payroll
  const { data: deductions = [] } = useQuery({
    queryKey: ['staff-deductions', targetStaffId, targetBranchId, dateFrom, dateTo],
    queryFn: async () => {
      const params = new URLSearchParams({
        staffId: targetStaffId,
        dateFrom,
        dateTo,
        ...(targetBranchId ? { branchId: targetBranchId } : {})
      });
      const res = await fetch(`/api/admin/deductions?${params}`);
      if (!res.ok) return [];
      return res.json();
    },
    enabled: !!targetStaffId,
  });

  const deductMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await fetch('/api/admin/advances', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      
      const result = await res.json();
      
      if (!res.ok) {
        // Throw error with detailed info for better handling
        const error: any = new Error(result.error || 'Failed to deduct');
        error.code = result.code;
        error.details = result;
        throw error;
      }
      
      return result;
    },
    onSuccess: (result, variables) => {
      queryClient.invalidateQueries({ queryKey: ['staff-advances'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'advances'] });
      queryClient.invalidateQueries({ queryKey: ['staff-deductions'] });
      setDeductedKasbon({
        amount: variables.amount,
        date: new Date().toISOString(),
        period: variables.payrollReference
      });
      setDeductKasbon(false);
      setDeductAmount('');
    },
    onError: (error: any) => {
      // Better error handling based on error codes with null checks
      switch (error.code) {
        case 'DUPLICATE_PERIOD':
          const createdAt = error.details?.createdAt;
          let dateStr = 'tanggal tidak diketahui';
          if (createdAt && !isNaN(Date.parse(createdAt))) {
            dateStr = new Date(createdAt).toLocaleDateString('id-ID');
          }
          alert(`Kasbon untuk periode ini sudah dipotong sebelumnya pada ${dateStr}`);
          break;
        case 'OVERLAPPING_PERIOD':
          alert('Periode ini bertumpang tindih dengan potongan kasbon yang sudah ada');
          break;
        case 'INSUFFICIENT_BALANCE':
          alert(error.message || 'Saldo kasbon tidak mencukupi');
          break;
        case 'ADVANCE_NOT_FOUND':
          alert('Kasbon tidak ditemukan atau sudah dihapus');
          break;
        default:
          alert('Gagal memotong kasbon: ' + (error.message || 'Unknown error'));
      }
    }
  });

  const totalCommission = useMemo(() => {
    if (!transactions.length) return (staff.serviceCommission || 0) + (staff.productCommission || 0);
    
    const serviceTotal = transactions.filter(t => t.type === 'SERVICE').reduce((sum, t) => sum + t.commission, 0);
    const productTotal = transactions.filter(t => t.type === 'PRODUCT').reduce((sum, t) => sum + t.commission, 0);
    return serviceTotal + productTotal;
  }, [transactions, staff]);
  const totalKasbon = advances.reduce((sum: number, adv: any) => sum + adv.remainingAmount, 0);
  const maxDeduct = Math.min(totalCommission, totalKasbon);
  
  // Hitung total deduction dari database atau state baru
  const totalDeductionsFromDB = deductions.reduce((sum: number, ded: any) => sum + ded.amount, 0);
  const kasbonDeduction = deductedKasbon ? deductedKasbon.amount : totalDeductionsFromDB;
  const netSalary = totalCommission - kasbonDeduction;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-2 sm:p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[95vh] overflow-y-auto">
        <div className="px-3 sm:px-6 py-4 border-b border-gray-200 print:hidden">
          <div className="flex justify-between items-center">
            <h3 className="text-lg sm:text-xl font-bold text-black">Detail Penggajian Staf</h3>
            <button 
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 text-2xl w-10 h-10 flex items-center justify-center min-h-[44px] min-w-[44px]"
            >
              ×
            </button>
          </div>
        </div>

        {/* Printable Content */}
        <div className="px-3 sm:px-6 py-4 sm:py-6 print:p-4" id="payroll-content">
          {/* Header */}
          <div className="text-center mb-4 pb-3 border-b-2 border-black">
            <img src="/logo_barberplace.png" alt="Barber Place" className="h-12 sm:h-16 mx-auto mb-2" />
            <div className="mt-2">
              <p className="text-base sm:text-lg font-bold text-black">SLIP GAJI</p>
              <p className="text-xs sm:text-sm text-gray-600 mt-1">
                Periode: {new Date(dateFrom).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })} - {new Date(dateTo).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })}
              </p>
            </div>
          </div>

          {/* Staff Info */}
          <div className="mb-3 border border-gray-300 rounded-lg">
            <div className="bg-gray-100 px-3 py-1.5 border-b border-gray-300">
              <p className="font-bold text-black text-xs">INFORMASI KARYAWAN</p>
            </div>
            <div className="p-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-gray-600">Nama:</span>
                  <span className="font-bold text-black">{staff.capsterName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Posisi:</span>
                  <span className="font-medium text-black">{staff.role || 'CAPSTER'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Cabang:</span>
                  <span className="font-medium text-black">{staff.branchName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Tgl Bayar:</span>
                  <span className="font-medium text-black">{new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Transaction Details */}
          <div className="mb-3">
            <div className="bg-gray-100 px-3 py-1.5 border border-gray-300 rounded-t-lg">
              <p className="font-bold text-black text-xs">DETAIL TRANSAKSI</p>
            </div>
            {isLoading ? (
              <div className="text-center py-8 text-gray-500 border border-t-0 border-gray-300 rounded-b-lg">Memuat transaksi...</div>
            ) : transactions.length === 0 ? (
              <div className="text-center py-8 text-gray-500 border border-t-0 border-gray-300 rounded-b-lg">Tidak ada transaksi ditemukan</div>
            ) : (
              <div className="p-3 border border-t-0 border-gray-300 rounded-b-lg">
                {/* Services Section */}
                <div className="mb-4">
                  <div className="bg-blue-50 px-2 py-1 border border-gray-300 rounded-t-lg">
                    <p className="font-bold text-blue-700 text-xs">LAYANAN</p>
                  </div>
                  <div className="border border-t-0 border-gray-300 rounded-b-lg">
                    <table className="w-full text-xs">
                      <thead className="bg-gray-50">
                        <tr className="border-b border-gray-200">
                          <th className="py-1 px-2 text-left text-gray-600 font-semibold">Layanan</th>
                          <th className="py-1 px-2 text-center text-gray-600 font-semibold">Jml</th>
                          <th className="py-1 px-2 text-right text-gray-600 font-semibold">Komisi</th>
                        </tr>
                      </thead>
                      <tbody>
                        {transactions.filter((item: any) => item.type === 'SERVICE').length === 0 ? (
                          <tr>
                            <td colSpan={3} className="py-4 text-center text-gray-400 text-xs">Tidak ada transaksi layanan</td>
                          </tr>
                        ) : (
                          transactions.filter((item: any) => item.type === 'SERVICE').map((item: any, idx: number) => (
                            <tr key={idx} className="border-b border-gray-100">
                              <td className="py-1 px-2 text-gray-700 text-xs">{item.serviceName}</td>
                              <td className="py-1 px-2 text-center text-gray-700">{item.count}x</td>
                              <td className="py-1 px-2 text-right font-bold text-blue-600">Rp {item.commission.toLocaleString()}</td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Products Section */}
                <div className="mb-4">
                  <div className="bg-orange-50 px-2 py-1 border border-gray-300 rounded-t-lg">
                    <p className="font-bold text-orange-700 text-xs">PRODUK</p>
                  </div>
                  <div className="border border-t-0 border-gray-300 rounded-b-lg">
                    <table className="w-full text-xs">
                      <thead className="bg-gray-50">
                        <tr className="border-b border-gray-200">
                          <th className="py-1 px-2 text-left text-gray-600 font-semibold">Produk</th>
                          <th className="py-1 px-2 text-center text-gray-600 font-semibold">Jml</th>
                          <th className="py-1 px-2 text-right text-gray-600 font-semibold">Komisi</th>
                        </tr>
                      </thead>
                      <tbody>
                        {transactions.filter((item: any) => item.type === 'PRODUCT').length === 0 ? (
                          <tr>
                            <td colSpan={3} className="py-4 text-center text-gray-400 text-xs">Tidak ada transaksi produk</td>
                          </tr>
                        ) : (
                          transactions.filter((item: any) => item.type === 'PRODUCT').map((item: any, idx: number) => (
                            <tr key={idx} className="border-b border-gray-100">
                              <td className="py-1 px-2 text-gray-700 text-xs">{item.serviceName}</td>
                              <td className="py-1 px-2 text-center text-gray-700">{item.count}x</td>
                              <td className="py-1 px-2 text-right font-bold text-orange-600">Rp {item.commission.toLocaleString()}</td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Commission Summary */}
          <div className="mb-3 border border-gray-300 rounded-lg">
            <div className="bg-gray-100 px-3 py-1.5 border-b border-gray-300">
              <p className="font-bold text-black text-xs">RINGKASAN PENDAPATAN</p>
            </div>
            <div className="p-3">
              <div className="space-y-2 text-xs">
                {/* Calculate totals from breakdown data */}
                {(() => {
                  const serviceTotal = transactions.filter(t => t.type === 'SERVICE').reduce((sum, t) => sum + t.commission, 0);
                  const productTotal = transactions.filter(t => t.type === 'PRODUCT').reduce((sum, t) => sum + t.commission, 0);
                  const serviceCount = transactions.filter(t => t.type === 'SERVICE').reduce((sum, t) => sum + t.count, 0);
                  const productCount = transactions.filter(t => t.type === 'PRODUCT').reduce((sum, t) => sum + t.count, 0);
                  
                  return (
                    <>
                      <div className="flex justify-between items-center border-b border-gray-200 pb-1">
                        <span className="text-gray-700">Komisi Layanan <span className="text-gray-500">({serviceCount}x)</span></span>
                        <span className="font-bold text-black">Rp {serviceTotal.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between items-center border-b border-gray-200 pb-1">
                        <span className="text-gray-700">Komisi Produk <span className="text-gray-500">({productCount}x)</span></span>
                        <span className="font-bold text-black">Rp {productTotal.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between items-center border-b-2 border-gray-300 pb-1 pt-1">
                        <span className="text-gray-700 font-bold">Gaji Kotor</span>
                        <span className="font-bold text-black">Rp {(serviceTotal + productTotal).toLocaleString()}</span>
                      </div>
                    </>
                  );
                })()}
              </div>
            </div>
          </div>

          {/* Deductions Section */}
          {kasbonDeduction > 0 && (
            <div className="mb-6 border-2 border-red-300 rounded-lg bg-red-50">
              <div className="bg-red-100 px-4 py-2 border-b border-red-300">
                <p className="font-bold text-red-800 text-sm">POTONGAN</p>
              </div>
              <div className="p-4">
                <table className="w-full text-sm">
                  <tbody>
                    {deductedKasbon ? (
                      <tr>
                        <td className="py-2 text-gray-700">Potongan Kasbon</td>
                        <td className="py-2 text-gray-500 text-xs">Dipotong: {new Date(deductedKasbon.date).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })}</td>
                        <td className="py-2 text-right font-bold text-red-600">- Rp {deductedKasbon.amount.toLocaleString()}</td>
                      </tr>
                    ) : (
                      deductions.map((ded: any, idx: number) => (
                        <tr key={idx} className={idx > 0 ? 'border-t border-red-200' : ''}>
                          <td className="py-2 text-gray-700">Potongan Kasbon</td>
                          <td className="py-2 text-gray-500 text-xs">Dipotong: {new Date(ded.createdAt).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })}</td>
                          <td className="py-2 text-right font-bold text-red-600">- Rp {ded.amount.toLocaleString()}</td>
                        </tr>
                      ))
                    )}
                    {deductions.length > 1 && !deductedKasbon && (
                      <tr className="border-t-2 border-red-400">
                        <td className="py-2 text-gray-700 font-bold" colSpan={2}>Total Potongan</td>
                        <td className="py-2 text-right font-bold text-red-600">- Rp {kasbonDeduction.toLocaleString()}</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Kasbon Section - Only show in print if there's remaining kasbon */}
          {totalKasbon > 0 && (
            <div className="mb-6 border-2 border-orange-300 rounded-lg bg-orange-50">
              <div className="bg-orange-100 px-4 py-2 border-b border-orange-300">
                <p className="font-bold text-orange-800 text-sm">⚠️ SISA KASBON</p>
              </div>
              <div className="p-4">
                {/* Always show remaining kasbon amount */}
                <div className="mb-3">
                  <p className="text-sm text-gray-700">Sisa Kasbon: <span className="font-bold text-orange-600">Rp {totalKasbon.toLocaleString()}</span></p>
                </div>
                
                {/* Checkbox and input - HIDDEN in print */}
                <div className="print:hidden">
                  <div className="flex items-center gap-3 mb-3">
                    <input
                      type="checkbox"
                      id="deductKasbon"
                      checked={deductKasbon}
                      onChange={(e) => {
                        setDeductKasbon(e.target.checked);
                        if (e.target.checked) {
                          setDeductAmount(maxDeduct.toString());
                        } else {
                          setDeductAmount('');
                        }
                      }}
                      className="w-4 h-4"
                    />
                    <label htmlFor="deductKasbon" className="text-sm font-medium text-gray-700 cursor-pointer">
                      Potong kasbon dari gaji ini?
                    </label>
                  </div>
                  {deductKasbon && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Jumlah Potongan (Maks: Rp {maxDeduct.toLocaleString()})</label>
                      <input
                        type="number"
                        value={deductAmount}
                        onChange={(e) => {
                          const val = parseInt(e.target.value) || 0;
                          setDeductAmount(Math.min(val, maxDeduct).toString());
                        }}
                        max={maxDeduct}
                        className="w-full border border-gray-300 rounded px-3 py-2 text-black"
                      />
                      <button
                        onClick={async () => {
                          if (!deductAmount || parseInt(deductAmount) <= 0) return;
                          
                          // Check if there are any advances with remaining amount
                          const availableAdvances = advances.filter(adv => adv.remainingAmount > 0);
                          if (availableAdvances.length === 0) {
                            alert('Tidak ada kasbon yang tersisa untuk dipotong');
                            return;
                          }
                          
                          // Generate payroll reference isolated per branch
                          const payrollReference = `PAYROLL_${targetBranchId ? `${targetBranchId}_` : ''}${dateFrom}_to_${dateTo}`;
                          
                          // Show which advances will be affected
                          const sortedAdvances = availableAdvances.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
                          let remainingAmount = parseInt(deductAmount);
                          const affectedAdvances = [];
                          
                          for (const adv of sortedAdvances) {
                            if (remainingAmount <= 0) break;
                            const deductFromThis = Math.min(remainingAmount, adv.remainingAmount);
                            affectedAdvances.push({
                              date: new Date(adv.createdAt).toLocaleDateString('id-ID'),
                              amount: deductFromThis,
                              remaining: adv.remainingAmount - deductFromThis
                            });
                            remainingAmount -= deductFromThis;
                          }
                          
                          const confirmMessage = `Potong kasbon Rp ${parseInt(deductAmount).toLocaleString()} untuk periode ${new Date(dateFrom).toLocaleDateString('id-ID')} - ${new Date(dateTo).toLocaleDateString('id-ID')}?\n\nDetail potongan:\n${affectedAdvances.map(adv => `• ${adv.date}: Rp ${adv.amount.toLocaleString()} (sisa: Rp ${adv.remaining.toLocaleString()})`).join('\n')}`;
                          
                          if (confirm(confirmMessage)) {
                            try {
                              await deductMutation.mutateAsync({
                                staffId: targetStaffId,
                                branchId: targetBranchId,
                                amount: parseInt(deductAmount),
                                deductedBy: 'admin',
                                deductedByName: 'Admin',
                                payrollReference,
                                periodStartDate: dateFrom,
                                periodEndDate: dateTo
                              });
                              alert('Kasbon berhasil dipotong! Detail tersimpan di slip gaji.');
                            } catch (error: any) {
                              // Error handling sudah di onError mutation
                            }
                          }
                        }}
                        disabled={deductMutation.isPending}
                        className="mt-2 w-full bg-orange-600 text-white py-2 rounded hover:bg-orange-700 disabled:opacity-50"
                      >
                        {deductMutation.isPending ? 'Memproses...' : 'Konfirmasi Potong Kasbon'}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Total */}
          <div className="mb-4 border-2 border-black rounded-lg bg-gray-50">
            <div className="p-3">
              {kasbonDeduction > 0 && (
                <div className="mb-2 pb-2 border-b border-gray-300">
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-700">Gaji Kotor</span>
                    <span className="font-bold text-black">Rp {totalCommission.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-xs text-red-600 mt-1">
                    <span>Potongan Kasbon</span>
                    <span className="font-bold">- Rp {kasbonDeduction.toLocaleString()}</span>
                  </div>
                </div>
              )}
              <div className="flex justify-between items-center">
                <div>
                  <p className="text-xs font-bold text-black">TOTAL GAJI BERSIH</p>
                  <p className="text-xs text-gray-600 mt-1">
                    {(staff.serviceCount || 0) + (staff.productCount || 0)} transaksi
                    {kasbonDeduction > 0 && <span className="text-red-600"> • Dipotong kasbon</span>}
                  </p>
                </div>
                <p className="text-xl sm:text-2xl font-bold text-black">
                  Rp {netSalary.toLocaleString()}
                </p>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="text-center text-xs text-gray-500 pt-2 border-t border-gray-300">
            <p className="font-medium">Slip gaji resmi Barber Place</p>
            <p className="mt-1">Dibuat: {new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })}</p>
            {kasbonDeduction > 0 && (
              <p className="mt-1 text-xs text-red-600 font-medium">
                ⚠️ Dipotong kasbon Rp {kasbonDeduction.toLocaleString()}
              </p>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="px-3 sm:px-6 py-4 border-t border-gray-200 flex flex-col sm:flex-row gap-3 print:hidden">
          <button
            onClick={handlePrint}
            className="flex-1 bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700 transition-colors font-medium flex items-center justify-center gap-2 min-h-[44px]"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
            </svg>
            <span>Cetak / Simpan PDF</span>
          </button>
          <button
            onClick={onClose}
            className="px-6 py-3 border-2 border-red-600 text-red-600 rounded-lg hover:bg-red-50 transition-colors font-medium min-h-[44px]"
          >
            Tutup
          </button>
        </div>
      </div>

      <style jsx global>{`
        @media print {
          @page {
            size: A4;
            margin: 0.5in;
          }
          
          * {
            -webkit-print-color-adjust: exact !important;
            color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          
          html, body {
            height: auto !important;
            overflow: visible !important;
            font-size: 12px;
            line-height: 1.3;
          }
          
          body * {
            visibility: hidden;
          }
          
          #payroll-content, #payroll-content * {
            visibility: visible;
          }
          
          #payroll-content {
            position: static !important;
            width: 100% !important;
            height: auto !important;
            overflow: visible !important;
            font-size: 10px;
            line-height: 1.2;
            page-break-inside: auto;
          }
          
          /* Remove all height and overflow restrictions */
          .max-h-32,
          .max-h-\\[95vh\\],
          .h-screen,
          .min-h-screen {
            max-height: none !important;
            height: auto !important;
            min-height: auto !important;
          }
          
          .overflow-y-auto,
          .overflow-hidden,
          .overflow-auto {
            overflow: visible !important;
          }
          
          /* Table styling for better print */
          table {
            width: 100% !important;
            border-collapse: collapse !important;
            font-size: 9px !important;
            page-break-inside: auto;
          }
          
          thead {
            display: table-header-group !important;
          }
          
          tbody {
            display: table-row-group !important;
          }
          
          tr {
            page-break-inside: avoid;
            page-break-after: auto;
          }
          
          th, td {
            padding: 2px 4px !important;
            border: 1px solid #ddd !important;
          }
          
          /* Header should stay together */
          #payroll-content > div:first-child {
            page-break-inside: avoid;
            page-break-after: avoid;
          }
          
          /* Staff info should stay together */
          #payroll-content > div:nth-child(2) {
            page-break-inside: avoid;
          }
          
          /* Allow transaction details to break naturally */
          #payroll-content > div:nth-child(3) {
            page-break-inside: auto;
          }
          
          /* Keep commission summary together */
          #payroll-content > div:nth-child(4) {
            page-break-inside: avoid;
          }
          
          /* Text size adjustments - professional slip gaji */
          .text-xl { font-size: 10pt !important; }
          .text-2xl { font-size: 11pt !important; }
          .text-lg { font-size: 9pt !important; }
          .text-base { font-size: 9pt !important; }
          .text-sm { font-size: 8pt !important; }
          .text-xs { font-size: 7pt !important; }
          
          /* Logo compact size */
          img {
            max-height: 30pt !important;
            width: auto !important;
          }
          
          /* Table compact */
          table {
            font-size: 7pt !important;
          }
          
          th, td {
            padding: 1pt 2pt !important;
            font-size: 7pt !important;
          }
          
          /* Compact spacing */
          .mb-3, .mb-4, .mb-6 {
            margin-bottom: 6pt !important;
          }
          
          .p-3, .p-4 {
            padding: 4pt !important;
          }
          
          .px-2, .px-3 {
            padding-left: 4px !important;
            padding-right: 4px !important;
          }
          
          .py-1, .py-2 {
            padding-top: 2px !important;
            padding-bottom: 2px !important;
          }
          
          /* Hide print button and modal controls */
          .print\\:hidden {
            display: none !important;
          }
          
          /* Responsive adjustments for mobile browsers */
          @media (max-width: 768px) {
            #payroll-content {
              font-size: 8px !important;
            }
            
            table {
              font-size: 7px !important;
            }
            
            .text-xl { font-size: 12px !important; }
            .text-2xl { font-size: 14px !important; }
            .text-lg { font-size: 10px !important; }
          }
        }
        
        /* Mobile print support */
        @media print and (max-width: 480px) {
          @page {
            size: A4 portrait;
            margin: 0.3in;
          }
          
          #payroll-content {
            font-size: 7px !important;
          }
          
          table {
            font-size: 6px !important;
          }
        }
      `}</style>
    </div>
  );
}
