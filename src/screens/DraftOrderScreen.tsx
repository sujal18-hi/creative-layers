import React, { useState } from 'react';
import { DraftOrderItem, OrderNote } from '../types';
import {
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  ClipboardCheck,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Phone,
  User,
  FileText,
} from 'lucide-react';
import { PriceText } from './DesignSystemScreen';

interface DraftOrderScreenProps {
  draftItems: DraftOrderItem[];
  orderNotes: OrderNote[];
  onUpdateQuantity: (productId: string, quantity: number) => void;
  onRemoveItem: (productId: string) => void;
  onClearDraft: () => void;
  onSaveAsOrderNote: (customerName: string, phone: string, note: string) => void;
  onOpenInNoteEditor?: () => void;
  onOpenNotesTab?: () => void;
  onToggleOrderStatus: (noteId: string) => void;
  onDeleteOrderNote: (noteId: string) => void;
  onBackToCatalogue: () => void;
}

export const DraftOrderScreen: React.FC<DraftOrderScreenProps> = ({
  draftItems,
  orderNotes,
  onUpdateQuantity,
  onRemoveItem,
  onClearDraft,
  onSaveAsOrderNote,
  onOpenInNoteEditor,
  onOpenNotesTab,
  onToggleOrderStatus,
  onDeleteOrderNote,
  onBackToCatalogue,
}) => {
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [note, setNote] = useState('');

  const totalCount = draftItems.reduce((sum, item) => sum + item.quantity, 0);
  const estimatedTotal = draftItems.reduce((sum, item) => sum + item.price * item.quantity, 0);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (draftItems.length === 0) return;
    onSaveAsOrderNote(customerName, phone, note);
    setCustomerName('');
    setPhone('');
    setNote('');
  };

  return (
    <div className="space-y-8 pb-16 text-slate-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-slate-900 border border-slate-800 p-6 rounded-3xl shadow-xl">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 rounded-2xl bg-[#1E6FEB]/20 border border-[#1E6FEB]/40 flex items-center justify-center text-blue-400">
            <ShoppingCart className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-white">Draft Order Note</h1>
            <p className="text-xs text-slate-400">
              Compile products into an offline customer order note (no payment processing). Draft survives page reloads.
            </p>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          {draftItems.length > 0 && (
            <button
              onClick={onClearDraft}
              className="px-3.5 py-2 bg-slate-800 hover:bg-rose-950/60 text-rose-400 text-xs font-semibold rounded-xl border border-slate-700 transition-all"
            >
              Clear Draft
            </button>
          )}
          <button
            onClick={onBackToCatalogue}
            className="flex items-center space-x-1.5 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-xl border border-slate-700 transition-all"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Catalogue</span>
          </button>
        </div>
      </div>

      {/* Draft Items + Save Form */}
      {draftItems.length === 0 ? (
        <div className="text-center py-16 bg-slate-900/60 border border-slate-800 rounded-3xl p-8 space-y-3">
          <ShoppingCart className="w-12 h-12 text-slate-600 mx-auto" />
          <h3 className="text-lg font-bold text-white">Your draft order note is empty</h3>
          <p className="text-sm text-slate-400 max-w-md mx-auto">
            Tap the cart icon on any product card, search result, or product detail view to add items to your current draft order.
          </p>
          <button
            onClick={onBackToCatalogue}
            className="mt-2 px-5 py-2.5 bg-[#1E6FEB] hover:bg-blue-600 text-white rounded-xl text-xs font-semibold shadow-md transition-all"
          >
            Browse Catalogue
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Draft Items List */}
          <div className="lg:col-span-2 space-y-3">
            <div className="flex items-center justify-between px-2 text-xs text-slate-400 font-medium">
              <span>Current Draft Items ({totalCount} total qty)</span>
              <span>
                Estimated Total: <PriceText price={estimatedTotal} className="text-blue-400" />
              </span>
            </div>

            {draftItems.map((item) => (
              <div
                key={item.productId}
                className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-md"
              >
                <div className="flex items-center space-x-4 min-w-0">
                  <img
                    src={item.imageUrl}
                    alt={item.productName}
                    className="w-16 h-16 rounded-xl object-cover bg-slate-950 flex-shrink-0"
                  />
                  <div className="min-w-0">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-blue-300 bg-blue-500/10 px-2 py-0.5 rounded">
                      {item.category}
                    </span>
                    <h4 className="font-bold text-white text-sm truncate mt-1">{item.productName}</h4>
                    <div className="text-xs text-slate-400 mt-0.5">
                      <PriceText price={item.price} className="text-slate-300" /> each • Subtotal:{' '}
                      <PriceText price={item.price * item.quantity} className="text-blue-400" />
                    </div>
                  </div>
                </div>

                <div className="flex items-center space-x-2 self-end sm:self-auto">
                  <div className="flex items-center bg-slate-950 border border-slate-800 rounded-xl p-1">
                    <button
                      onClick={() => onUpdateQuantity(item.productId, item.quantity - 1)}
                      className="p-1.5 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-all"
                      title="Decrease quantity"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="px-3 text-sm font-bold text-white min-w-[2rem] text-center">
                      {item.quantity}
                    </span>
                    <button
                      onClick={() => onUpdateQuantity(item.productId, item.quantity + 1)}
                      className="p-1.5 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-all"
                      title="Increase quantity"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <button
                    onClick={() => onRemoveItem(item.productId)}
                    className="p-2 bg-slate-800 hover:bg-rose-950/60 text-rose-400 rounded-xl transition-all"
                    title="Remove item"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Save as Order Note Form */}
          <form
            onSubmit={handleSave}
            className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4 h-fit shadow-xl"
          >
            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center space-x-2">
              <ClipboardCheck className="w-4 h-4 text-blue-400" />
              <span>Save as Order Note</span>
            </h3>

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">
                Customer Name
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="e.g. Aarav Patel (or Walk-in)"
                  className="w-full pl-10 pr-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-[#1E6FEB]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">
                Phone (Optional)
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full pl-10 pr-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-[#1E6FEB]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">
                Print / Order Note
              </label>
              <textarea
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Filament color, custom sizing, delivery date..."
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-[#1E6FEB]"
              />
            </div>

            <div className="pt-3 border-t border-slate-800 flex items-center justify-between text-sm">
              <span className="text-slate-400">Reference Total:</span>
              <PriceText price={estimatedTotal} className="text-xl text-[#1E6FEB]" />
            </div>

            <button
              type="submit"
              className="w-full py-3.5 bg-[#1E6FEB] hover:bg-blue-600 text-white rounded-2xl font-bold text-sm shadow-lg shadow-blue-500/20 transition-all active:scale-95 flex items-center justify-center space-x-2"
            >
              <ClipboardCheck className="w-4 h-4" />
              <span>Save as order note</span>
            </button>

            {onOpenInNoteEditor && (
              <button
                type="button"
                onClick={onOpenInNoteEditor}
                className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl font-semibold text-xs border border-slate-700 transition-all"
              >
                Open in Full Note Editor
              </button>
            )}
          </form>
        </div>
      )}

      {/* Saved Order Notes List */}
      <div className="space-y-4 pt-4 border-t border-slate-800">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-black text-white flex items-center space-x-2">
            <FileText className="w-5 h-5 text-blue-400" />
            <span>Saved Order Notes ({orderNotes.length})</span>
          </h2>
          {onOpenNotesTab && (
            <button
              onClick={onOpenNotesTab}
              className="text-xs font-semibold text-blue-400 hover:text-blue-300"
            >
              Manage in Notes Tab →
            </button>
          )}
        </div>

        {orderNotes.length === 0 ? (
          <p className="text-xs text-slate-500 bg-slate-900/40 border border-slate-800 rounded-2xl p-6 text-center">
            No saved order notes yet. Add items to your draft above and tap "Save as order note".
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {orderNotes.map((orderNote) => {
              const noteTotal = orderNote.items.reduce(
                (acc, item) => acc + item.priceSnapshot * item.quantity,
                0
              );
              const isDone = orderNote.status === 'DONE';

              return (
                <div
                  key={orderNote.id}
                  className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3 shadow-md"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center space-x-2">
                        <h4 className="font-bold text-white text-sm">{orderNote.customerName}</h4>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                            isDone
                              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                              : 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                          }`}
                        >
                          {orderNote.status}
                        </span>
                      </div>
                      {orderNote.phone && (
                        <p className="text-xs text-slate-400 mt-0.5">{orderNote.phone}</p>
                      )}
                    </div>
                    <div className="flex items-center space-x-1.5">
                      <button
                        onClick={() => onToggleOrderStatus(orderNote.id)}
                        className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 rounded-lg border border-slate-700 flex items-center space-x-1"
                      >
                        {isDone ? (
                          <Clock className="w-3 h-3 text-amber-400" />
                        ) : (
                          <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                        )}
                        <span>{isDone ? 'Mark Pending' : 'Mark Done'}</span>
                      </button>
                      <button
                        onClick={() => onDeleteOrderNote(orderNote.id)}
                        className="p-1.5 bg-slate-800 hover:bg-rose-950/60 text-rose-400 rounded-lg"
                        title="Delete note"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {orderNote.note && (
                    <p className="text-xs text-slate-300 bg-slate-950/70 p-2.5 rounded-xl border border-slate-800">
                      {orderNote.note}
                    </p>
                  )}

                  <div className="space-y-1.5 pt-2 border-t border-slate-800 text-xs">
                    {orderNote.items.map((item) => (
                      <div key={item.id} className="flex justify-between text-slate-300">
                        <span>
                          {item.quantity}x {item.productNameSnapshot}
                        </span>
                        <PriceText
                          price={item.priceSnapshot * item.quantity}
                          className="text-slate-200 font-semibold"
                        />
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-800 text-xs">
                    <span className="text-slate-500">
                      {new Date(orderNote.createdAt).toLocaleString()}
                    </span>
                    <span className="font-bold text-blue-400">
                      Total: <PriceText price={noteTotal} />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
