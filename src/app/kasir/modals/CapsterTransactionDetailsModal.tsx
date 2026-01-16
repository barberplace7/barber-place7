'use client';
import { useQuery } from '@tanstack/react-query';

interface CapsterTransactionDetailsModalProps {
  staff: any;
  dateFrom: string;
  dateTo: string;
  onClose: () => void;
}

export default function CapsterTransactionDetailsModal({ staff, dateFrom, dateTo, onClose }: CapsterTransactionDetailsModalProps) {
  const { data: transactions = [], isLoading } = useQuery({
    queryKey: ['kasir', 'capster-transaction-details', staff.capsterId, dateFrom, dateTo],
    queryFn: async () => {
      const res = await fetch(`/api/kasir/capster-transaction-details?staffId=${staff.capsterId}&dateFrom=${dateFrom}&dateTo=${dateTo}`);
      if (!res.ok) return [];
      return res.json();
    },
    enabled: !!staff.capsterId,
  });

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-2 sm:p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[95vh] overflow-y-auto">
        <div className="px-3 sm:px-6 py-4 border-b border-gray-200">
          <div className="flex justify-between items-center">
            <h3 className="text-lg sm:text-xl font-bold text-black">Detail Transaksi Capster</h3>
            <button 
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 text-2xl w-10 h-10 flex items-center justify-center min-h-[44px] min-w-[44px]"
            >
              ×
            </button>
          </div>
        </div>

        <div className="px-3 sm:px-6 py-4 sm:py-6">
          <div className="mb-6 p-4 bg-gray-50 rounded-lg border border-gray-200">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Nama:</span>
                <span className="font-bold text-black">{staff.capsterName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Cabang:</span>
                <span className="font-medium text-black">{staff.branchName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Periode:</span>
                <span className="font-medium text-black">
                  {new Date(dateFrom).toLocaleDateString('id-ID')} - {new Date(dateTo).toLocaleDateString('id-ID')}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Total Transaksi:</span>
                <span className="font-bold text-blue-600">
                  {(staff.serviceCount || 0) + (staff.productCount || 0)} transaksi
                </span>
              </div>
            </div>
          </div>

          <div className="mb-6">
            <h4 className="font-bold text-black mb-3">Rincian Transaksi</h4>
            {isLoading ? (
              <div className="text-center py-8 text-gray-500">Memuat transaksi...</div>
            ) : transactions.length === 0 ? (
              <div className="text-center py-8 text-gray-500">Tidak ada transaksi ditemukan</div>
            ) : (
              <div className="space-y-4">
                {transactions.filter((t: any) => t.type === 'SERVICE').length > 0 && (
                  <div>
                    <div className="bg-blue-50 px-3 py-2 border border-blue-200 rounded-t-lg">
                      <p className="font-bold text-blue-700 text-sm">LAYANAN</p>
                    </div>
                    <div className="border border-t-0 border-gray-200 rounded-b-lg overflow-hidden">
                      <table className="w-full text-sm">
                        <thead className="bg-gray-50">
                          <tr className="border-b border-gray-200">
                            <th className="py-2 px-3 text-left text-gray-600 font-semibold">Layanan</th>
                            <th className="py-2 px-3 text-center text-gray-600 font-semibold">Jumlah</th>
                            <th className="py-2 px-3 text-right text-gray-600 font-semibold">Total Harga</th>
                          </tr>
                        </thead>
                        <tbody>
                          {transactions
                            .filter((item: any) => item.type === 'SERVICE')
                            .map((item: any, idx: number) => (
                              <tr key={idx} className="border-b border-gray-100 hover:bg-gray-50">
                                <td className="py-2 px-3 text-gray-700">{item.serviceName}</td>
                                <td className="py-2 px-3 text-center text-gray-700">{item.count}x</td>
                                <td className="py-2 px-3 text-right font-bold text-blue-600">
                                  Rp {item.totalPrice.toLocaleString()}
                                </td>
                              </tr>
                            ))}
                          <tr className="bg-blue-50 font-bold">
                            <td className="py-2 px-3 text-gray-700">Subtotal Layanan</td>
                            <td className="py-2 px-3 text-center text-gray-700">
                              {transactions.filter((t: any) => t.type === 'SERVICE').reduce((sum: number, t: any) => sum + t.count, 0)}x
                            </td>
                            <td className="py-2 px-3 text-right text-blue-700">
                              Rp {transactions
                                .filter((t: any) => t.type === 'SERVICE')
                                .reduce((sum: number, t: any) => sum + t.totalPrice, 0)
                                .toLocaleString()}
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {transactions.filter((t: any) => t.type === 'PRODUCT').length > 0 && (
                  <div>
                    <div className="bg-orange-50 px-3 py-2 border border-orange-200 rounded-t-lg">
                      <p className="font-bold text-orange-700 text-sm">PRODUK</p>
                    </div>
                    <div className="border border-t-0 border-gray-200 rounded-b-lg overflow-hidden">
                      <table className="w-full text-sm">
                        <thead className="bg-gray-50">
                          <tr className="border-b border-gray-200">
                            <th className="py-2 px-3 text-left text-gray-600 font-semibold">Produk</th>
                            <th className="py-2 px-3 text-center text-gray-600 font-semibold">Jumlah</th>
                            <th className="py-2 px-3 text-right text-gray-600 font-semibold">Total Harga</th>
                          </tr>
                        </thead>
                        <tbody>
                          {transactions
                            .filter((item: any) => item.type === 'PRODUCT')
                            .map((item: any, idx: number) => (
                              <tr key={idx} className="border-b border-gray-100 hover:bg-gray-50">
                                <td className="py-2 px-3 text-gray-700">{item.serviceName}</td>
                                <td className="py-2 px-3 text-center text-gray-700">{item.count}x</td>
                                <td className="py-2 px-3 text-right font-bold text-orange-600">
                                  Rp {item.totalPrice.toLocaleString()}
                                </td>
                              </tr>
                            ))}
                          <tr className="bg-orange-50 font-bold">
                            <td className="py-2 px-3 text-gray-700">Subtotal Produk</td>
                            <td className="py-2 px-3 text-center text-gray-700">
                              {transactions.filter((t: any) => t.type === 'PRODUCT').reduce((sum: number, t: any) => sum + t.count, 0)}x
                            </td>
                            <td className="py-2 px-3 text-right text-orange-700">
                              Rp {transactions
                                .filter((t: any) => t.type === 'PRODUCT')
                                .reduce((sum: number, t: any) => sum + t.totalPrice, 0)
                                .toLocaleString()}
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
            <div className="flex justify-between items-center">
              <div>
                <p className="text-sm font-bold text-black">TOTAL TRANSAKSI</p>
                <p className="text-xs text-gray-600 mt-1">
                  {transactions.filter((t: any) => t.type === 'SERVICE').reduce((sum: number, t: any) => sum + t.count, 0)} layanan • {' '}
                  {transactions.filter((t: any) => t.type === 'PRODUCT').reduce((sum: number, t: any) => sum + t.count, 0)} produk
                </p>
              </div>
              <p className="text-xl sm:text-2xl font-bold text-black">
                {(staff.serviceCount || 0) + (staff.productCount || 0)} transaksi
              </p>
            </div>
          </div>
        </div>

        <div className="px-3 sm:px-6 py-4 border-t border-gray-200 flex justify-end">
          <button
            onClick={onClose}
            className="px-6 py-3 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors font-medium min-h-[44px]"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
