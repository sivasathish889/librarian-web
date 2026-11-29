import { useState, useEffect, useCallback } from 'react';
import { useDispatch } from 'react-redux';
import { Card } from '../components/ui/Card';
import { useGetIssuedBooksQuery, useExtendDueDateMutation } from '../store/features/apiSlice';
import { addToast } from '../store/features/toastSlice';
import {
  Search,
  BookOpen,
  Clock,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  CalendarPlus,
  X,
} from 'lucide-react';

const LIMIT = 25;

const getDaysOut = (issueDate: string): number => {
  const issued = new Date(issueDate);
  const now = new Date();
  return Math.floor((now.getTime() - issued.getTime()) / (1000 * 60 * 60 * 24));
};

const DaysBadge = ({ days, isOverdue }: { days: number; isOverdue: boolean }) => {
  const color = isOverdue
    ? 'bg-red-100 text-red-700'
    : days > 14
      ? 'bg-amber-100 text-amber-700'
      : 'bg-emerald-100 text-emerald-700';

  return (
    <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-bold ${color}`}>
      {days}d {isOverdue ? '(Overdue)' : ''}
    </span>
  );
};

export const IssuedBooks = () => {
  const dispatch = useDispatch();
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);

  const [extendModalTx, setExtendModalTx] = useState<any | null>(null);
  const [selectedExtraDays, setSelectedExtraDays] = useState<number>(7);
  const [customDate, setCustomDate] = useState<string>('');

  const [extendDueDate, { isLoading: isExtending }] = useExtendDueDateMutation();

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [search]);

  const { data, isLoading, isFetching } = useGetIssuedBooksQuery({
    page,
    limit: LIMIT,
    search: debouncedSearch,
  });

  const transactions = data?.data || [];
  const pagination = data?.pagination || { page: 1, total: 0, totalPages: 1 };
  const stats = data?.stats || { totalIssued: 0, overdueCount: 0, criticalCount: 0 };

  const handlePageChange = useCallback((newPage: number) => {
    setPage(newPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleExtendSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!extendModalTx) return;

    try {
      if (customDate) {
        await extendDueDate({
          transactionId: extendModalTx.id,
          newDueDate: customDate,
        }).unwrap();
      } else {
        await extendDueDate({
          transactionId: extendModalTx.id,
          extraDays: selectedExtraDays,
        }).unwrap();
      }

      dispatch(addToast({ message: 'Due date successfully extended', type: 'success' }));
      setExtendModalTx(null);
      setCustomDate('');
    } catch (err: any) {
      dispatch(addToast({ message: err.data?.message || 'Failed to extend due date', type: 'error' }));
    }
  };

  return (
    <div className="space-y-6 p-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Issued Books</h1>
        <p className="text-sm text-slate-500 mt-1">
          Books currently checked out by students — extend due dates and manage borrowing terms
        </p>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="flex items-center gap-4 !p-4 bg-gradient-to-br from-blue-50 to-white border border-blue-100">
          <div className="w-11 h-11 rounded-xl bg-blue-100 flex items-center justify-center shrink-0">
            <BookOpen className="w-5 h-5 text-blue-600" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">Total Issued</p>
            <p className="text-2xl font-bold text-slate-800">{isLoading ? '—' : stats.totalIssued}</p>
          </div>
        </Card>

        <Card className="flex items-center gap-4 !p-4 bg-gradient-to-br from-amber-50 to-white border border-amber-100">
          <div className="w-11 h-11 rounded-xl bg-amber-100 flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5 text-amber-600" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">Overdue (&gt;14d)</p>
            <p className="text-2xl font-bold text-slate-800">{isLoading ? '—' : stats.overdueCount}</p>
          </div>
        </Card>

        <Card className="flex items-center gap-4 !p-4 bg-gradient-to-br from-red-50 to-white border border-red-100">
          <div className="w-11 h-11 rounded-xl bg-red-100 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5 text-red-600" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">Critical (&gt;30d)</p>
            <p className="text-2xl font-bold text-slate-800">{isLoading ? '—' : stats.criticalCount}</p>
          </div>
        </Card>
      </div>

      {/* Search Bar */}
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by student name, register number, or book…"
            className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400 transition"
          />
        </div>
        {search && (
          <button
            onClick={() => setSearch('')}
            className="px-4 py-2.5 text-sm text-slate-500 border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors"
          >
            Clear
          </button>
        )}
        {isFetching && !isLoading && (
          <span className="text-xs text-slate-400 animate-pulse">Searching…</span>
        )}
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
              <th className="px-4 py-3">Book Code</th>
              <th className="px-4 py-3">Issue Date</th>
              <th className="px-4 py-3">Due Date</th>
              <th className="px-4 py-3 text-center">Days Out</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan={9} className="p-10 text-center">
                  <div className="flex flex-col items-center gap-2 text-slate-400">
                    <BookOpen className="w-8 h-8 animate-pulse" />
                    <span className="text-sm">Loading issued books…</span>
                  </div>
                </td>
              </tr>
            ) : transactions.length === 0 ? (
              <tr>
                <td colSpan={9} className="p-10 text-center text-slate-500 text-sm">
                  {debouncedSearch ? `No issued books matching "${debouncedSearch}"` : 'No books are currently issued.'}
                </td>
              </tr>
            ) : (
              transactions.map((tx: any, idx: number) => {
                const days = getDaysOut(tx.issueDate);
                const dueDateObj = tx.dueDate
                  ? new Date(tx.dueDate)
                  : new Date(new Date(tx.issueDate).getTime() + 30 * 24 * 60 * 60 * 1000);

                const isOverdue = new Date().getTime() > dueDateObj.getTime();

                return (
                  <tr key={tx.id} className="border-b border-slate-100 hover:bg-slate-50/80 transition-colors">
                    <td className="px-4 py-3 text-slate-400 text-sm">{(page - 1) * LIMIT + idx + 1}</td>
                    <td className="px-4 py-3">
                      <div className="truncate">
                        <span className="font-medium text-slate-900">{tx.user?.name}</span>
                        <span className="text-xs text-slate-500 block truncate">{tx.user?.email}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-sm text-slate-600 truncate">
                      {tx.user?.registerNumber || '—'}
                    </td>
                    <td className="px-4 py-3 text-slate-700 font-medium truncate">{tx.book?.title}</td>
                    <td className="px-4 py-3 font-mono text-sm text-slate-500 truncate">
                      {tx.bookCopy?.accessionNo || tx.book?.accessionNumbers?.[0] || '—'}
                    </td>
                    <td className="px-4 py-3 text-sm text-slate-600">
                      {new Date(tx.issueDate).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-sm font-medium text-slate-700">
                      {dueDateObj.toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <DaysBadge days={days} isOverdue={isOverdue} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => {
                          setExtendModalTx(tx);
                          setSelectedExtraDays(7);
                          setCustomDate('');
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 text-blue-700 rounded-lg text-xs font-semibold hover:bg-blue-100 transition-colors"
                      >
                        <CalendarPlus className="w-3.5 h-3.5" /> Extend Due Date
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </Card>

      {/* Pagination */}
      {!isLoading && pagination.totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-slate-500">
            Showing {(page - 1) * LIMIT + 1}–{Math.min(page * LIMIT, pagination.total)} of {pagination.total}
          </p>
          <div className="flex items-center gap-1">
            <button
              onClick={() => handlePageChange(page - 1)}
              disabled={page <= 1}
              className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            {Array.from({ length: Math.min(5, pagination.totalPages) }, (_, i) => {
              let pageNum: number;
              if (pagination.totalPages <= 5) {
                pageNum = i + 1;
              } else if (page <= 3) {
                pageNum = i + 1;
              } else if (page >= pagination.totalPages - 2) {
                pageNum = pagination.totalPages - 4 + i;
              } else {
                pageNum = page - 2 + i;
              }
              return (
                <button
                  key={pageNum}
                  onClick={() => handlePageChange(pageNum)}
                  className={`w-8 h-8 rounded-lg text-sm font-medium transition-colors ${pageNum === page
                      ? 'bg-[#1e3a8a] text-white shadow-sm'
                      : 'text-slate-600 hover:bg-slate-100'
                    }`}
                >
                  {pageNum}
                </button>
              );
            })}
            <button
              onClick={() => handlePageChange(page + 1)}
              disabled={page >= pagination.totalPages}
              className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Extend Due Date Modal */}
      {extendModalTx && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-100">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-bold text-slate-800">Extend Due Date</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Book: <span className="font-semibold text-slate-700">{extendModalTx.book?.title}</span>
                </p>
              </div>
              <button
                onClick={() => setExtendModalTx(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleExtendSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 uppercase mb-2">
                  Quick Extension Options
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[7, 14, 30].map((days) => (
                    <button
                      key={days}
                      type="button"
                      onClick={() => {
                        setSelectedExtraDays(days);
                        setCustomDate('');
                      }}
                      className={`py-2.5 px-3 rounded-xl text-xs font-bold transition-all border ${selectedExtraDays === days && !customDate
                          ? 'bg-blue-900 text-white border-blue-900 shadow-sm'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                    >
                      +{days} Days
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">
                  Or Set Specific Custom Due Date
                </label>
                <input
                  type="date"
                  value={customDate}
                  onChange={(e) => setCustomDate(e.target.value)}
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
                />
              </div>

              <div className="bg-blue-50 p-3 rounded-xl border border-blue-100">
                <p className="text-xs text-blue-800 leading-relaxed">
                  Extending the due date will recalculate or clear any pending overdue fines for this transaction.
                </p>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setExtendModalTx(null)}
                  className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-xl transition-colors font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isExtending}
                  className="px-4 py-2 bg-blue-900 text-white text-sm font-medium rounded-xl hover:bg-blue-800 transition-colors disabled:opacity-50"
                >
                  Confirm Extension
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
