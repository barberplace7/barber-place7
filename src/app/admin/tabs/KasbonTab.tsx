'use client';
import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import AddKasbonModal from '../components/kasbon/AddKasbonModal';
import { Pagination } from '@/components/shared/Pagination';

export default function KasbonTab({ adminData }: any) {
  const queryClient = useQueryClient();
  const [showAddModal, setShowAddModal] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [showStats, setShowStats] = useState(false);
  const [statsPage, setStatsPage] = useState(1);
  const itemsPerPage = 10;
  const statsPerPage = 10;

  const { data: advances = [], isLoading } = useQuery({
    queryKey: ['admin', 'advances'],
    queryFn: async () => {
      const res = await fetch('/api/admin/advances');
      if (!res.ok) throw new Error('Failed to fetch advances');
      return res.json();
    }
  });

  const { data: kasbonStats = [], isLoading: isLoadingStats } = useQuery({
    queryKey: ['admin', 'kasbon-stats'],
    queryFn: async () => {
      const res = await fetch('/api/admin/kasbon-stats');
      if (!res.ok) throw new Error('Failed to fetch kasbon stats');
      return res.json();
    }
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/admin/advances?id=${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'advances'] });
    }
  });

  const addMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await fetch('/api/admin/advance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      if (!res.ok) throw new Error('Failed to add');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'advances'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'kasbon-stats'] });
      setShowAddModal(false);
    }
  });

  const totalOutstanding = advances.reduce((sum: number, adv: any) => sum + adv.remainingAmount, 0);

  // Pagination logic for advances
  const paginatedAdvances = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    return {
      data: advances.slice(startIndex, endIndex),
      totalPages: Math.ceil(advances.length / itemsPerPage),
      totalItems: advances.length
    };
  }, [advances, currentPage]);

  // Pagination logic for statistics
  const paginatedStats = useMemo(() => {
    const startIndex = (statsPage - 1) * statsPerPage;
    const endIndex = startIndex + statsPerPage;
    return {
      data: kasbonStats.slice(startIndex, endIndex),
      totalPages: Math.ceil(kasbonStats.length / statsPerPage),
      totalItems: kasbonStats.length
    };
  }, [kasbonStats, statsPage]);

  return (
    <div>
      {showAddModal && (
        <AddKasbonModal
          onClose={() => setShowAddModal(false)}
          onSubmit={(data) => addMutation.mutate(data)}
          isSubmitting={addMutation.isPending}
          capsters={adminData.capsterList}
          kasirList={adminData.kasirList}
          cabangList={adminData.cabangList}
        />
      )}

      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mb-6 gap-4">
        <div>
          <h2 className="text-xl font-bold text-black">Kasbon Management</h2>
          <p className="text-gray-600 text-sm">
            Menampilkan {paginatedAdvances.data.length} dari {paginatedAdvances.totalItems} kasbon
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setShowStats(!showStats)}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2 min-h-[44px] justify-center"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
            <span className="hidden sm:inline">{showStats ? 'Sembunyikan' : 'Statistik'}</span>
          </button>
          <button
            onClick={() => setShowAddModal(true)}
            className="bg-orange-600 text-white px-4 py-2 rounded-lg hover:bg-orange-700 transition-colors flex items-center gap-2 min-h-[44px] justify-center"
          >
            <span className="text-xl">+</span>
            <span className="hidden sm:inline">Tambah Kasbon</span>
            <span className="sm:hidden">Tambah</span>
          </button>
        </div>
      </div>

      <div className="mb-6 p-6 bg-orange-50 rounded-lg border border-orange-200">
        <h3 className="font-bold text-black mb-2">Total Outstanding Kasbon</h3>
        <div className="text-3xl font-bold text-orange-600">
          Rp {totalOutstanding.toLocaleString()}
        </div>
        <div className="text-sm text-gray-600 mt-1">{advances.length} kasbon aktif</div>
      </div>

      {/* Kasbon Statistics per Staff */}
      {showStats && (
        <div className="mb-6 bg-white rounded-lg border border-gray-200 overflow-hidden">
          <div className="bg-blue-50 px-4 py-3 border-b border-gray-200 flex justify-between items-center">
            <h3 className="font-bold text-blue-800">Statistik Kasbon per Staff</h3>
            <p className="text-sm text-blue-600">
              {paginatedStats.data.length} dari {paginatedStats.totalItems} staff
            </p>
          </div>
          {isLoadingStats ? (
            <div className="p-6 text-center text-gray-500">Loading statistik...</div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-1/4">Staff</th>
                      <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider w-1/6">Jumlah Kasbon</th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider w-1/4">Total Kasbon</th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider w-1/4">Sudah Dibayar</th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider w-1/4">Sisa Hutang</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {paginatedStats.totalItems === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-6 py-8 text-center text-gray-500">Tidak ada data kasbon</td>
                      </tr>
                    ) : (
                      paginatedStats.data.map((stat: any) => (
                        <tr key={stat.staffId} className="hover:bg-gray-50">
                          <td className="px-6 py-4 text-sm">
                            <div className="font-bold text-black">{stat.staffName}</div>
                            <div className="mt-1">
                              <span className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${
                                stat.staffRole === 'CAPSTER' ? 'bg-blue-100 text-blue-800' : 'bg-green-100 text-green-800'
                              }`}>
                                {stat.staffRole}
                              </span>
                            </div>
                          </td>
                          <td className="px-6 py-4 text-sm text-center">
                            <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-bold bg-blue-100 text-blue-800">
                              {stat.totalKasbon}x
                            </span>
                          </td>
                          <td className="px-6 py-4 text-sm text-right">
                            <span className="font-bold text-black">Rp {stat.totalAmount.toLocaleString()}</span>
                          </td>
                          <td className="px-6 py-4 text-sm text-right">
                            <span className="font-bold text-green-600">Rp {stat.paidAmount.toLocaleString()}</span>
                          </td>
                          <td className="px-6 py-4 text-sm text-right">
                            <span className={`font-bold ${
                              stat.remainingAmount === 0 ? 'text-green-600' : 'text-red-600'
                            }`}>
                              Rp {stat.remainingAmount.toLocaleString()}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
              
              {/* Statistics Pagination */}
              {paginatedStats.totalPages > 1 && (
                <div className="px-4 py-3 border-t border-gray-200 bg-gray-50">
                  <Pagination
                    currentPage={statsPage}
                    totalPages={paginatedStats.totalPages}
                    totalItems={paginatedStats.totalItems}
                    itemsPerPage={statsPerPage}
                    onPageChange={setStatsPage}
                  />
                </div>
              )}
            </>
          )}
        </div>
      )}

      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <div className="text-center">
            <div className="w-16 h-16 border-4 border-gray-300 border-t-orange-600 rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-gray-600 font-medium">Loading kasbon data...</p>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50 sticky top-0">
                <tr>
                  <th className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Staff</th>
                  <th className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider hidden sm:table-cell">Role</th>
                  <th className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Kasbon</th>
                  <th className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider hidden md:table-cell">Tanggal</th>
                  <th className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider hidden lg:table-cell">Catatan</th>
                </tr>
              </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {paginatedAdvances.totalItems === 0 ? (
                <tr>
                  <td colSpan={5} className="px-3 sm:px-6 py-12 text-center text-gray-500">
                    Tidak ada kasbon aktif
                  </td>
                </tr>
              ) : (
                paginatedAdvances.data.map((advance: any) => (
                  <tr key={advance.id} className="hover:bg-gray-50">
                    <td className="px-3 sm:px-6 py-4 text-sm">
                      <div className="font-bold text-black">{advance.staffName}</div>
                      <div className="sm:hidden mt-1">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                          advance.staffRole === 'CAPSTER' ? 'bg-blue-100 text-blue-800' : 'bg-green-100 text-green-800'
                        }`}>
                          {advance.staffRole}
                        </span>
                      </div>
                      <div className="md:hidden text-xs text-gray-500 mt-1">
                        {new Date(advance.createdAt).toLocaleDateString('id-ID')} • {advance.givenByName}
                      </div>
                    </td>
                    <td className="px-3 sm:px-6 py-4 text-sm hidden sm:table-cell">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        advance.staffRole === 'CAPSTER' ? 'bg-blue-100 text-blue-800' : 'bg-green-100 text-green-800'
                      }`}>
                        {advance.staffRole}
                      </span>
                    </td>
                    <td className="px-3 sm:px-6 py-4 text-sm">
                      <div className="text-gray-700 font-medium">
                        Total: Rp {advance.amount.toLocaleString()}
                      </div>
                      <div className={`text-sm font-bold mt-1 ${
                        advance.remainingAmount === 0 ? 'text-green-600' : 'text-orange-600'
                      }`}>
                        Sisa: Rp {advance.remainingAmount.toLocaleString()}
                      </div>
                    </td>
                    <td className="px-3 sm:px-6 py-4 text-sm text-gray-500 hidden md:table-cell">
                      <div>{new Date(advance.createdAt).toLocaleDateString('id-ID')}</div>
                      <div className="text-xs mt-1">{advance.givenByName}</div>
                    </td>
                    <td className="px-3 sm:px-6 py-4 text-sm text-gray-500 hidden lg:table-cell">
                      <div className="max-w-xs truncate">{advance.note || '-'}</div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        
        {/* Pagination */}
        {paginatedAdvances.totalPages > 1 && (
          <div className="px-3 sm:px-6 py-4 border-t border-gray-200 bg-gray-50">
            <Pagination
              currentPage={currentPage}
              totalPages={paginatedAdvances.totalPages}
              totalItems={paginatedAdvances.totalItems}
              itemsPerPage={itemsPerPage}
              onPageChange={setCurrentPage}
            />
          </div>
        )}
      </div>
      )}
    </div>
  );
}
