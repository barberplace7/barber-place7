'use client';
import { useState, useMemo } from 'react';

interface Capster {
  id: string;
  name: string;
  phone: string | null;
  isActive: boolean;
  branchAssignments?: { cabangId: string }[];
}

interface CapsterManagerProps {
  capsterList: Capster[];
  cabangList: any[];
  showCapsterForm: boolean;
  setShowCapsterForm: (show: boolean) => void;
  newCapster: { name: string; phone: string; cabangIds: string[] };
  setNewCapster: (capster: { name: string; phone: string; cabangIds: string[] }) => void;
  handleAddCapster: () => void;
  handleUpdateCapster: (data: { id: string; name?: string; phone?: string; cabangIds?: string[] }) => void;
  handleDeleteCapster: (id: string) => void;
  handleToggleCapster: (id: string, isActive: boolean) => void;
}

export default function CapsterManager({
  capsterList,
  cabangList = [],
  showCapsterForm,
  setShowCapsterForm,
  newCapster,
  setNewCapster,
  handleAddCapster,
  handleUpdateCapster,
  handleDeleteCapster,
  handleToggleCapster
}: CapsterManagerProps) {
  const [currentPage, setCurrentPage] = useState(1);
  const [editingCapster, setEditingCapster] = useState<{ id: string; name: string; phone: string; cabangIds: string[] } | null>(null);
  const itemsPerPage = 15;

  // Pagination logic
  const paginatedCapsters = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    return {
      data: capsterList.slice(startIndex, endIndex),
      totalPages: Math.ceil(capsterList.length / itemsPerPage),
      totalItems: capsterList.length
    };
  }, [capsterList, currentPage]);

  const toggleBranchSelection = (cabangId: string, currentIds: string[] = [], onChange: (updated: string[]) => void) => {
    if (currentIds.includes(cabangId)) {
      onChange(currentIds.filter(id => id !== cabangId));
    } else {
      onChange([...currentIds, cabangId]);
    }
  };

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mb-6 gap-4">
        <div>
          <h2 className="text-xl font-bold text-black">Kelola Capster</h2>
          <p className="text-gray-600 text-sm">
            Menampilkan {paginatedCapsters.data.length} dari {paginatedCapsters.totalItems} capster (penugasan multi-cabang)
          </p>
        </div>
        <button 
          onClick={() => {
            // Default select all branches for convenience
            setNewCapster({
              name: '',
              phone: '',
              cabangIds: cabangList.map(c => c.id)
            });
            setShowCapsterForm(true);
          }}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2 min-h-[44px] justify-center"
        >
          <span className="text-xl">+</span>
          <span className="hidden sm:inline">Tambah Capster Baru</span>
          <span className="sm:hidden">Tambah</span>
        </button>
      </div>
      
      {showCapsterForm && (
        <div className="mb-6 p-4 bg-gray-50 rounded-lg border">
          <h3 className="font-bold text-black mb-4">Tambah Capster Baru</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-black mb-1">Nama Lengkap *</label>
              <input
                type="text"
                placeholder="Masukkan nama capster"
                value={newCapster.name}
                onChange={(e) => setNewCapster({...newCapster, name: e.target.value})}
                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:border-blue-500 focus:outline-none bg-white text-black"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-black mb-1">Nomor Telepon</label>
              <input
                type="text"
                placeholder="Masukkan nomor telepon"
                value={newCapster.phone}
                onChange={(e) => setNewCapster({...newCapster, phone: e.target.value})}
                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:border-blue-500 focus:outline-none bg-white text-black"
              />
            </div>
          </div>

          {/* Penugasan Cabang */}
          <div className="mt-4">
            <label className="block text-sm font-bold text-black mb-2">Penugasan Cabang (Pilih cabang aktif):</label>
            <div className="flex flex-wrap gap-2">
              {cabangList.map((cabang: any) => {
                const isChecked = (newCapster.cabangIds || []).includes(cabang.id);
                return (
                  <label
                    key={cabang.id}
                    onClick={() => toggleBranchSelection(cabang.id, newCapster.cabangIds, (ids) => setNewCapster({...newCapster, cabangIds: ids}))}
                    className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-sm font-medium cursor-pointer transition-colors ${
                      isChecked 
                        ? 'bg-blue-50 border-blue-500 text-blue-900' 
                        : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      readOnly
                      className="w-4 h-4 text-blue-600 rounded"
                    />
                    <span>{cabang.name}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="mt-6 flex gap-2">
            <button 
              onClick={handleAddCapster}
              disabled={!newCapster.name}
              className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700 transition-colors disabled:opacity-50"
            >
              Simpan Capster
            </button>
            <button 
              onClick={() => { setShowCapsterForm(false); setNewCapster({ name: '', phone: '', cabangIds: [] }); }}
              className="bg-gray-500 text-white px-4 py-2 rounded-md hover:bg-gray-600 transition-colors"
            >
              Batal
            </button>
          </div>
        </div>
      )}
      
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50 sticky top-0">
              <tr>
                <th className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Nama & Penugasan</th>
                <th className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider hidden sm:table-cell">Telepon</th>
                <th className="px-3 sm:px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-3 sm:px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Aksi</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {paginatedCapsters.totalItems === 0 ? (
                <tr>
                  <td colSpan={4} className="px-3 sm:px-6 py-12 text-center text-gray-500">
                    Belum ada capster. Tambahkan capster pertama untuk memulai.
                  </td>
                </tr>
              ) : (
                paginatedCapsters.data.map((capster) => {
                  const assignedBranchIds = (capster.branchAssignments || []).map(ba => ba.cabangId);
                  return (
                    <tr key={capster.id} className="hover:bg-gray-50">
                      <td className="px-3 sm:px-6 py-4 text-sm">
                        <div className="font-bold text-black">{capster.name}</div>
                        <div className="sm:hidden text-xs text-gray-500 mt-1">{capster.phone || 'Tidak ada telepon'}</div>
                        
                        {/* Badges Cabang */}
                        <div className="flex flex-wrap gap-1 mt-2">
                          {assignedBranchIds.length === 0 ? (
                            <span className="text-[11px] text-gray-400 italic">Belum ditugaskan ke cabang mana pun</span>
                          ) : (
                            assignedBranchIds.map(cid => {
                              const b = cabangList.find(c => c.id === cid);
                              return (
                                <span key={cid} className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-blue-100 text-blue-800">
                                  {b ? b.name : 'Cabang'}
                                </span>
                              );
                            })
                          )}
                        </div>
                      </td>
                      <td className="px-3 sm:px-6 py-4 whitespace-nowrap text-sm text-gray-500 hidden sm:table-cell">{capster.phone || '-'}</td>
                      <td className="px-3 sm:px-6 py-4 whitespace-nowrap text-center">
                        <button
                          onClick={() => handleToggleCapster(capster.id, capster.isActive)}
                          className={`inline-flex items-center px-3 py-1.5 rounded-full text-xs font-semibold transition-all min-h-[36px] ${
                            capster.isActive 
                              ? 'bg-green-100 text-green-800 hover:bg-green-200' 
                              : 'bg-gray-100 text-gray-800 hover:bg-gray-200'
                          }`}
                        >
                          {capster.isActive ? '✓ Aktif' : '✕ Nonaktif'}
                        </button>
                      </td>
                      <td className="px-3 sm:px-6 py-4 whitespace-nowrap text-sm font-medium text-center">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => {
                              setEditingCapster({
                                id: capster.id,
                                name: capster.name,
                                phone: capster.phone || '',
                                cabangIds: assignedBranchIds
                              });
                            }}
                            className="text-blue-600 hover:text-blue-800 p-2 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg hover:bg-blue-50"
                            title="Edit Cabang / Info"
                          >
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                            </svg>
                          </button>
                          <button 
                            onClick={() => handleDeleteCapster(capster.id)}
                            className="text-red-600 hover:text-red-800 p-2 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg hover:bg-red-50"
                            title="Hapus Capster"
                          >
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        
        {/* Pagination */}
        {paginatedCapsters.totalPages > 1 && (
          <div className="px-3 sm:px-6 py-4 border-t border-gray-200 bg-gray-50">
            <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
              <div className="text-sm text-gray-700">
                Halaman {currentPage} dari {paginatedCapsters.totalPages}
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                  disabled={currentPage === 1}
                  className="px-3 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed min-h-[44px]"
                >
                  Sebelumnya
                </button>
                <button
                  onClick={() => setCurrentPage(prev => Math.min(prev + 1, paginatedCapsters.totalPages))}
                  disabled={currentPage === paginatedCapsters.totalPages}
                  className="px-3 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed min-h-[44px]"
                >
                  Selanjutnya
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Modal Edit Capster & Penugasan Cabang */}
      {editingCapster && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setEditingCapster(null)} />
          <div className="relative bg-white rounded-xl p-6 max-w-lg w-full mx-4 shadow-2xl">
            <h3 className="text-lg font-bold text-gray-900 mb-4">Edit Capster & Penugasan Cabang</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nama Lengkap</label>
                <input
                  type="text"
                  value={editingCapster.name}
                  onChange={(e) => setEditingCapster({ ...editingCapster, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-black focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nomor Telepon</label>
                <input
                  type="text"
                  value={editingCapster.phone}
                  onChange={(e) => setEditingCapster({ ...editingCapster, phone: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-black focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-gray-800 mb-2">Penugasan Cabang:</label>
                <p className="text-xs text-gray-500 mb-2">Centang cabang tempat capster ini aktif bertugas.</p>
                <div className="space-y-2 max-h-48 overflow-y-auto border border-gray-200 rounded-lg p-3">
                  {cabangList.map((cabang: any) => {
                    const isChecked = editingCapster.cabangIds.includes(cabang.id);
                    return (
                      <label
                        key={cabang.id}
                        onClick={() => toggleBranchSelection(cabang.id, editingCapster.cabangIds, (ids) => setEditingCapster({ ...editingCapster, cabangIds: ids }))}
                        className={`flex items-center gap-3 p-2 rounded-lg cursor-pointer transition-colors ${
                          isChecked ? 'bg-blue-50 text-blue-900 font-medium' : 'hover:bg-gray-50 text-gray-700'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          readOnly
                          className="w-4 h-4 text-blue-600 rounded"
                        />
                        <span>{cabang.name}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setEditingCapster(null)}
                className="flex-1 bg-gray-200 text-gray-800 py-2.5 px-4 rounded-lg font-medium hover:bg-gray-300 transition-colors"
              >
                Batal
              </button>
              <button
                onClick={() => {
                  handleUpdateCapster(editingCapster);
                  setEditingCapster(null);
                }}
                disabled={!editingCapster.name}
                className="flex-1 bg-blue-600 text-white py-2.5 px-4 rounded-lg font-medium hover:bg-blue-700 transition-colors disabled:opacity-50"
              >
                Simpan Perubahan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}