import { useState } from 'react';
import { Card } from '../components/ui/Card';
import {
  useGetFinesQuery,
  usePayFineMutation,
  useWaiveFineMutation,
  useUpdateFineConfigMutation,
} from '../store/features/apiSlice';
import { showToast } from '../components/ui/Toast';
import {
  Search,
  IndianRupee,
  AlertCircle,
  CheckCircle,
  Settings,
  Trash2,
  CheckCheck,
  X,
} from 'lucide-react';

export const Fines = () => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'UNPAID' | 'PAID'>('ALL');
  const [isConfigModalOpen, setIsConfigModalOpen] = useState(false);
  const [newRate, setNewRate] = useState('');

  const { data, isLoading } = useGetFinesQuery();
  const [payFine, { isLoading: isPaying }] = usePayFineMutation();
  const [waiveFine, { isLoading: isWaiving }] = useWaiveFineMutation();
  const [updateFineConfig, { isLoading: isUpdatingRate }] = useUpdateFineConfigMutation();

  const fineRate = data?.fineRatePerDay || 10;
  const finesList = data?.fines || [];

  const filteredFines = finesList.filter((fine: any) => {
    const matchesStatus = statusFilter === 'ALL' || fine.status === statusFilter;
    const studentName = fine.transaction?.user?.name || '';
    const registerNo = fine.transaction?.user?.registerNumber || '';
    const bookTitle = fine.transaction?.book?.title || '';

    const query = search.toLowerCase();
    const matchesSearch =
      !search ||
      studentName.toLowerCase().includes(query) ||
      registerNo.toLowerCase().includes(query) ||
      bookTitle.toLowerCase().includes(query);

    return matchesStatus && matchesSearch;
  });

  const totalUnpaid = finesList
    .filter((f: any) => f.status === 'UNPAID')
    .reduce((sum: number, f: any) => sum + (f.amount || 0), 0);

  const totalPaid = finesList
    .filter((f: any) => f.status === 'PAID')
    .reduce((sum: number, f: any) => sum + (f.amount || 0), 0);

  const handlePay = async (id: number) => {
    try {
      await payFine(id).unwrap();
      showToast('Payment processed successfully', 'success');
    } catch (err: any) {
      showToast(err.data?.message || 'Failed to process payment', 'error');
    }
  };

  const handleWaive = async (id: number) => {
    if (!window.confirm('Are you sure you want to waive/cancel this fine?')) return;
    try {
      await waiveFine(id).unwrap();
      showToast('Fine waived successfully', 'success');
    } catch (err: any) {
      showToast(err.data?.message || 'Failed to waive fine', 'error');
    }
  };

  const handleUpdateConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseFloat(newRate);
    if (isNaN(amount) || amount <= 0) {
      showToast('Please enter a valid fine rate', 'error');
      return;
    }
    try {
      await updateFineConfig({ amount }).unwrap();
      showToast(`Daily fine rate updated to ₹${amount}/day`, 'success');
      setIsConfigModalOpen(false);
      setNewRate('');
    } catch (err: any) {
      showToast(err.data?.message || 'Failed to update fine rate', 'error');
    }
  };

  return (
    <div className="space-y-6 p-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Fines & Penalties Management</h1>
          <p className="text-sm text-slate-500 mt-1">
            Audit student fines, process offline payments, waive penalties, and adjust daily fine rates
          </p>
        </div>
        <button
          onClick={() => {
            setNewRate(String(fineRate));
            setIsConfigModalOpen(true);
          }}
          className="flex items-center gap-2 px-4 py-2.5 bg-blue-900 text-white rounded-xl font-medium text-sm hover:bg-blue-800 transition-colors shadow-sm"
        >
          <Settings className="w-4 h-4" /> Fine Rate Config
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <Card className="flex items-center gap-4 !p-4 bg-gradient-to-br from-blue-50 to-white border border-blue-100">
          <div className="w-11 h-11 rounded-xl bg-blue-100 flex items-center justify-center shrink-0">
            <IndianRupee className="w-5 h-5 text-blue-600" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">Daily Overdue Rate</p>
            <p className="text-2xl font-bold text-slate-800">₹{fineRate}/day</p>
          </div>
        </Card>

        <Card className="flex items-center gap-4 !p-4 bg-gradient-to-br from-amber-50 to-white border border-amber-100">
          <div className="w-11 h-11 rounded-xl bg-amber-100 flex items-center justify-center shrink-0">
            <AlertCircle className="w-5 h-5 text-amber-600" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">Total Unpaid</p>
            <p className="text-2xl font-bold text-amber-600">₹{totalUnpaid}</p>
          </div>
        </Card>

        <Card className="flex items-center gap-4 !p-4 bg-gradient-to-br from-emerald-50 to-white border border-emerald-100">
          <div className="w-11 h-11 rounded-xl bg-emerald-100 flex items-center justify-center shrink-0">
            <CheckCircle className="w-5 h-5 text-emerald-600" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">Total Paid</p>
            <p className="text-2xl font-bold text-emerald-600">₹{totalPaid}</p>
          </div>
        </Card>

        <Card className="flex items-center gap-4 !p-4 bg-gradient-to-br from-slate-50 to-white border border-slate-200">
          <div className="w-11 h-11 rounded-xl bg-slate-100 flex items-center justify-center shrink-0">
            <Settings className="w-5 h-5 text-slate-600" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">Total Records</p>
            <p className="text-2xl font-bold text-slate-800">{finesList.length}</p>
          </div>
        </Card>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search student, register no, or book title…"
            className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400 transition"
          />
        </div>

        <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-xl">
          {(['ALL', 'UNPAID', 'PAID'] as const).map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-colors ${
                statusFilter === st
                  ? 'bg-white text-blue-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <Card className="overflow-x-auto shadow-sm !p-0">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b text-sm font-semibold text-slate-500 bg-slate-50/50">
              <th className="px-4 py-3">#</th>
              <th className="px-4 py-3">Student</th>
              <th className="px-4 py-3">Register No.</th>
              <th className="px-4 py-3">Book Title</th>
              <th className="px-4 py-3">Due Date</th>
              <th className="px-4 py-3">Amount</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan={8} className="p-10 text-center text-slate-400 text-sm">
                  Loading fines & penalties…
                </td>
              </tr>
            ) : filteredFines.length === 0 ? (
              <tr>
                <td colSpan={8} className="p-10 text-center text-slate-500 text-sm">
                  No fine records found matching filters.
                </td>
              </tr>
            ) : (
              filteredFines.map((fine: any, idx: number) => {
                const tx = fine.transaction;
                const dueDateStr = tx?.dueDate
                  ? new Date(tx.dueDate).toLocaleDateString()
                  : tx?.issueDate
                  ? new Date(new Date(tx.issueDate).getTime() + 30 * 24 * 60 * 60 * 1000).toLocaleDateString()
                  : '—';

                return (
                  <tr key={fine.id} className="border-b border-slate-100 hover:bg-slate-50/80 transition-colors">
                    <td className="px-4 py-3 text-slate-400 text-sm">{idx + 1}</td>
                    <td className="px-4 py-3">
                      <div>
                        <span className="font-medium text-slate-900">{tx?.user?.name || 'Unknown Student'}</span>
                        <span className="text-xs text-slate-500 block">{tx?.user?.email}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-sm text-slate-600">
                      {tx?.user?.registerNumber || '—'}
                    </td>
                    <td className="px-4 py-3 text-slate-700 font-medium">{tx?.book?.title || '—'}</td>
                    <td className="px-4 py-3 text-sm text-slate-600">{dueDateStr}</td>
                    <td className="px-4 py-3 font-bold text-slate-800 text-base">₹{fine.amount}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-block px-2.5 py-1 rounded-full text-xs font-bold ${
                          fine.status === 'PAID'
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-red-100 text-red-700'
                        }`}
                      >
                        ● {fine.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {fine.status === 'UNPAID' && (
                          <button
                            onClick={() => handlePay(fine.id)}
                            disabled={isPaying}
                            className="flex items-center gap-1 px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-medium hover:bg-emerald-700 transition-colors disabled:opacity-50"
                          >
                            <CheckCheck className="w-3.5 h-3.5" /> Mark Paid
                          </button>
                        )}
                        <button
                          onClick={() => handleWaive(fine.id)}
                          disabled={isWaiving}
                          className="flex items-center gap-1 px-3 py-1.5 bg-slate-100 text-slate-700 rounded-lg text-xs font-medium hover:bg-red-50 hover:text-red-600 transition-colors disabled:opacity-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Waive
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </Card>

      {/* Fine Rate Config Modal */}
      {isConfigModalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-100">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-800">Configure Daily Fine Rate</h3>
              <button
                onClick={() => setIsConfigModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleUpdateConfig} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">
                  Fine Amount Per Overdue Day (₹)
                </label>
                <input
                  type="number"
                  step="1"
                  value={newRate}
                  onChange={(e) => setNewRate(e.target.value)}
                  placeholder="e.g. 10"
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
                  required
                />
                <p className="text-xs text-slate-500 mt-1">
                  This rate is applied per day for any book kept past 1 month (30 days) from issue date.
                </p>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsConfigModalOpen(false)}
                  className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-xl transition-colors font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUpdatingRate}
                  className="px-4 py-2 bg-blue-900 text-white text-sm font-medium rounded-xl hover:bg-blue-800 transition-colors disabled:opacity-50"
                >
                  Save Rate
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
