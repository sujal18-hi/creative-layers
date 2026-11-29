import React, { useState } from 'react';
import { CategorySection, Product } from '../types';
import {
  FolderKanban,
  Plus,
  Edit3,
  Trash2,
  GripVertical,
  ArrowUp,
  ArrowDown,
  Check,
  X,
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  FolderOpen,
} from 'lucide-react';

interface CategoriesScreenProps {
  categories: CategorySection[];
  products: Product[];
  onAddCategory: (name: string) => { ok: boolean; error?: string };
  onRenameCategory: (id: string, newName: string) => { ok: boolean; error?: string };
  onDeleteCategory: (id: string) => void;
  onReorderCategories: (fromIndex: number, toIndex: number) => void;
  onBackToCatalogue: () => void;
}

export const CategoriesScreen: React.FC<CategoriesScreenProps> = ({
  categories,
  products,
  onAddCategory,
  onRenameCategory,
  onDeleteCategory,
  onReorderCategories,
  onBackToCatalogue,
}) => {
  const [newSectionName, setNewSectionName] = useState('');
  const [addError, setAddError] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [editError, setEditError] = useState<string | null>(null);

  const [deletingSection, setDeletingSection] = useState<CategorySection | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  const sortedCategories = [...categories].sort((a, b) => a.sortOrder - b.sortOrder);

  const getProductCount = (sectionName: string) =>
    products.filter((p) => p.category === sectionName).length;

  const knownSectionNames = new Set(sortedCategories.map((c) => c.name));
  const uncategorizedCount = products.filter(
    (p) => !p.category || p.category === 'Uncategorized' || !knownSectionNames.has(p.category)
  ).length;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const res = onAddCategory(newSectionName);
    if (!res.ok) {
      setAddError(res.error || 'Invalid section name.');
      return;
    }
    setAddError(null);
    setNewSectionName('');
  };

  const startRename = (section: CategorySection) => {
    setEditingId(section.id);
    setEditValue(section.name);
    setEditError(null);
  };

  const confirmRename = (id: string) => {
    const res = onRenameCategory(id, editValue);
    if (!res.ok) {
      setEditError(res.error || 'Invalid section name.');
      return;
    }
    setEditingId(null);
    setEditError(null);
  };

  const handleDrop = (targetIndex: number) => {
    if (dragIndex !== null && dragIndex !== targetIndex) {
      onReorderCategories(dragIndex, targetIndex);
    }
    setDragIndex(null);
    setDragOverIndex(null);
  };

  return (
    <div className="space-y-6 pb-16 text-slate-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-slate-900 border border-slate-800 p-6 rounded-3xl shadow-xl">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 rounded-2xl bg-[#1E6FEB]/20 border border-[#1E6FEB]/40 flex items-center justify-center text-blue-400">
            <FolderKanban className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-white">Sections & Categories</h1>
            <p className="text-xs text-slate-400">
              Add, rename, delete, and drag to reorder sections. Changes update Add Product & Home filters instantly.
            </p>
          </div>
        </div>
        <button
          onClick={onBackToCatalogue}
          className="flex items-center space-x-1.5 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-xl border border-slate-700 transition-all self-start sm:self-auto"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Catalogue</span>
        </button>
      </div>

      {/* Add Section Form */}
      <form
        onSubmit={handleCreate}
        className="bg-slate-900 border border-slate-800 p-5 rounded-3xl space-y-3 shadow-lg"
      >
        <label className="block text-xs font-bold uppercase tracking-wider text-slate-400">
          Add New Section
        </label>
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={newSectionName}
            onChange={(e) => {
              setNewSectionName(e.target.value);
              if (addError) setAddError(null);
            }}
            placeholder="e.g. Lithophanes, Phone Stands, RC Parts..."
            className="flex-1 px-4 py-3 bg-slate-950 border border-slate-800 rounded-2xl text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-[#1E6FEB]"
          />
          <button
            type="submit"
            className="px-6 py-3 bg-[#1E6FEB] hover:bg-blue-600 text-white text-sm font-semibold rounded-2xl shadow-md transition-all flex items-center justify-center space-x-2 active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>Add Section</span>
          </button>
        </div>
        {addError && (
          <p className="text-xs text-rose-400 flex items-center space-x-1.5">
            <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
            <span>{addError}</span>
          </p>
        )}
      </form>

      {/* Sections List */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-2 text-xs text-slate-400 font-medium">
          <span>{sortedCategories.length} active sections (drag rows or use arrows to reorder)</span>
          <span>Total products: {products.length}</span>
        </div>

        {sortedCategories.map((section, index) => {
          const count = getProductCount(section.name);
          const isEditing = editingId === section.id;
          const isDragOver = dragOverIndex === index && dragIndex !== index;

          return (
            <div
              key={section.id}
              draggable={!isEditing}
              onDragStart={() => setDragIndex(index)}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOverIndex(index);
              }}
              onDragLeave={() => {
                if (dragOverIndex === index) setDragOverIndex(null);
              }}
              onDrop={() => handleDrop(index)}
              onDragEnd={() => {
                setDragIndex(null);
                setDragOverIndex(null);
              }}
              className={`bg-slate-900 border rounded-2xl p-4 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                isDragOver
                  ? 'border-[#1E6FEB] bg-blue-950/30 scale-[1.01]'
                  : 'border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center space-x-3 flex-1 min-w-0">
                <div
                  className="p-1.5 text-slate-500 hover:text-slate-300 cursor-grab active:cursor-grabbing flex-shrink-0"
                  title="Drag to reorder"
                >
                  <GripVertical className="w-4 h-4" />
                </div>

                <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 flex-shrink-0">
                  <FolderOpen className="w-5 h-5" />
                </div>

                {isEditing ? (
                  <div className="flex-1 space-y-1">
                    <div className="flex items-center space-x-2">
                      <input
                        type="text"
                        value={editValue}
                        onChange={(e) => {
                          setEditValue(e.target.value);
                          if (editError) setEditError(null);
                        }}
                        autoFocus
                        className="flex-1 px-3 py-1.5 bg-slate-950 border border-[#1E6FEB] rounded-xl text-sm text-white focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => confirmRename(section.id)}
                        className="p-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl"
                        title="Save name"
                      >
                        <Check className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(null);
                          setEditError(null);
                        }}
                        className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl"
                        title="Cancel rename"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    {editError && (
                      <p className="text-xs text-rose-400 flex items-center space-x-1">
                        <AlertCircle className="w-3 h-3" />
                        <span>{editError}</span>
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="min-w-0 flex-1">
                    <h3 className="font-bold text-white text-sm sm:text-base truncate">
                      {section.name}
                    </h3>
                    <p className="text-xs text-slate-400">
                      {count} {count === 1 ? 'product' : 'products'} • Order #{index + 1}
                    </p>
                  </div>
                )}
              </div>

              {!isEditing && (
                <div className="flex items-center space-x-1.5 self-end sm:self-auto">
                  <span className="px-2.5 py-1 bg-slate-800 text-blue-300 text-xs font-bold rounded-lg border border-slate-700 mr-1">
                    {count}
                  </span>
                  <button
                    type="button"
                    onClick={() => onReorderCategories(index, index - 1)}
                    disabled={index === 0}
                    className="p-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-30 text-slate-300 rounded-xl transition-all"
                    title="Move up"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onReorderCategories(index, index + 1)}
                    disabled={index === sortedCategories.length - 1}
                    className="p-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-30 text-slate-300 rounded-xl transition-all"
                    title="Move down"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => startRename(section)}
                    className="p-2 bg-slate-800 hover:bg-slate-700 text-blue-400 rounded-xl transition-all"
                    title="Rename section"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeletingSection(section)}
                    className="p-2 bg-slate-800 hover:bg-rose-950/60 text-rose-400 rounded-xl transition-all"
                    title="Delete section"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          );
        })}

        {/* Uncategorized Section Card */}
        <div className="bg-slate-900/60 border border-dashed border-slate-700 rounded-2xl p-4 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-6 flex justify-center text-slate-600">—</div>
            <div className="w-10 h-10 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-400">
              <FolderOpen className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-200 text-sm sm:text-base">Uncategorized</h3>
              <p className="text-xs text-slate-400">
                {uncategorizedCount} {uncategorizedCount === 1 ? 'product' : 'products'} • Automatic fallback when a section is deleted
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 bg-slate-800 text-slate-300 text-xs font-bold rounded-lg border border-slate-700">
            {uncategorizedCount}
          </span>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {deletingSection && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
          <div className="bg-slate-900 border border-slate-700 w-full max-w-md rounded-3xl p-6 shadow-2xl space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center text-rose-400 mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="text-center space-y-1.5">
              <h3 className="text-lg font-bold text-white">Delete "{deletingSection.name}"?</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                This will remove the section, but its{' '}
                <strong className="text-white">{getProductCount(deletingSection.name)}</strong>{' '}
                products will <strong className="text-emerald-400">not</strong> be deleted. They will automatically move to{' '}
                <strong className="text-blue-300">Uncategorized</strong>.
              </p>
            </div>
            <div className="flex items-center space-x-3 pt-2">
              <button
                onClick={() => setDeletingSection(null)}
                className="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  onDeleteCategory(deletingSection.id);
                  setDeletingSection(null);
                }}
                className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-semibold shadow-md shadow-rose-600/30"
              >
                Delete Section
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
