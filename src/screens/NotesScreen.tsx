import React, { useState, useRef } from 'react';
import { OrderNote, OrderStatus } from '../types';
import {
  ClipboardList,
  Plus,
  Search,
  X,
  CheckCircle2,
  Clock,
  Trash2,
  Edit3,
  Phone,
  AlertTriangle,
  ArrowLeft,
  Package,
} from 'lucide-react';
import { PriceText } from './DesignSystemScreen';

interface NotesScreenProps {
  orderNotes: OrderNote[];
  draftCount: number;
  onCreateNote: (fromDraft?: boolean) => void;
  onEditNote: (note: OrderNote) => void;
  onToggleStatus: (noteId: string) => void;
  onDeleteNote: (noteId: string) => void;
  onBackToCatalogue: () => void;
}

export const NotesScreen: React.FC<NotesScreenProps> = ({
  orderNotes,
  draftCount,
  onCreateNote,
  onEditNote,
  onToggleStatus,
  onDeleteNote,
  onBackToCatalogue,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | OrderStatus>('ALL');
  const [deletingNote, setDeletingNote] = useState<OrderNote | null>(null);

  // Swipe tracking per card
  const touchStartX = useRef<Record<string, number>>({});
  const [swipeOffset, setSwipeOffset] = useState<Record<string, number>>({});

  const pendingCount = orderNotes.filter((n) => n.status === 'PENDING').length;
  const doneCount = orderNotes.filter((n) => n.status === 'DONE').length;

  const filteredNotes = [...orderNotes]
    .sort((a, b) => b.createdAt - a.createdAt)
    .filter((note) => {
      const matchesStatus = statusFilter === 'ALL' || note.status === statusFilter;
      const q = searchQuery.trim().toLowerCase();
      const matchesCustomer = !q || note.customerName.toLowerCase().includes(q);
      return matchesStatus && matchesCustomer;
    });

  const handleTouchStart = (id: string, clientX: number) => {
    touchStartX.current[id] = clientX;
  };

  const handleTouchMove = (id: string, clientX: number) => {
    const start = touchStartX.current[id];
    if (start === undefined) return;
    const delta = Math.max(-110, Math.min(110, clientX - start));
    setSwipeOffset((prev) => ({ ...prev, [id]: delta }));
  };

  const handleTouchEnd = (note: OrderNote) => {
    const offset = swipeOffset[note.id] ?? 0;
    if (offset > 70) {
      onToggleStatus(note.id);
    } else if (offset < -70) {
      setDeletingNote(note);
    }
    setSwipeOffset((prev) => ({ ...prev, [note.id]: 0 }));
    delete touchStartX.current[note.id];
  };

  return (
    <div className="space-y-6 pb-16 text-slate-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-slate-900 border border-slate-800 p-6 rounded-3xl shadow-xl">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 rounded-2xl bg-[#1E6FEB]/20 border border-[#1E6FEB]/40 flex items-center justify-center text-blue-400">
            <ClipboardList className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-white">Order Notes</h1>
            <p className="text-xs text-slate-400">
              Customer order notes with saved product & price snapshots for reference only (no payments or stock).
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {draftCount > 0 && (
            <button
              onClick={() => onCreateNote(true)}
              className="flex items-center space-x-1.5 px-3.5 py-2 bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 text-xs font-semibold rounded-xl border border-cyan-500/40 transition-all"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>From Draft Cart ({draftCount})</span>
            </button>
          )}
          <button
            onClick={() => onCreateNote(false)}
            className="flex items-center space-x-1.5 px-4 py-2 bg-[#1E6FEB] hover:bg-blue-600 text-white text-xs font-semibold rounded-xl shadow-md transition-all active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>New Order Note</span>
          </button>
          <button
            onClick={onBackToCatalogue}
            className="flex items-center space-x-1.5 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-xl border border-slate-700 transition-all"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Catalogue</span>
          </button>
        </div>
      </div>

      {/* Search by customer name + Status filter chips */}
      <div className="bg-slate-900 border border-slate-800 p-4 rounded-3xl space-y-4 shadow-lg">
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
            <Search className="h-4 w-4 text-slate-400" />
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search notes by customer name..."
            className="w-full pl-11 pr-10 py-3 bg-slate-950 border border-slate-800 rounded-2xl text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-[#1E6FEB]"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute inset-y-0 right-0 pr-4 flex items-center text-slate-400 hover:text-white"
              title="Clear search"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center space-x-2">
            {(
              [
                { id: 'ALL', label: `All (${orderNotes.length})` },
                { id: 'PENDING', label: `Pending (${pendingCount})` },
                { id: 'DONE', label: `Done (${doneCount})` },
              ] as const
            ).map((chip) => (
              <button
                key={chip.id}
                onClick={() => setStatusFilter(chip.id)}
                className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                  statusFilter === chip.id
                    ? 'bg-[#1E6FEB] text-white shadow-md shadow-blue-500/20'
                    : 'bg-slate-950 text-slate-300 border border-slate-800 hover:border-slate-700'
                }`}
              >
                {chip.label}
              </button>
            ))}
          </div>
          <span className="text-[11px] text-slate-500">
            Newest first • Tap card to edit • Swipe right to toggle, left to delete
          </span>
        </div>
      </div>

      {/* Notes List */}
      {filteredNotes.length === 0 ? (
        <div className="text-center py-20 bg-slate-900/50 border border-slate-800 rounded-3xl p-8 space-y-3">
          <Package className="w-12 h-12 text-slate-600 mx-auto" />
          <h3 className="text-lg font-bold text-white">No order notes found</h3>
          <p className="text-sm text-slate-400 max-w-md mx-auto">
            {orderNotes.length === 0
              ? 'Create an order note directly or add products from the catalogue to your draft cart.'
              : 'Try clearing the customer search or switching status filter chips.'}
          </p>
          <div className="pt-2 flex justify-center gap-2">
            {(searchQuery || statusFilter !== 'ALL') && (
              <button
                onClick={() => {
                  setSearchQuery('');
                  setStatusFilter('ALL');
                }}
                className="px-4 py-2 bg-slate-800 text-slate-200 text-xs font-semibold rounded-xl border border-slate-700"
              >
                Reset Filters
              </button>
            )}
            <button
              onClick={() => onCreateNote(false)}
              className="px-4 py-2 bg-[#1E6FEB] hover:bg-blue-600 text-white text-xs font-semibold rounded-xl shadow-md"
            >
              + New Order Note
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredNotes.map((orderNote) => {
            const referenceTotal = orderNote.items.reduce(
              (acc, item) => acc + item.priceSnapshot * item.quantity,
              0
            );
            const itemSummary =
              orderNote.items.length === 0
                ? 'No catalogue items attached'
                : orderNote.items
                    .map((item) => `${item.quantity}x ${item.productNameSnapshot}`)
                    .join(', ');
            const isDone = orderNote.status === 'DONE';
            const currentOffset = swipeOffset[orderNote.id] ?? 0;

            return (
              <div key={orderNote.id} className="relative overflow-hidden rounded-3xl">
                {/* Swipe Action Hint Background */}
                <div className="absolute inset-0 flex items-center justify-between px-6 bg-slate-900 border border-slate-800 rounded-3xl">
                  <span className="text-xs font-bold text-emerald-400 flex items-center space-x-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{isDone ? 'Mark Pending' : 'Mark Done'}</span>
                  </span>
                  <span className="text-xs font-bold text-rose-400 flex items-center space-x-1.5">
                    <span>Delete</span>
                    <Trash2 className="w-4 h-4" />
                  </span>
                </div>

                {/* Note Card */}
                <div
                  style={{ transform: `translateX(${currentOffset}px)` }}
                  onTouchStart={(e) => handleTouchStart(orderNote.id, e.touches[0].clientX)}
                  onTouchMove={(e) => handleTouchMove(orderNote.id, e.touches[0].clientX)}
                  onTouchEnd={() => handleTouchEnd(orderNote)}
                  onClick={() => onEditNote(orderNote)}
                  className="relative bg-slate-900 border border-slate-800 hover:border-[#1E6FEB]/60 rounded-3xl p-5 sm:p-6 shadow-lg cursor-pointer transition-transform duration-150 space-y-4"
                >
                  {/* Top Row: Customer + Status + Quick Actions */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-lg font-black text-white truncate">
                          {orderNote.customerName}
                        </h3>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleStatus(orderNote.id);
                          }}
                          className={`inline-flex items-center space-x-1 text-[11px] font-bold px-2.5 py-1 rounded-full border transition-all ${
                            isDone
                              ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/25'
                              : 'bg-amber-500/15 text-amber-300 border-amber-500/40 hover:bg-amber-500/25'
                          }`}
                          title="Tap to toggle Pending / Done"
                        >
                          {isDone ? (
                            <CheckCircle2 className="w-3 h-3" />
                          ) : (
                            <Clock className="w-3 h-3" />
                          )}
                          <span>{isDone ? 'Done' : 'Pending'}</span>
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
                        {orderNote.phone && (
                          <span className="inline-flex items-center space-x-1">
                            <Phone className="w-3 h-3 text-slate-500" />
                            <span>{orderNote.phone}</span>
                          </span>
                        )}
                        <span>{new Date(orderNote.createdAt).toLocaleString()}</span>
                      </div>
                    </div>

                    <div
                      className="flex items-center space-x-2 self-end sm:self-auto"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => onToggleStatus(orderNote.id)}
                        className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 rounded-xl border border-slate-700 flex items-center space-x-1 transition-all"
                      >
                        {isDone ? (
                          <Clock className="w-3.5 h-3.5 text-amber-400" />
                        ) : (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                        )}
                        <span>{isDone ? 'Mark Pending' : 'Mark Done'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onEditNote(orderNote)}
                        className="p-2 bg-slate-800 hover:bg-slate-700 text-blue-400 rounded-xl border border-slate-700 transition-all"
                        title="Edit order note"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingNote(orderNote)}
                        className="p-2 bg-slate-800 hover:bg-rose-950/60 text-rose-400 rounded-xl border border-slate-700 transition-all"
                        title="Delete order note"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Item Summary & Snapshot Line Items */}
                  <div className="bg-slate-950/70 border border-slate-800/90 rounded-2xl p-3.5 space-y-2">
                    <p className="text-xs font-semibold text-blue-300">
                      Items: <span className="text-slate-200 font-normal">{itemSummary}</span>
                    </p>
                    {orderNote.items.length > 0 && (
                      <div className="space-y-1 pt-1.5 border-t border-slate-800/80">
                        {orderNote.items.map((item) => (
                          <div
                            key={item.id}
                            className="flex items-center justify-between text-xs text-slate-300"
                          >
                            <span className="truncate pr-3">
                              {item.quantity}x {item.productNameSnapshot}{' '}
                              <span className="text-slate-500">
                                (@ <PriceText price={item.priceSnapshot} />)
                              </span>
                            </span>
                            <PriceText
                              price={item.priceSnapshot * item.quantity}
                              className="text-slate-200 font-semibold flex-shrink-0"
                            />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Free-text Note */}
                  {orderNote.note && (
                    <p className="text-xs text-slate-300 leading-relaxed bg-slate-800/40 px-3.5 py-2.5 rounded-xl border border-slate-800">
                      {orderNote.note}
                    </p>
                  )}

                  {/* Footer Reference Total */}
                  <div className="flex items-center justify-between pt-2 border-t border-slate-800 text-xs">
                    <span className="text-slate-400">
                      Reference total at saved prices (no payment tracking)
                    </span>
                    <PriceText
                      price={referenceTotal}
                      className="text-base font-black text-[#1E6FEB]"
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingNote && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn"
          onClick={() => setDeletingNote(null)}
        >
          <div
            className="bg-slate-900 border border-slate-700 w-full max-w-md rounded-3xl p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-12 h-12 rounded-2xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center text-rose-400 mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="text-center space-y-1.5">
              <h3 className="text-lg font-bold text-white">Delete Order Note?</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Are you sure you want to delete the order note for{' '}
                <strong className="text-white">{deletingNote.customerName}</strong>? This action
                cannot be undone.
              </p>
            </div>
            <div className="flex items-center space-x-3 pt-2">
              <button
                onClick={() => setDeletingNote(null)}
                className="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  onDeleteNote(deletingNote.id);
                  setDeletingNote(null);
                }}
                className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-semibold shadow-md shadow-rose-600/30"
              >
                Delete Note
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
