import React, { useState } from 'react';
import {
  DraftOrderItem,
  OrderNote,
  OrderNoteItem,
  OrderStatus,
  Product,
} from '../types';
import {
  ArrowLeft,
  User,
  Phone,
  Plus,
  Minus,
  Trash2,
  ClipboardCheck,
  Search,
  X,
  AlertCircle,
  CheckCircle2,
  Clock,
  ShoppingCart,
  Package,
} from 'lucide-react';
import { PriceText } from './DesignSystemScreen';

interface NoteEditScreenProps {
  existingNote: OrderNote | null;
  products: Product[];
  draftItems: DraftOrderItem[];
  initialPrefillFromDraft?: boolean;
  onSaveNote: (note: OrderNote, clearDraftAfter: boolean) => void;
  onCancel: () => void;
}

export const NoteEditScreen: React.FC<NoteEditScreenProps> = ({
  existingNote,
  products,
  draftItems,
  initialPrefillFromDraft = false,
  onSaveNote,
  onCancel,
}) => {
  const isEditing = existingNote !== null;

  const [customerName, setCustomerName] = useState(existingNote?.customerName ?? '');
  const [phone, setPhone] = useState(existingNote?.phone ?? '');
  const [noteText, setNoteText] = useState(existingNote?.note ?? '');
  const [status, setStatus] = useState<OrderStatus>(existingNote?.status ?? 'PENDING');
  const [items, setItems] = useState<OrderNoteItem[]>(() => {
    if (existingNote) {
      return existingNote.items;
    }
    if (initialPrefillFromDraft && draftItems.length > 0) {
      return draftItems.map((d, idx) => ({
        id: `snap-${Date.now()}-${idx}`,
        productId: d.productId,
        productNameSnapshot: d.productName,
        priceSnapshot: d.price,
        quantity: d.quantity,
      }));
    }
    return [];
  });

  const [usedDraftCart, setUsedDraftCart] = useState(
    !isEditing && initialPrefillFromDraft && draftItems.length > 0
  );
  const [customerNameError, setCustomerNameError] = useState<string | null>(null);
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [pickerSearch, setPickerSearch] = useState('');

  const referenceTotal = items.reduce(
    (sum, item) => sum + item.priceSnapshot * item.quantity,
    0
  );

  const handleLoadFromDraft = () => {
    if (draftItems.length === 0) return;
    setItems((prev) => {
      const merged = [...prev];
      draftItems.forEach((draft, idx) => {
        const existingIdx = merged.findIndex((item) => item.productId === draft.productId);
        if (existingIdx >= 0) {
          merged[existingIdx] = {
            ...merged[existingIdx],
            quantity: merged[existingIdx].quantity + draft.quantity,
          };
        } else {
          merged.push({
            id: `snap-${Date.now()}-${idx}`,
            productId: draft.productId,
            productNameSnapshot: draft.productName,
            priceSnapshot: draft.price,
            quantity: draft.quantity,
          });
        }
      });
      return merged;
    });
    setUsedDraftCart(true);
  };

  const handlePickProduct = (product: Product) => {
    setItems((prev) => {
      const existingIdx = prev.findIndex((i) => i.productId === product.id);
      if (existingIdx >= 0) {
        return prev.map((item, idx) =>
          idx === existingIdx ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [
        ...prev,
        {
          id: `snap-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          productId: product.id,
          productNameSnapshot: product.name,
          priceSnapshot: product.price,
          quantity: 1,
        },
      ];
    });
    setIsPickerOpen(false);
    setPickerSearch('');
  };

  const handleUpdateQty = (itemId: string, nextQty: number) => {
    if (nextQty <= 0) {
      setItems((prev) => prev.filter((item) => item.id !== itemId));
      return;
    }
    setItems((prev) =>
      prev.map((item) => (item.id === itemId ? { ...item, quantity: nextQty } : item))
    );
  };

  const handleRemoveItem = (itemId: string) => {
    setItems((prev) => prev.filter((item) => item.id !== itemId));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = customerName.trim();
    if (!trimmedName) {
      setCustomerNameError('Customer name is required.');
      return;
    }

    const savedNote: OrderNote = {
      id: existingNote?.id ?? `note-${Date.now()}`,
      customerName: trimmedName,
      phone: phone.trim(),
      note: noteText.trim(),
      status,
      items,
      createdAt: existingNote?.createdAt ?? Date.now(),
    };

    onSaveNote(savedNote, usedDraftCart);
  };

  const filteredPickerProducts = products.filter((p) => {
    const q = pickerSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q) ||
      p.material.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6 pb-16 text-slate-200 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between bg-slate-900 border border-slate-800 p-6 rounded-3xl shadow-xl">
        <div className="flex items-center space-x-3">
          <button
            type="button"
            onClick={onCancel}
            className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-all"
            title="Back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl font-black text-white">
              {isEditing ? 'Edit Order Note' : 'New Order Note'}
            </h1>
            <p className="text-xs text-slate-400">
              Product names & prices are saved as snapshots so old notes stay accurate even if the catalogue changes later.
            </p>
          </div>
        </div>
      </div>

      {/* Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl"
      >
        {/* Customer Name & Phone */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Customer Name *
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
              <input
                type="text"
                value={customerName}
                onChange={(e) => {
                  setCustomerName(e.target.value);
                  if (customerNameError) setCustomerNameError(null);
                }}
                placeholder="e.g. Aarav Mehta"
                className={`w-full pl-10 pr-4 py-3 bg-slate-950 border rounded-2xl text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-[#1E6FEB] ${
                  customerNameError ? 'border-rose-500' : 'border-slate-800'
                }`}
              />
            </div>
            {customerNameError && (
              <p className="text-xs text-rose-400 mt-1.5 flex items-center space-x-1">
                <AlertCircle className="w-3.5 h-3.5" />
                <span>{customerNameError}</span>
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Phone Number (Optional)
            </label>
            <div className="relative">
              <Phone className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
                className="w-full pl-10 pr-4 py-3 bg-slate-950 border border-slate-800 rounded-2xl text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-[#1E6FEB]"
              />
            </div>
          </div>
        </div>

        {/* Status Toggle */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-950/60 border border-slate-800 rounded-2xl p-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-300 block">
              Order Status
            </span>
            <span className="text-xs text-slate-500">
              Track whether this customer note is still Pending or Done
            </span>
          </div>
          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={() => setStatus('PENDING')}
              className={`flex items-center space-x-1.5 px-4 py-2 rounded-xl text-xs font-semibold border transition-all ${
                status === 'PENDING'
                  ? 'bg-amber-500/20 border-amber-500/60 text-amber-300 shadow'
                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>Pending</span>
            </button>
            <button
              type="button"
              onClick={() => setStatus('DONE')}
              className={`flex items-center space-x-1.5 px-4 py-2 rounded-xl text-xs font-semibold border transition-all ${
                status === 'DONE'
                  ? 'bg-emerald-500/20 border-emerald-500/60 text-emerald-300 shadow'
                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Done</span>
            </button>
          </div>
        </div>

        {/* Products List + Picker + Draft Cart Import */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-white">Products & Quantities</h3>
              <p className="text-xs text-slate-400">
                Add from the product picker or import items from your draft cart
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {draftItems.length > 0 && !usedDraftCart && (
                <button
                  type="button"
                  onClick={handleLoadFromDraft}
                  className="flex items-center space-x-1.5 px-3.5 py-2 bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 text-xs font-semibold rounded-xl border border-cyan-500/40 transition-all"
                >
                  <ShoppingCart className="w-3.5 h-3.5" />
                  <span>Load Draft Cart ({draftItems.reduce((s, d) => s + d.quantity, 0)})</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsPickerOpen(true)}
                className="flex items-center space-x-1.5 px-4 py-2 bg-[#1E6FEB] hover:bg-blue-600 text-white text-xs font-semibold rounded-xl shadow-md transition-all"
              >
                <Plus className="w-4 h-4" />
                <span>Add Product</span>
              </button>
            </div>
          </div>

          {items.length === 0 ? (
            <div className="text-center py-10 bg-slate-950/60 border border-dashed border-slate-800 rounded-2xl p-6 space-y-2">
              <Package className="w-8 h-8 text-slate-600 mx-auto" />
              <p className="text-xs text-slate-400">
                No products added yet. Tap <strong>"+ Add Product"</strong> to pick from your catalogue.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="bg-slate-950 border border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <h4 className="font-bold text-white text-sm truncate">
                      {item.productNameSnapshot}
                    </h4>
                    <div className="text-xs text-slate-400 mt-0.5">
                      Saved snapshot price:{' '}
                      <PriceText price={item.priceSnapshot} className="text-slate-200" /> • Line
                      total:{' '}
                      <PriceText
                        price={item.priceSnapshot * item.quantity}
                        className="text-blue-400"
                      />
                    </div>
                  </div>

                  <div className="flex items-center space-x-2 self-end sm:self-auto">
                    <div className="flex items-center bg-slate-900 border border-slate-800 rounded-xl p-1">
                      <button
                        type="button"
                        onClick={() => handleUpdateQty(item.id, item.quantity - 1)}
                        className="p-1.5 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-all"
                        title="Decrease quantity"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-3 text-sm font-bold text-white min-w-[2rem] text-center">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleUpdateQty(item.id, item.quantity + 1)}
                        className="p-1.5 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-all"
                        title="Increase quantity"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveItem(item.id)}
                      className="p-2 bg-slate-900 hover:bg-rose-950/60 text-rose-400 rounded-xl border border-slate-800 transition-all"
                      title="Remove item"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Free-text Note */}
        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1.5">
            Note (size, colour, filament finish, deadline)
          </label>
          <textarea
            rows={3}
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
            placeholder="e.g. Matte emerald PLA, scale to 120%, ready before next Tuesday..."
            className="w-full px-4 py-3 bg-slate-950 border border-slate-800 rounded-2xl text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-[#1E6FEB]"
          />
        </div>

        {/* Reference Total Banner */}
        <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <span className="text-sm font-bold text-white block">
              Reference Total (Saved Prices)
            </span>
            <span className="text-[11px] text-slate-500">
              Calculated from saved price snapshots for reference only — no payment or billing
            </span>
          </div>
          <PriceText price={referenceTotal} className="text-2xl font-black text-[#1E6FEB]" />
        </div>

        {/* Submit / Cancel */}
        <div className="pt-2 flex items-center justify-end space-x-3">
          <button
            type="button"
            onClick={onCancel}
            className="px-5 py-3 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-2xl text-sm font-semibold transition-all"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-6 py-3 bg-[#1E6FEB] hover:bg-blue-600 text-white rounded-2xl text-sm font-bold shadow-lg shadow-blue-500/20 transition-all flex items-center space-x-2 active:scale-95"
          >
            <ClipboardCheck className="w-4 h-4" />
            <span>{isEditing ? 'Update Order Note' : 'Save Order Note'}</span>
          </button>
        </div>
      </form>

      {/* Product Picker Modal */}
      {isPickerOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn"
          onClick={() => setIsPickerOpen(false)}
        >
          <div
            className="bg-slate-900 border border-slate-700 w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-white">Pick Product from Catalogue</h3>
                <p className="text-xs text-slate-400">
                  Name & price will be saved as a snapshot in this order note
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsPickerOpen(false)}
                className="p-2 rounded-full bg-slate-800 text-slate-300 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 border-b border-slate-800">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  value={pickerSearch}
                  onChange={(e) => setPickerSearch(e.target.value)}
                  placeholder="Search product name, section, or material..."
                  autoFocus
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-[#1E6FEB]"
                />
              </div>
            </div>

            <div className="p-4 overflow-y-auto space-y-2.5 flex-1">
              {filteredPickerProducts.length === 0 ? (
                <p className="text-center text-xs text-slate-500 py-8">
                  No catalogue products match "{pickerSearch}".
                </p>
              ) : (
                filteredPickerProducts.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handlePickProduct(p)}
                    className="w-full text-left bg-slate-950/70 hover:bg-slate-800 border border-slate-800 hover:border-[#1E6FEB]/60 rounded-2xl p-3 flex items-center justify-between gap-3 transition-all"
                  >
                    <div className="flex items-center space-x-3 min-w-0">
                      <img
                        src={p.imageUrl}
                        alt={p.name}
                        className="w-12 h-12 rounded-xl object-cover bg-slate-900 flex-shrink-0"
                      />
                      <div className="min-w-0">
                        <h4 className="font-bold text-white text-sm truncate">{p.name}</h4>
                        <p className="text-xs text-slate-400">
                          {p.category || 'Uncategorized'} • {p.material}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-3 flex-shrink-0">
                      <PriceText price={p.price} className="text-blue-400 text-sm font-bold" />
                      <span className="px-2.5 py-1 bg-[#1E6FEB]/20 text-blue-300 text-xs font-semibold rounded-lg border border-[#1E6FEB]/40">
                        + Add
                      </span>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
