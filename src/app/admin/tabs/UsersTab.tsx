'use client';
import { useState, useMemo } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import CapsterManager from '../components/users/CapsterManager';
import KasirManager from '../components/users/KasirManager';

type DeleteConfirm = { show: boolean; type: 'capster' | 'kasir' | 'branch'; id: string; name: string };
type ToggleConfirm = { show: boolean; type: 'capster' | 'kasir'; id: string; name: string; currentStatus: boolean };

const EMPTY_DELETE: DeleteConfirm = { show: false, type: 'capster', id: '', name: '' };
const EMPTY_TOGGLE: ToggleConfirm = { show: false, type: 'capster', id: '', name: '', currentStatus: true };

export default function UsersTab({ activeTab, adminData }: any) {
  const queryClient = useQueryClient();
  const [showCapsterForm, setShowCapsterForm] = useState(false);
  const [showKasirForm, setShowKasirForm] = useState(false);
  const [showBranchForm, setShowBranchForm] = useState(false);
  const [newCapster, setNewCapster] = useState<{ name: string; phone: string; cabangIds: string[] }>({ name: '', phone: '', cabangIds: [] });
  const [newKasir, setNewKasir] = useState({ name: '', phone: '' });
  const [newBranch, setNewBranch] = useState({ cabangId: '', username: '', password: '' });
  const [deleteConfirm, setDeleteConfirm] = useState<DeleteConfirm>(EMPTY_DELETE);
  const [toggleConfirm, setToggleConfirm] = useState<ToggleConfirm>(EMPTY_TOGGLE);
  const [branchPage, setBranchPage] = useState(1);
  const itemsPerPage = 15;

  const paginatedBranches = useMemo(() => {
    const branches = adminData.branchList || [];
    const startIndex = (branchPage - 1) * itemsPerPage;
    return {
      data: branches.slice(startIndex, startIndex + itemsPerPage),
      totalPages: Math.ceil(branches.length / itemsPerPage),
      totalItems: branches.length
    };
  }, [adminData.branchList, branchPage]);

  const addCapsterMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await fetch('/api/admin/capster', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
      if (!res.ok) throw new Error('Failed');
      return res.json();
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['admin', 'capster'] }); setShowCapsterForm(false); setNewCapster({ name: '', phone: '', cabangIds: [] }); }
  });

  const updateCapsterMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await fetch('/api/admin/capster', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
      if (!res.ok) throw new Error('Failed');
      return res.json();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin', 'capster'] })
  });

  const deleteCapsterMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/admin/capster?id=${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed');
      return res.json();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin', 'capster'] })
  });

  const toggleCapsterMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) => {
      const res = await fetch('/api/admin/capster', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, isActive }) });
      if (!res.ok) throw new Error('Failed');
      return res.json();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin', 'capster'] })
  });

  const addKasirMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await fetch('/api/admin/kasir', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
      if (!res.ok) throw new Error('Failed');
      return res.json();
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['admin', 'kasir'] }); setShowKasirForm(false); setNewKasir({ name: '', phone: '' }); }
  });

  const deleteKasirMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/admin/kasir?id=${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed');
      return res.json();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin', 'kasir'] })
  });

  const toggleKasirMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) => {
      const res = await fetch('/api/admin/kasir', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, isActive }) });
      if (!res.ok) throw new Error('Failed');
      return res.json();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin', 'kasir'] })
  });

  const addBranchMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await fetch('/api/admin/branch-logins', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
      if (!res.ok) { const err = await res.json(); throw new Error(err.error || 'Failed'); }
      return res.json();
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['admin', 'branch-logins'] }); setShowBranchForm(false); setNewBranch({ cabangId: '', username: '', password: '' }); }
  });

  const deleteBranchMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/admin/branch-logins?id=${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed');
      return res.json();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin', 'branch-logins'] })
  });

  const handleDeleteConfirm = () => {
    if (deleteConfirm.type === 'capster') deleteCapsterMutation.mutate(deleteConfirm.id);
    else if (deleteConfirm.type === 'kasir') deleteKasirMutation.mutate(deleteConfirm.id);
    else deleteBranchMutation.mutate(deleteConfirm.id);
    setDeleteConfirm(EMPTY_DELETE);
  };

  const handleToggleConfirm = () => {
    if (toggleConfirm.type === 'capster') {
      toggleCapsterMutation.mutate({ id: toggleConfirm.id, isActive: !toggleConfirm.currentStatus });
    } else {
      toggleKasirMutation.mutate({ id: toggleConfirm.id, isActive: !toggleConfirm.currentStatus });
    }
    setToggleConfirm(EMPTY_TOGGLE);
  };

  const typeLabel = { capster: 'Capster', kasir: 'Kasir', branch: 'Login Cabang' };

  const renderModals = () => (
    <>
      {deleteConfirm.show && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setDeleteConfirm(EMPTY_DELETE)} />
          <div className="relative bg-white rounded-xl p-6 max-w-sm w-full mx-4 shadow-2xl">
            <div className="text-center">
              <div className="w-16 h-16 mx-auto mb-4 bg-red-100 rounded-full flex items-center justify-center">
                <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Hapus {typeLabel[deleteConfirm.type]}</h3>
              <p className="text-gray-600 mb-6">Apakah Anda yakin ingin menghapus "{deleteConfirm.name}"? Tindakan ini tidak dapat dibatalkan.</p>
              <div className="flex gap-3">
                <button onClick={() => setDeleteConfirm(EMPTY_DELETE)} className="flex-1 bg-gray-200 text-gray-800 py-2.5 px-4 rounded-lg font-medium hover:bg-gray-300 transition-colors">Batal</button>
                <button onClick={handleDeleteConfirm} className="flex-1 bg-red-600 text-white py-2.5 px-4 rounded-lg font-medium hover:bg-red-700 transition-colors">Hapus</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {toggleConfirm.show && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setToggleConfirm(EMPTY_TOGGLE)} />
          <div className="relative bg-white rounded-xl p-6 max-w-sm w-full mx-4 shadow-2xl">
            <div className="text-center">
              <div className={`w-16 h-16 mx-auto mb-4 rounded-full flex items-center justify-center ${toggleConfirm.currentStatus ? 'bg-orange-100' : 'bg-green-100'}`}>
                <svg className={`w-8 h-8 ${toggleConfirm.currentStatus ? 'text-orange-600' : 'text-green-600'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  {toggleConfirm.currentStatus ? (
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
                  ) : (
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  )}
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                {toggleConfirm.currentStatus ? 'Nonaktifkan' : 'Aktifkan'} {typeLabel[toggleConfirm.type]}
              </h3>
              <p className="text-gray-600 mb-6">
                {toggleConfirm.currentStatus
                  ? `Nonaktifkan "${toggleConfirm.name}"? ${typeLabel[toggleConfirm.type]} ini tidak akan muncul di kasir.`
                  : `Aktifkan kembali "${toggleConfirm.name}"? ${typeLabel[toggleConfirm.type]} ini akan muncul di kasir.`}
              </p>
              <div className="flex gap-3">
                <button onClick={() => setToggleConfirm(EMPTY_TOGGLE)} className="flex-1 bg-gray-200 text-gray-800 py-2.5 px-4 rounded-lg font-medium hover:bg-gray-300 transition-colors">Batal</button>
                <button
                  onClick={handleToggleConfirm}
                  className={`flex-1 text-white py-2.5 px-4 rounded-lg font-medium transition-colors ${toggleConfirm.currentStatus ? 'bg-orange-600 hover:bg-orange-700' : 'bg-green-600 hover:bg-green-700'}`}
                >
                  {toggleConfirm.currentStatus ? 'Nonaktifkan' : 'Aktifkan'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );

  if (activeTab === 'capster') {
    return (
      <>
        <CapsterManager
          capsterList={adminData.capsterList}
          cabangList={adminData.cabangList || []}
          showCapsterForm={showCapsterForm}
          setShowCapsterForm={setShowCapsterForm}
          newCapster={newCapster}
          setNewCapster={setNewCapster}
          handleAddCapster={() => addCapsterMutation.mutate(newCapster)}
          handleUpdateCapster={(data: any) => updateCapsterMutation.mutate(data)}
          handleDeleteCapster={(id) => {
            const capster = adminData.capsterList.find((c: any) => c.id === id);
            setDeleteConfirm({ show: true, type: 'capster', id, name: capster?.name || 'capster' });
          }}
          handleToggleCapster={(id, currentStatus) => {
            const capster = adminData.capsterList.find((c: any) => c.id === id);
            setToggleConfirm({ show: true, type: 'capster', id, name: capster?.name || 'capster', currentStatus });
          }}
        />
        {renderModals()}
      </>
    );
  }

  if (activeTab === 'kasir') {
    return (
      <>
        <KasirManager
          kasirList={adminData.kasirList}
          showKasirForm={showKasirForm}
          setShowKasirForm={setShowKasirForm}
          newKasir={newKasir}
          setNewKasir={setNewKasir}
          handleAddKasir={() => addKasirMutation.mutate(newKasir)}
          handleDeleteKasir={(id) => {
            const kasir = adminData.kasirList.find((k: any) => k.id === id);
            setDeleteConfirm({ show: true, type: 'kasir', id, name: kasir?.name || 'kasir' });
          }}
          handleToggleKasir={(id, currentStatus) => {
            const kasir = adminData.kasirList.find((k: any) => k.id === id);
            setToggleConfirm({ show: true, type: 'kasir', id, name: kasir?.name || 'kasir', currentStatus });
          }}
        />
        {renderModals()}
      </>
    );
  }

  if (activeTab === 'branch-users') {
    return (
      <div>
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mb-6 gap-4">
          <div>
            <h2 className="text-xl font-bold text-black">Akun Login Cabang</h2>
            <p className="text-sm text-gray-600 mt-1">Menampilkan {paginatedBranches.data.length} dari {paginatedBranches.totalItems} akun</p>
          </div>
          <button onClick={() => setShowBranchForm(true)} className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2 min-h-[44px] justify-center">
            <span className="text-xl">+</span>
            <span className="hidden sm:inline">Tambah Login Cabang</span>
            <span className="sm:hidden">Tambah</span>
          </button>
        </div>

        {showBranchForm && (
          <div className="bg-white p-6 rounded-lg border border-gray-200 mb-6">
            <h3 className="text-lg font-semibold mb-4 text-black">Buat Akun Login Cabang</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Pilih Cabang</label>
                <select value={newBranch.cabangId} onChange={(e) => setNewBranch({ ...newBranch, cabangId: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-black">
                  <option value="">-- Pilih Cabang --</option>
                  {adminData.cabangList.map((cabang: any) => (<option key={cabang.id} value={cabang.id}>{cabang.name}</option>))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nama Pengguna</label>
                <input type="text" value={newBranch.username} onChange={(e) => setNewBranch({ ...newBranch, username: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-black" placeholder="Masukkan nama pengguna" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Kata Sandi</label>
                <input type="password" value={newBranch.password} onChange={(e) => setNewBranch({ ...newBranch, password: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-black" placeholder="Masukkan kata sandi" />
              </div>
              <div className="flex gap-2">
                <button onClick={() => addBranchMutation.mutate(newBranch)} disabled={!newBranch.cabangId || !newBranch.username || !newBranch.password || addBranchMutation.isPending} className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50">
                  {addBranchMutation.isPending ? 'Membuat...' : 'Buat Akun'}
                </button>
                <button onClick={() => { setShowBranchForm(false); setNewBranch({ cabangId: '', username: '', password: '' }); }} className="bg-gray-300 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-400 transition-colors">Batal</button>
              </div>
            </div>
          </div>
        )}

        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50 sticky top-0">
                <tr>
                  <th className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Cabang</th>
                  <th className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider hidden sm:table-cell">Username</th>
                  <th className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider hidden md:table-cell">Dibuat</th>
                  <th className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Aksi</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {paginatedBranches.totalItems === 0 ? (
                  <tr><td colSpan={4} className="px-3 sm:px-6 py-12 text-center text-gray-500">Belum ada akun login.</td></tr>
                ) : (
                  paginatedBranches.data.map((branch: any) => (
                    <tr key={branch.id} className="hover:bg-gray-50">
                      <td className="px-3 sm:px-6 py-4 text-sm">
                        <div className="font-bold text-black">{branch.branchName}</div>
                        <div className="sm:hidden text-xs text-gray-500 mt-1">{branch.username} • {new Date(branch.createdAt).toLocaleDateString()}</div>
                      </td>
                      <td className="px-3 sm:px-6 py-4 whitespace-nowrap text-sm text-gray-500 hidden sm:table-cell">{branch.username}</td>
                      <td className="px-3 sm:px-6 py-4 whitespace-nowrap text-sm text-gray-500 hidden md:table-cell">{new Date(branch.createdAt).toLocaleDateString()}</td>
                      <td className="px-3 sm:px-6 py-4 whitespace-nowrap text-sm">
                        <button onClick={() => setDeleteConfirm({ show: true, type: 'branch', id: branch.id, name: branch.branchName })} disabled={deleteBranchMutation.isPending} className="text-red-600 hover:text-red-800 disabled:opacity-50 p-2 min-h-[44px] min-w-[44px] flex items-center justify-center">
                          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {paginatedBranches.totalPages > 1 && (
            <div className="px-3 sm:px-6 py-4 border-t border-gray-200 bg-gray-50">
              <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
                <div className="text-sm text-gray-700">Halaman {branchPage} dari {paginatedBranches.totalPages}</div>
                <div className="flex gap-2">
                  <button onClick={() => setBranchPage(prev => Math.max(prev - 1, 1))} disabled={branchPage === 1} className="px-3 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed min-h-[44px]">Sebelumnya</button>
                  <button onClick={() => setBranchPage(prev => Math.min(prev + 1, paginatedBranches.totalPages))} disabled={branchPage === paginatedBranches.totalPages} className="px-3 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed min-h-[44px]">Selanjutnya</button>
                </div>
              </div>
            </div>
          )}
        </div>

        {renderModals()}
      </div>
    );
  }

  return <div>Tab tidak ditemukan</div>;
}
