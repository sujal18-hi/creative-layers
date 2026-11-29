/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { BusinessProfile, Product, CategorySection, DraftOrderItem, OrderNote } from './types';
import { INITIAL_PRODUCTS, INITIAL_CATEGORIES, INITIAL_ORDER_NOTES } from './data/mockProducts';
import { BackupAppPayload } from './utils/backupRestore';
import { migrateProductsWithIds } from './utils/productId';
import { Header, AppTab } from './components/Header';
import { CatalogueScreen } from './screens/CatalogueScreen';
import { NotesScreen } from './screens/NotesScreen';
import { NoteEditScreen } from './screens/NoteEditScreen';
import { CategoriesScreen } from './screens/CategoriesScreen';
import { ProfileScreen } from './screens/ProfileScreen';
import { DraftOrderScreen } from './screens/DraftOrderScreen';
import { ShowcaseScreen } from './screens/ShowcaseScreen';
import { FavoritesScreen } from './screens/FavoritesScreen';
import { PdfBuilderScreen } from './screens/PdfBuilderScreen';
import { AndroidSpecScreen } from './screens/AndroidSpecScreen';
import { DesignSystemScreen } from './screens/DesignSystemScreen';
import { RoomDatabaseInspectorScreen } from './screens/RoomDatabaseInspectorScreen';
import { ImageStorageInspectorScreen } from './screens/ImageStorageInspectorScreen';
import { RepositoriesInspectorScreen } from './screens/RepositoriesInspectorScreen';
import { NavigationInspectorScreen } from './screens/NavigationInspectorScreen';
import { HomeInspectorScreen } from './screens/HomeInspectorScreen';
import { SearchFilterInspectorScreen } from './screens/SearchFilterInspectorScreen';
import { AddProductInspectorScreen } from './screens/AddProductInspectorScreen';
import { ProductDetailInspectorScreen } from './screens/ProductDetailInspectorScreen';
import { EditDeleteInspectorScreen } from './screens/EditDeleteInspectorScreen';
import { ProductDetailScreen } from './screens/ProductDetailScreen';
import { AddProductModal } from './components/AddProductModal';
import { WhatsAppShareModal } from './components/WhatsAppShareModal';
import { CheckCircle2, LayoutGrid, ClipboardList, FolderKanban, Store } from 'lucide-react';

const DEFAULT_BUSINESS_PROFILE: BusinessProfile = {
  name: 'Creative Layers',
  logoUrl: null,
  phone: '',
  address: '',
};

const LAST_PRODUCT_NUMBER_KEY = 'creative_layers_last_product_number';

function loadInitialCatalogueState(): { products: Product[]; lastUsedProductNumber: number } {
  let storedCounter = 0;
  try {
    const savedCounter = localStorage.getItem(LAST_PRODUCT_NUMBER_KEY);
    if (savedCounter) {
      const parsedCounter = Number(savedCounter);
      if (Number.isFinite(parsedCounter) && parsedCounter > 0) {
        storedCounter = Math.floor(parsedCounter);
      }
    }
  } catch (e) {
    console.error(e);
  }

  try {
    const saved = localStorage.getItem('creative_layers_products');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) {
        return migrateProductsWithIds(parsed, storedCounter);
      }
    }
  } catch (e) {
    console.error(e);
  }

  return migrateProductsWithIds(INITIAL_PRODUCTS, storedCounter);
}

export default function App() {
  const initialCatalogueRef = useRef<{ products: Product[]; lastUsedProductNumber: number } | null>(null);
  if (!initialCatalogueRef.current) {
    initialCatalogueRef.current = loadInitialCatalogueState();
  }

  const [products, setProducts] = useState<Product[]>(() => initialCatalogueRef.current!.products);
  const [lastUsedProductNumber, setLastUsedProductNumber] = useState<number>(
    () => initialCatalogueRef.current!.lastUsedProductNumber
  );

  const [categories, setCategories] = useState<CategorySection[]>(() => {
    try {
      const saved = localStorage.getItem('creative_layers_categories');
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error(e);
    }
    return INITIAL_CATEGORIES;
  });

  const [businessProfile, setBusinessProfile] = useState<BusinessProfile>(() => {
    try {
      const saved = localStorage.getItem('creative_layers_business_profile');
      if (saved) return { ...DEFAULT_BUSINESS_PROFILE, ...JSON.parse(saved) };
    } catch (e) {
      console.error(e);
    }
    return DEFAULT_BUSINESS_PROFILE;
  });

  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('creative_layers_favorites');
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error(e);
    }
    return ['cl-001', 'cl-003', 'cl-005'];
  });

  const [pdfList, setPdfList] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('creative_layers_pdf_list');
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error(e);
    }
    return ['cl-001', 'cl-002', 'cl-003', 'cl-005'];
  });

  const [draftOrder, setDraftOrder] = useState<DraftOrderItem[]>(() => {
    try {
      const saved = localStorage.getItem('creative_layers_draft_order');
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error(e);
    }
    return [];
  });

  const [orderNotes, setOrderNotes] = useState<OrderNote[]>(() => {
    try {
      const saved = localStorage.getItem('creative_layers_order_notes');
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error(e);
    }
    return INITIAL_ORDER_NOTES;
  });

  const initialHashProductId =
    typeof window !== 'undefined' && window.location.hash.startsWith('#/product_detail/')
      ? decodeURIComponent(window.location.hash.slice('#/product_detail/'.length))
      : null;

  const [activeTab, setActiveTab] = useState<AppTab>(() =>
    initialHashProductId ? 'product_detail' : 'catalogue'
  );
  const [searchTerm, setSearchTerm] = useState('');
  const [catalogueCategory, setCatalogueCategory] = useState<string>('All');
  const [catalogueViewMode, setCatalogueViewMode] = useState<'grid' | 'list'>('grid');
  const [selectedProductId, setSelectedProductId] = useState<string | null>(initialHashProductId);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [sharingProduct, setSharingProduct] = useState<Product | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<OrderNote | null>(null);
  const [prefillDraftForNoteEdit, setPrefillDraftForNoteEdit] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState<string | null>(null);
  const snackbarTimerRef = useRef<number | null>(null);
  const savedDashboardScrollRef = useRef<number>(0);
  const returnTabRef = useRef<AppTab>('catalogue');

  useEffect(() => {
    const syncFromHash = () => {
      const hash = window.location.hash;
      if (hash.startsWith('#/product_detail/')) {
        const id = decodeURIComponent(hash.slice('#/product_detail/'.length));
        setSelectedProductId(id);
        setActiveTab('product_detail');
      } else if (activeTab === 'product_detail') {
        const targetTab = returnTabRef.current || 'catalogue';
        setActiveTab(targetTab);
        setSelectedProductId(null);
        if (targetTab === 'catalogue') {
          requestAnimationFrame(() => {
            window.scrollTo({ top: savedDashboardScrollRef.current });
          });
        }
      }
    };
    window.addEventListener('popstate', syncFromHash);
    window.addEventListener('hashchange', syncFromHash);
    return () => {
      window.removeEventListener('popstate', syncFromHash);
      window.removeEventListener('hashchange', syncFromHash);
    };
  }, [activeTab]);

  const handleOpenProductDetail = (product: Product, fromTab: AppTab = activeTab) => {
    if (fromTab === 'catalogue') {
      savedDashboardScrollRef.current = window.scrollY;
    }
    returnTabRef.current = fromTab === 'product_detail' ? 'catalogue' : fromTab;
    setSelectedProductId(product.id);
    setActiveTab('product_detail');
    window.history.pushState(
      { route: 'product_detail', id: product.id },
      '',
      `#/product_detail/${encodeURIComponent(product.id)}`
    );
  };

  const handleBackFromProductDetail = () => {
    const targetTab = returnTabRef.current || 'catalogue';
    setActiveTab(targetTab);
    setSelectedProductId(null);
    if (window.location.hash.startsWith('#/product_detail/')) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    if (targetTab === 'catalogue') {
      requestAnimationFrame(() => {
        window.scrollTo({ top: savedDashboardScrollRef.current });
      });
    }
  };

  const showSnackbar = (message: string) => {
    setSnackbarMessage(message);
    if (snackbarTimerRef.current) {
      window.clearTimeout(snackbarTimerRef.current);
    }
    snackbarTimerRef.current = window.setTimeout(() => {
      setSnackbarMessage(null);
    }, 2600);
  };

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('creative_layers_products', JSON.stringify(products));
    } catch (e) {
      console.error(e);
    }
  }, [products]);

  useEffect(() => {
    try {
      localStorage.setItem(LAST_PRODUCT_NUMBER_KEY, String(lastUsedProductNumber));
    } catch (e) {
      console.error(e);
    }
  }, [lastUsedProductNumber]);

  useEffect(() => {
    try {
      localStorage.setItem('creative_layers_categories', JSON.stringify(categories));
    } catch (e) {
      console.error(e);
    }
  }, [categories]);

  useEffect(() => {
    try {
      localStorage.setItem('creative_layers_business_profile', JSON.stringify(businessProfile));
    } catch (e) {
      console.error(e);
    }
  }, [businessProfile]);

  useEffect(() => {
    try {
      localStorage.setItem('creative_layers_favorites', JSON.stringify(favorites));
    } catch (e) {
      console.error(e);
    }
  }, [favorites]);

  useEffect(() => {
    try {
      localStorage.setItem('creative_layers_pdf_list', JSON.stringify(pdfList));
    } catch (e) {
      console.error(e);
    }
  }, [pdfList]);

  useEffect(() => {
    try {
      localStorage.setItem('creative_layers_draft_order', JSON.stringify(draftOrder));
    } catch (e) {
      console.error(e);
    }
  }, [draftOrder]);

  useEffect(() => {
    try {
      localStorage.setItem('creative_layers_order_notes', JSON.stringify(orderNotes));
    } catch (e) {
      console.error(e);
    }
  }, [orderNotes]);

  const handleToggleFavorite = (id: string) => {
    setFavorites(prev =>
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const handleAddToPdfList = (product: Product) => {
    if (!pdfList.includes(product.id)) {
      setPdfList(prev => [...prev, product.id]);
    }
    showSnackbar('Added to PDF queue');
  };

  const handleRemoveFromPdfList = (id: string) => {
    setPdfList(prev => prev.filter(i => i !== id));
  };

  const handleClearPdfList = () => {
    setPdfList([]);
  };

  const handleAddAllToPdf = () => {
    setPdfList(products.map(p => p.id));
  };

  const maxExistingProductNumber = products.reduce(
    (max, p) => (typeof p.productNumber === 'number' && p.productNumber > max ? p.productNumber : max),
    0
  );
  const nextProductNumber = Math.max(lastUsedProductNumber, maxExistingProductNumber) + 1;

  const handleAddProduct = (newProduct: Product) => {
    const assignedNumber =
      Math.max(lastUsedProductNumber, maxExistingProductNumber) + 1;
    const finalized: Product = {
      ...newProduct,
      productNumber: assignedNumber,
    };
    setProducts(prev => [finalized, ...prev]);
    setLastUsedProductNumber(assignedNumber);
    showSnackbar('Product added to catalogue');
  };

  const handleUpdateProduct = (updated: Product) => {
    setProducts(prev =>
      prev.map(p => (p.id === updated.id ? { ...updated, productNumber: p.productNumber } : p))
    );
    setDraftOrder(prev =>
      prev.map(item =>
        item.productId === updated.id
          ? {
              ...item,
              productName: updated.name,
              price: updated.price,
              imageUrl: updated.imageUrl,
              category: updated.category || 'Uncategorized',
            }
          : item
      )
    );
    showSnackbar('Product updated');
  };

  const handleDeleteProduct = (target: Product) => {
    setProducts(prev => prev.filter(p => p.id !== target.id));
    setFavorites(prev => prev.filter(id => id !== target.id));
    setPdfList(prev => prev.filter(id => id !== target.id));
    setDraftOrder(prev => prev.filter(item => item.productId !== target.id));
    if (selectedProductId === target.id) {
      handleBackFromProductDetail();
    }
    showSnackbar('Product deleted');
  };

  const handleSaveBusinessProfile = (updated: BusinessProfile) => {
    setBusinessProfile(updated);
    showSnackbar('Business profile saved');
  };

  const handleRestoreBackup = (restored: BackupAppPayload) => {
    const migrated = migrateProductsWithIds(
      restored.products ?? [],
      typeof restored.lastUsedProductNumber === 'number' ? restored.lastUsedProductNumber : 0
    );
    setProducts(migrated.products);
    setLastUsedProductNumber(migrated.lastUsedProductNumber);
    setCategories(restored.categories);
    setOrderNotes(restored.orderNotes);
    setBusinessProfile(restored.businessProfile);
    setFavorites(restored.favorites);
    setPdfList(restored.pdfList);
    // Reset transient app state as part of clean restore restart
    setDraftOrder([]);
    setSearchTerm('');
    setSelectedProductId(null);
    setSharingProduct(null);
    setEditingNote(null);
    setPrefillDraftForNoteEdit(false);
    setActiveTab('catalogue');
    showSnackbar('Backup restored and app state refreshed');
  };

  // Section / Category management
  const handleAddCategory = (name: string): { ok: boolean; error?: string } => {
    const trimmed = name.trim();
    if (!trimmed) {
      return { ok: false, error: 'Section name cannot be empty.' };
    }
    if (trimmed.toLowerCase() === 'uncategorized' || trimmed.toLowerCase() === 'all') {
      return { ok: false, error: `"${trimmed}" is a reserved section name.` };
    }
    if (categories.some(c => c.name.toLowerCase() === trimmed.toLowerCase())) {
      return { ok: false, error: `Section "${trimmed}" already exists.` };
    }

    const maxOrder = categories.reduce((max, c) => Math.max(max, c.sortOrder), -1);
    const created: CategorySection = {
      id: `cat-${Date.now()}`,
      name: trimmed,
      sortOrder: maxOrder + 1,
    };
    setCategories(prev => [...prev, created]);
    showSnackbar(`Section "${trimmed}" added`);
    return { ok: true };
  };

  const handleRenameCategory = (id: string, newName: string): { ok: boolean; error?: string } => {
    const trimmed = newName.trim();
    if (!trimmed) {
      return { ok: false, error: 'Section name cannot be empty.' };
    }
    if (trimmed.toLowerCase() === 'uncategorized' || trimmed.toLowerCase() === 'all') {
      return { ok: false, error: `"${trimmed}" is a reserved section name.` };
    }
    if (categories.some(c => c.id !== id && c.name.toLowerCase() === trimmed.toLowerCase())) {
      return { ok: false, error: `Section "${trimmed}" already exists.` };
    }

    const existing = categories.find(c => c.id === id);
    if (!existing) {
      return { ok: false, error: 'Section not found.' };
    }

    const oldName = existing.name;
    setCategories(prev => prev.map(c => (c.id === id ? { ...c, name: trimmed } : c)));
    setProducts(prev =>
      prev.map(p => (p.category === oldName ? { ...p, category: trimmed } : p))
    );
    showSnackbar(`Renamed section to "${trimmed}"`);
    return { ok: true };
  };

  const handleDeleteCategory = (id: string) => {
    const target = categories.find(c => c.id === id);
    if (!target) return;

    setCategories(prev =>
      prev
        .filter(c => c.id !== id)
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map((c, idx) => ({ ...c, sortOrder: idx }))
    );

    // Deleting a section must NOT delete products; move them to Uncategorized
    setProducts(prev =>
      prev.map(p => (p.category === target.name ? { ...p, category: 'Uncategorized' } : p))
    );
    showSnackbar(`Deleted "${target.name}". Products moved to Uncategorized`);
  };

  const handleReorderCategories = (fromIndex: number, toIndex: number) => {
    const sorted = [...categories].sort((a, b) => a.sortOrder - b.sortOrder);
    if (
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= sorted.length ||
      toIndex >= sorted.length ||
      fromIndex === toIndex
    ) {
      return;
    }
    const [moved] = sorted.splice(fromIndex, 1);
    sorted.splice(toIndex, 0, moved);
    setCategories(sorted.map((c, idx) => ({ ...c, sortOrder: idx })));
  };

  // Shared Draft Order Note Cart handlers
  const handleAddToOrderNote = (product: Product) => {
    setDraftOrder(prev => {
      const existing = prev.find(item => item.productId === product.id);
      if (existing) {
        return prev.map(item =>
          item.productId === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [
        ...prev,
        {
          productId: product.id,
          productName: product.name,
          price: product.price,
          imageUrl: product.imageUrl,
          category: product.category || 'Uncategorized',
          quantity: 1,
        },
      ];
    });
    showSnackbar('Added to order note');
  };

  const handleUpdateDraftQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      setDraftOrder(prev => prev.filter(item => item.productId !== productId));
      return;
    }
    setDraftOrder(prev =>
      prev.map(item =>
        item.productId === productId ? { ...item, quantity } : item
      )
    );
  };

  const handleRemoveDraftItem = (productId: string) => {
    setDraftOrder(prev => prev.filter(item => item.productId !== productId));
  };

  const handleClearDraft = () => {
    setDraftOrder([]);
  };

  const handleSaveAsOrderNote = (customerName: string, phone: string, note: string) => {
    if (draftOrder.length === 0) return;

    const newNote: OrderNote = {
      id: `note-${Date.now()}`,
      customerName: customerName.trim() || 'Walk-in Customer',
      phone: phone.trim(),
      note: note.trim(),
      status: 'PENDING',
      createdAt: Date.now(),
      items: draftOrder.map((item, idx) => ({
        id: `item-${Date.now()}-${idx}`,
        productId: item.productId,
        productNameSnapshot: item.productName,
        priceSnapshot: item.price,
        quantity: item.quantity,
      })),
    };

    setOrderNotes(prev => [newNote, ...prev]);
    setDraftOrder([]);
    showSnackbar('Saved as order note');
  };

  const handleOpenCreateNote = (fromDraft = false) => {
    setEditingNote(null);
    setPrefillDraftForNoteEdit(fromDraft);
    setActiveTab('note_edit');
  };

  const handleOpenEditNote = (note: OrderNote) => {
    setEditingNote(note);
    setPrefillDraftForNoteEdit(false);
    setActiveTab('note_edit');
  };

  const handleSaveOrderNoteFromEditor = (savedNote: OrderNote, clearDraftAfter: boolean) => {
    setOrderNotes(prev => {
      const exists = prev.some(n => n.id === savedNote.id);
      if (exists) {
        return prev.map(n => (n.id === savedNote.id ? savedNote : n));
      }
      return [savedNote, ...prev];
    });
    if (clearDraftAfter) {
      setDraftOrder([]);
    }
    setEditingNote(null);
    setPrefillDraftForNoteEdit(false);
    setActiveTab('notes');
    showSnackbar('Order note saved');
  };

  const handleToggleOrderStatus = (noteId: string) => {
    setOrderNotes(prev =>
      prev.map(n =>
        n.id === noteId
          ? { ...n, status: n.status === 'PENDING' ? 'DONE' : 'PENDING' }
          : n
      )
    );
  };

  const handleDeleteOrderNote = (noteId: string) => {
    setOrderNotes(prev => prev.filter(n => n.id !== noteId));
    showSnackbar('Order note deleted');
  };

  const draftCount = draftOrder.reduce((sum, item) => sum + item.quantity, 0);
  const pendingNotesCount = orderNotes.filter(n => n.status === 'PENDING').length;

  if (activeTab === 'showcase') {
    return (
      <ShowcaseScreen
        products={products}
        categories={categories}
        businessProfile={businessProfile}
        onExitShowcase={() => setActiveTab('catalogue')}
      />
    );
  }

  const detailProduct =
    selectedProductId ? products.find(p => p.id === selectedProductId) ?? null : null;

  const showBottomBar =
    activeTab === 'catalogue' ||
    activeTab === 'notes' ||
    activeTab === 'categories' ||
    activeTab === 'profile';

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans antialiased selection:bg-[#1E6FEB] selection:text-white">
      {activeTab === 'product_detail' ? (
        <ProductDetailScreen
          product={detailProduct}
          onBack={handleBackFromProductDetail}
          onEdit={(prod) => {
            setEditingProduct(prod);
            setIsAddModalOpen(true);
          }}
          onShare={setSharingProduct}
          onDelete={handleDeleteProduct}
          onAddToOrderNote={handleAddToOrderNote}
        />
      ) : (
        <>
          {activeTab !== 'catalogue' && (
            <Header
              setActiveTab={setActiveTab}
              businessProfile={businessProfile}
            />
          )}

          <main className={`flex-1 max-w-7xl w-full mx-auto ${activeTab === 'catalogue' ? 'pt-0 px-0 sm:px-4' : 'pt-5 px-4 sm:px-6 lg:px-8'} ${showBottomBar ? 'pb-24' : 'pb-12'}`}>
            {activeTab === 'catalogue' && (
              <CatalogueScreen
                products={products}
                categories={categories}
                businessProfile={businessProfile}
                selectedCategory={catalogueCategory}
                onSelectCategory={setCatalogueCategory}
                viewMode={catalogueViewMode}
                onViewModeChange={setCatalogueViewMode}
                onSelectProduct={(prod) => handleOpenProductDetail(prod, 'catalogue')}
                onOpenAddProduct={() => {
                  setEditingProduct(null);
                  setIsAddModalOpen(true);
                }}
                searchTerm={searchTerm}
                onSearchChange={setSearchTerm}
              />
            )}

        {activeTab === 'notes' && (
          <NotesScreen
            orderNotes={orderNotes}
            draftCount={draftCount}
            onCreateNote={handleOpenCreateNote}
            onEditNote={handleOpenEditNote}
            onToggleStatus={handleToggleOrderStatus}
            onDeleteNote={handleDeleteOrderNote}
            onBackToCatalogue={() => setActiveTab('catalogue')}
          />
        )}

        {activeTab === 'note_edit' && (
          <NoteEditScreen
            existingNote={editingNote}
            products={products}
            draftItems={draftOrder}
            initialPrefillFromDraft={prefillDraftForNoteEdit}
            onSaveNote={handleSaveOrderNoteFromEditor}
            onCancel={() => {
              setEditingNote(null);
              setPrefillDraftForNoteEdit(false);
              setActiveTab('notes');
            }}
          />
        )}

        {activeTab === 'categories' && (
          <CategoriesScreen
            categories={categories}
            products={products}
            onAddCategory={handleAddCategory}
            onRenameCategory={handleRenameCategory}
            onDeleteCategory={handleDeleteCategory}
            onReorderCategories={handleReorderCategories}
            onBackToCatalogue={() => setActiveTab('catalogue')}
          />
        )}

        {activeTab === 'profile' && (
          <ProfileScreen
            profile={businessProfile}
            backupPayload={{
              products,
              categories,
              orderNotes,
              businessProfile,
              favorites,
              pdfList,
              lastUsedProductNumber,
            }}
            onSaveProfile={handleSaveBusinessProfile}
            onRestoreBackup={handleRestoreBackup}
            onShowFeedback={showSnackbar}
            onOpenPdfBuilder={() => setActiveTab('pdf')}
            onEnterShowcase={() => setActiveTab('showcase')}
          />
        )}

        {activeTab === 'draft_order' && (
          <DraftOrderScreen
            draftItems={draftOrder}
            orderNotes={orderNotes}
            onUpdateQuantity={handleUpdateDraftQuantity}
            onRemoveItem={handleRemoveDraftItem}
            onClearDraft={handleClearDraft}
            onSaveAsOrderNote={handleSaveAsOrderNote}
            onOpenInNoteEditor={() => handleOpenCreateNote(true)}
            onOpenNotesTab={() => setActiveTab('notes')}
            onToggleOrderStatus={handleToggleOrderStatus}
            onDeleteOrderNote={handleDeleteOrderNote}
            onBackToCatalogue={() => setActiveTab('catalogue')}
          />
        )}

        {activeTab === 'edit_delete' && (
          <EditDeleteInspectorScreen
            onBackToCatalogue={() => setActiveTab('catalogue')}
          />
        )}

        {activeTab === 'detail' && (
          <ProductDetailInspectorScreen
            products={products}
            businessProfile={businessProfile}
            onAddToOrderNote={handleAddToOrderNote}
            onShareProduct={setSharingProduct}
            onBackToCatalogue={() => setActiveTab('catalogue')}
          />
        )}

        {activeTab === 'add_product' && (
          <AddProductInspectorScreen
            categories={categories}
            onAddCategory={handleAddCategory}
            onBackToCatalogue={() => setActiveTab('catalogue')}
          />
        )}

        {activeTab === 'search' && (
          <SearchFilterInspectorScreen
            products={products}
            categories={categories}
            onAddToOrderNote={handleAddToOrderNote}
            onShareProduct={setSharingProduct}
            onBackToCatalogue={() => setActiveTab('catalogue')}
          />
        )}

        {activeTab === 'home' && (
          <HomeInspectorScreen
            products={products}
            businessProfile={businessProfile}
            draftCount={draftCount}
            onOpenDraftOrder={() => setActiveTab('draft_order')}
            onAddToOrderNote={handleAddToOrderNote}
            onShareProduct={setSharingProduct}
            onOpenPdfBuilder={() => setActiveTab('pdf')}
            onEnterShowcase={() => setActiveTab('showcase')}
            onBackToCatalogue={() => setActiveTab('catalogue')}
          />
        )}

        {activeTab === 'favorites' && (
          <FavoritesScreen
            products={products}
            favorites={favorites}
            onToggleFavorite={handleToggleFavorite}
            onSelectProduct={(prod) => handleOpenProductDetail(prod, 'favorites')}
            onAddToOrderNote={handleAddToOrderNote}
            onShareProduct={setSharingProduct}
            onBackToCatalogue={() => setActiveTab('catalogue')}
          />
        )}

        {activeTab === 'pdf' && (
          <PdfBuilderScreen
            products={products}
            categories={categories}
            pdfList={pdfList}
            businessProfile={businessProfile}
            onRemoveFromPdfList={handleRemoveFromPdfList}
            onClearPdfList={handleClearPdfList}
            onAddAllToPdf={handleAddAllToPdf}
            onShowFeedback={showSnackbar}
          />
        )}

        {activeTab === 'design' && (
          <DesignSystemScreen
            onBackToCatalogue={() => setActiveTab('catalogue')}
          />
        )}

        {activeTab === 'roomdb' && (
          <RoomDatabaseInspectorScreen
            onBackToCatalogue={() => setActiveTab('catalogue')}
          />
        )}

        {activeTab === 'storage' && (
          <ImageStorageInspectorScreen
            onBackToCatalogue={() => setActiveTab('catalogue')}
          />
        )}

        {activeTab === 'repos' && (
          <RepositoriesInspectorScreen
            onBackToCatalogue={() => setActiveTab('catalogue')}
          />
        )}

        {activeTab === 'nav' && (
          <NavigationInspectorScreen
            onBackToCatalogue={() => setActiveTab('catalogue')}
          />
        )}

        {activeTab === 'android' && (
          <AndroidSpecScreen
            onBackToCatalogue={() => setActiveTab('catalogue')}
          />
        )}
          </main>
        </>
      )}

      {/* WhatsApp Multi-Image Share Sheet */}
      <WhatsAppShareModal
        product={sharingProduct}
        businessProfile={businessProfile}
        onClose={() => setSharingProduct(null)}
        onShareSuccess={showSnackbar}
      />

      {/* Add / Edit Product Modal */}
      <AddProductModal
        isOpen={isAddModalOpen}
        onClose={() => {
          setIsAddModalOpen(false);
          setEditingProduct(null);
        }}
        categories={categories}
        editingProduct={editingProduct}
        nextProductNumber={nextProductNumber}
        onAddCategory={handleAddCategory}
        onAddProduct={handleAddProduct}
        onUpdateProduct={handleUpdateProduct}
      />

      {/* Global Snackbar Toast */}
      {snackbarMessage && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 flex items-center space-x-2.5 px-5 py-3 bg-slate-900 border border-[#1E6FEB] text-white text-sm font-semibold rounded-2xl shadow-2xl shadow-blue-900/40 animate-fadeIn">
          <CheckCircle2 className="w-4 h-4 text-[#1E6FEB] flex-shrink-0" />
          <span>{snackbarMessage}</span>
          {snackbarMessage === 'Added to order note' && (
            <button
              onClick={() => {
                setSnackbarMessage(null);
                setActiveTab('draft_order');
              }}
              className="ml-2 text-xs font-bold text-blue-400 hover:text-blue-300 underline"
            >
              View Draft ({draftCount})
            </button>
          )}
        </div>
      )}

      {/* Bottom Navigation Bar (Catalogue, Notes, Categories, Profile) */}
      {showBottomBar && (
        <nav
          aria-label="Primary navigation"
          className="fixed bottom-0 inset-x-0 z-40 bg-slate-900/95 backdrop-blur border-t border-slate-800"
        >
          <div className="max-w-3xl mx-auto grid grid-cols-4 h-16">
            <button
              type="button"
              onClick={() => setActiveTab('catalogue')}
              className={`flex flex-col items-center justify-center space-y-1 text-xs font-semibold transition-colors ${
                activeTab === 'catalogue' ? 'text-[#1E6FEB]' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <LayoutGrid className="w-5 h-5" />
              <span>Catalogue</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('notes')}
              className={`relative flex flex-col items-center justify-center space-y-1 text-xs font-semibold transition-colors ${
                activeTab === 'notes' ? 'text-[#1E6FEB]' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <div className="relative">
                <ClipboardList className="w-5 h-5" />
                {pendingNotesCount > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-amber-500 text-slate-950 text-[10px] font-bold flex items-center justify-center">
                    {pendingNotesCount}
                  </span>
                )}
              </div>
              <span>Notes</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('categories')}
              className={`flex flex-col items-center justify-center space-y-1 text-xs font-semibold transition-colors ${
                activeTab === 'categories' ? 'text-[#1E6FEB]' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <FolderKanban className="w-5 h-5" />
              <span>Categories</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('profile')}
              className={`flex flex-col items-center justify-center space-y-1 text-xs font-semibold transition-colors ${
                activeTab === 'profile' ? 'text-[#1E6FEB]' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Store className="w-5 h-5" />
              <span>Profile</span>
            </button>
          </div>
        </nav>
      )}
    </div>
  );
}
