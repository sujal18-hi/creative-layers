import React, { useState } from 'react';
import { Layers, Cpu, Server, CheckCircle, ArrowLeft, GitBranch, Box } from 'lucide-react';

interface RepositoriesInspectorScreenProps {
  onBackToCatalogue: () => void;
}

export const RepositoriesInspectorScreen: React.FC<RepositoriesInspectorScreenProps> = ({ onBackToCatalogue }) => {
  const [activeRepo, setActiveRepo] = useState<'product' | 'category' | 'order' | 'profile'>('product');

  return (
    <div className="space-y-6 pb-16 text-slate-200">
      {/* Header */}
      <div className="flex items-center justify-between bg-slate-900 border border-slate-800 p-6 rounded-3xl shadow-xl">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 rounded-2xl bg-emerald-600/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
            <Server className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-white">Repositories & ViewModels Architecture</h1>
            <p className="text-xs text-slate-400">ProductRepository, CategoryRepository, OrderNoteRepository, ProfileRepository & StateFlow ViewModels</p>
          </div>
        </div>
        <button
          onClick={onBackToCatalogue}
          className="flex items-center space-x-1.5 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-xl border border-slate-700 transition-all"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Catalogue</span>
        </button>
      </div>

      {/* Summary card */}
      <div className="bg-gradient-to-r from-emerald-950/40 via-slate-900 to-slate-900 border border-emerald-500/30 p-6 rounded-3xl space-y-3">
        <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-semibold">
          <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
          <span>AppContainer Manual Dependency Injection Configured</span>
        </div>
        <p className="text-sm text-slate-300 leading-relaxed">
          Repositories wrap DAOs and <code className="text-emerald-300 bg-emerald-950/60 px-2 py-0.5 rounded font-mono">ImageStorage</code> (deleting a product automatically cascades and deletes associated image files). ViewModels expose reactive <code className="text-emerald-300 bg-emerald-950/60 px-2 py-0.5 rounded font-mono">StateFlow&lt;UiState&lt;T&gt;&gt;</code> with <code className="text-emerald-300 bg-emerald-950/60 px-2 py-0.5 rounded font-mono">Loading</code>, <code className="text-emerald-300 bg-emerald-950/60 px-2 py-0.5 rounded font-mono">Success</code>, and <code className="text-emerald-300 bg-emerald-950/60 px-2 py-0.5 rounded font-mono">Error</code> states.
        </p>
      </div>

      {/* Repo Selector Tabs */}
      <div className="flex overflow-x-auto space-x-2 pb-2">
        <button
          onClick={() => setActiveRepo('product')}
          className={`px-4 py-2 text-xs font-semibold rounded-xl transition-all whitespace-nowrap ${
            activeRepo === 'product' ? 'bg-emerald-600 text-white shadow' : 'bg-slate-900 text-slate-300 border border-slate-800'
          }`}
        >
          ProductRepository
        </button>
        <button
          onClick={() => setActiveRepo('category')}
          className={`px-4 py-2 text-xs font-semibold rounded-xl transition-all whitespace-nowrap ${
            activeRepo === 'category' ? 'bg-emerald-600 text-white shadow' : 'bg-slate-900 text-slate-300 border border-slate-800'
          }`}
        >
          CategoryRepository
        </button>
        <button
          onClick={() => setActiveRepo('order')}
          className={`px-4 py-2 text-xs font-semibold rounded-xl transition-all whitespace-nowrap ${
            activeRepo === 'order' ? 'bg-emerald-600 text-white shadow' : 'bg-slate-900 text-slate-300 border border-slate-800'
          }`}
        >
          OrderNoteRepository
        </button>
        <button
          onClick={() => setActiveRepo('profile')}
          className={`px-4 py-2 text-xs font-semibold rounded-xl transition-all whitespace-nowrap ${
            activeRepo === 'profile' ? 'bg-emerald-600 text-white shadow' : 'bg-slate-900 text-slate-300 border border-slate-800'
          }`}
        >
          ProfileRepository
        </button>
      </div>

      {/* Repo Code Viewer */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4 font-mono text-xs">
        {activeRepo === 'product' && (
          <div className="space-y-3">
            <h3 className="text-white font-bold text-sm flex items-center space-x-2">
              <Box className="w-4 h-4 text-emerald-400" />
              <span>ProductRepository.kt</span>
            </h3>
            <pre className="bg-slate-950 p-4 rounded-2xl text-emerald-300 overflow-x-auto border border-slate-800">
{`class ProductRepository(
    private val productDao: ProductDao,
    private val imageStorage: ImageStorage
) {
    fun getFilteredProducts(...) = productDao.getFilteredProducts(...)

    suspend fun deleteProduct(productWithImages: ProductWithImages) {
        // Deleting a product also deletes its image files from internal storage
        for (image in productWithImages.images) {
            imageStorage.deleteImageFile(image.filePath)
        }
        productDao.deleteProduct(productWithImages.product)
    }
}`}
            </pre>
          </div>
        )}

        {activeRepo === 'category' && (
          <div className="space-y-3">
            <h3 className="text-white font-bold text-sm flex items-center space-x-2">
              <Box className="w-4 h-4 text-emerald-400" />
              <span>CategoryRepository.kt</span>
            </h3>
            <pre className="bg-slate-950 p-4 rounded-2xl text-emerald-300 overflow-x-auto border border-slate-800">
{`class CategoryRepository(private val categoryDao: CategoryDao) {
    fun getAllCategories(): Flow<List<Category>> = categoryDao.getAllCategories()
    suspend fun insertCategory(category: Category) = categoryDao.insertCategory(category)
    suspend fun updateCategory(category: Category) = categoryDao.updateCategory(category)
    suspend fun deleteCategory(category: Category) = categoryDao.deleteCategory(category)
}`}
            </pre>
          </div>
        )}

        {activeRepo === 'order' && (
          <div className="space-y-3">
            <h3 className="text-white font-bold text-sm flex items-center space-x-2">
              <Box className="w-4 h-4 text-emerald-400" />
              <span>OrderNoteRepository.kt</span>
            </h3>
            <pre className="bg-slate-950 p-4 rounded-2xl text-emerald-300 overflow-x-auto border border-slate-800">
{`class OrderNoteRepository(private val orderNoteDao: OrderNoteDao) {
    fun getAllOrderNotes(): Flow<List<OrderNoteWithItems>> = orderNoteDao.getAllOrderNotes()
    suspend fun insertOrderNoteWithItems(orderNote: OrderNote, items: List<OrderNoteItem>) {
        val noteId = orderNoteDao.insertOrderNote(orderNote)
        orderNoteDao.insertOrderNoteItems(items.map { it.copy(orderNoteId = noteId) })
    }
}`}
            </pre>
          </div>
        )}

        {activeRepo === 'profile' && (
          <div className="space-y-3">
            <h3 className="text-white font-bold text-sm flex items-center space-x-2">
              <Box className="w-4 h-4 text-emerald-400" />
              <span>ProfileRepository.kt</span>
            </h3>
            <pre className="bg-slate-950 p-4 rounded-2xl text-emerald-300 overflow-x-auto border border-slate-800">
{`class ProfileRepository(
    private val businessProfileDao: BusinessProfileDao,
    private val imageStorage: ImageStorage
) {
    fun getBusinessProfile() = businessProfileDao.getBusinessProfile()
    suspend fun updateProfile(profile: BusinessProfile) = businessProfileDao.updateBusinessProfile(profile)
}`}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
};
