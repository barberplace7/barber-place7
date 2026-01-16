'use client';
import { useState, useMemo } from 'react';
import { useDateFilter } from '@/hooks/useDateFilter';
import { useQuery } from '@tanstack/react-query';
import { DateFilter } from '@/components/shared/DateFilter';
import { Pagination } from '@/components/shared/Pagination';
import { usePagination } from '@/hooks/usePagination';
import CapsterTransactionDetailsModal from '../modals/CapsterTransactionDetailsModal';

export default function CapsterTransactionsTab({ state }: any) {
  const [capsterId, setCapsterId] = useState('');
  const [selectedBranchId, setSelectedBranchId] = useState('ALL');
  const [selectedStaff, setSelectedStaff] = useState<any>(null);
  
  const { datePreset, dateFrom, dateTo, setDatePreset, setCustomDates } = useDateFilter('today');

  // Fetch branches
  const { data: branches = [] } = useQuery({
    queryKey: ['branches'],
    queryFn: async () => {
      const res = await fetch('/api/admin/cabang');
      if (!res.ok) throw new Error('Failed to fetch branches');
      return res.json();
    }
  });

  const { data: capsterData = [], isLoading } = useQuery({
    queryKey: ['kasir', 'capster-transactions', dateFrom, dateTo, capsterId, selectedBranchId],
    queryFn: async () => {
      const params = new URLSearchParams({
        dateFrom,
        dateTo,
        ...(selectedBranchId !== 'ALL' && { branchId: selectedBranchId }),
        ...(capsterId && { capsterId })
      });
      const res = await fetch(`/api/kasir/capster-transactions?${params}`);
      if (!res.ok) throw new Error('Failed to fetch');
      return res.json();
    },
    enabled: !!dateFrom && !!dateTo,
  });

  const { currentPage, setCurrentPage, paginatedItems, totalPages, totalItems } = usePagination(capsterData, 15);

  // Validate date range (max 10 days)
  const isValidDateRange = useMemo(() => {
    if (!dateFrom || !dateTo) return true;
    const from = new Date(dateFrom);
    const to = new Date(dateTo);
    const diffDays = Math.ceil((to.getTime() - from.getTime()) / (1000 * 60 * 60 * 24));
    return diffDays <= 10;
  }, [dateFrom, dateTo]);

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mb-6 gap-4">
        <div>
          <h2 className="text-xl font-bold text-black">Transaksi Capster</h2>
          <p className="text-gray-600 text-sm">
            Menampilkan {paginatedItems.length} dari {totalItems} data capster
          </p>
        </div>
      </div>

      <div className="bg-gray-50 rounded-lg p-6 mb-6">
        <DateFilter
          datePreset={datePreset}
          dateFrom={dateFrom}
          dateTo={dateTo}
          onPresetChange={setDatePreset}
          onDateChange={setCustomDates}
        />
        
        {!isValidDateRange && (
          <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
            ⚠️ Rentang tanggal maksimal 10 hari
          </div>
        )}
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Pilih Cabang</label>
            <select
              value={selectedBranchId}
              onChange={(e) => setSelectedBranchId(e.target.value)}
              className="w-full border border-gray-300 rounded-md px-3 py-2 focus:border-blue-500 focus:outline-none bg-white text-black min-h-[44px]"
            >
              <option value="ALL">Semua Cabang</option>
              {branches.map((branch: any) => (
                <option key={branch.id} value={branch.id}>{branch.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Pilih Capster</label>
            <select
              value={capsterId}
              onChange={(e) => setCapsterId(e.target.value)}
              className="w-full border border-gray-300 rounded-md px-3 py-2 focus:border-blue-500 focus:outline-none bg-white text-black min-h-[44px]"
            >
              <option value="">Semua Capster</option>
              {state.capsters?.map((capster: any) => (
                <option key={capster.id} value={capster.id}>{capster.name}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="mb-6 p-6 bg-blue-50 rounded-lg border border-blue-200">
        <h3 className="font-bold text-black mb-4">Ringkasan Transaksi</h3>
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="text-center animate-pulse">
                <div className="h-8 bg-gray-300 rounded mb-2 mx-auto w-32"></div>
                <div className="h-4 bg-gray-200 rounded mx-auto w-28"></div>
              </div>
            ))}
          </div>
        ) : capsterData.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">
                {capsterData.reduce((sum: number, item: any) => sum + (item.serviceCount || 0), 0)}
              </div>
              <div className="text-sm text-gray-600">Total Layanan</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-orange-600">
                {capsterData.reduce((sum: number, item: any) => sum + (item.productCount || 0), 0)}
              </div>
              <div className="text-sm text-gray-600">Total Produk</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">
                {capsterData.reduce((sum: number, item: any) => sum + (item.serviceCount || 0) + (item.productCount || 0), 0)}
              </div>
              <div className="text-sm text-gray-600">Total Transaksi</div>
            </div>
          </div>
        ) : (
          <div className="text-center text-gray-500 py-4">Belum ada data</div>
        )}
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <div className="text-center">
            <div className="w-16 h-16 border-4 border-gray-300 border-t-blue-600 rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-gray-600 font-medium">Memuat data transaksi...</p>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50 sticky top-0">
                <tr>
                  <th className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Capster</th>
                  <th className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider hidden md:table-cell">Cabang</th>
                  <th className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Transaksi</th>
                  <th className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider hidden lg:table-cell">Detail</th>
                  <th className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Aksi</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {totalItems === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-3 sm:px-6 py-12 text-center text-gray-500">
                      Tidak ada data transaksi untuk periode yang dipilih.
                    </td>
                  </tr>
                ) : (
                  paginatedItems.map((item: any, index: number) => (
                    <tr key={index} className="hover:bg-gray-50">
                      <td className="px-3 sm:px-6 py-4 text-sm">
                        <div className="font-bold text-black">{item.capsterName}</div>
                        <div className="md:hidden text-xs text-gray-500 mt-1">{item.branchName}</div>
                      </td>
                      <td className="px-3 sm:px-6 py-4 text-sm text-gray-500 hidden md:table-cell">{item.branchName}</td>
                      <td className="px-3 sm:px-6 py-4 text-sm">
                        <div className="text-blue-600 font-bold">
                          {(item.serviceCount || 0) + (item.productCount || 0)} transaksi
                        </div>
                        <div className="text-xs text-gray-500 mt-1">
                          {item.serviceCount || 0} layanan • {item.productCount || 0} produk
                        </div>
                      </td>
                      <td className="px-3 sm:px-6 py-4 text-sm text-gray-500 hidden lg:table-cell">
                        {item.serviceCount || 0} layanan, {item.productCount || 0} produk
                      </td>
                      <td className="px-3 sm:px-6 py-4 text-sm">
                        <button
                          onClick={() => setSelectedStaff(item)}
                          className="px-3 py-2 border border-blue-400 text-blue-600 rounded-lg hover:bg-blue-50 text-xs font-medium transition-colors flex items-center gap-2 min-h-[44px] justify-center w-full"
                        >
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                          </svg>
                          <span>Detail</span>
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          
          {totalPages > 1 && (
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              totalItems={totalItems}
              itemsPerPage={15}
              onPageChange={setCurrentPage}
            />
          )}
        </div>
      )}

      {selectedStaff && (
        <CapsterTransactionDetailsModal
          staff={selectedStaff}
          dateFrom={dateFrom}
          dateTo={dateTo}
          onClose={() => setSelectedStaff(null)}
        />
      )}
    </div>
  );
}
