import React, { useState } from 'react';
import { Database, Table, Cpu, CheckCircle, Code, ArrowLeft, Layers, FileText, User } from 'lucide-react';

interface RoomDatabaseInspectorScreenProps {
  onBackToCatalogue: () => void;
}

export const RoomDatabaseInspectorScreen: React.FC<RoomDatabaseInspectorScreenProps> = ({ onBackToCatalogue }) => {
  const [activeTable, setActiveTable] = useState<'categories' | 'products' | 'images' | 'notes' | 'profile'>('categories');

  const seedCategories = [
    { id: 1, name: 'Keychains', sortOrder: 1 },
    { id: 2, name: 'Figurines', sortOrder: 2 },
    { id: 3, name: 'Utility', sortOrder: 3 },
    { id: 4, name: 'Custom', sortOrder: 4 }
  ];

  const seedProducts = [
    { id: 1, name: 'Planetary Gearbox Assembly 5:1', caption: 'Functional mechanical gear reduction', price: 4500.0, categoryId: 3, createdAt: Date.now() },
    { id: 2, name: 'Articulated Crystal Dragon', caption: 'Flexible print-in-place toy', price: 3800.0, categoryId: 2, createdAt: Date.now() },
    { id: 3, name: 'Custom Name Keychain', caption: 'Personalized durable PLA keychain', price: 450.0, categoryId: 1, createdAt: Date.now() },
    { id: 4, name: 'Modular Cable Raceway', caption: 'Under desk organization kit', price: 2400.0, categoryId: 3, createdAt: Date.now() }
  ];

  const seedImages = [
    { id: 1, productId: 1, filePath: 'images/gearbox_01.jpg', position: 0 },
    { id: 2, productId: 2, filePath: 'images/dragon_01.jpg', position: 0 },
    { id: 3, productId: 3, filePath: 'images/keychain_01.jpg', position: 0 }
  ];

  const seedNotes = [
    { id: 1, customerName: 'Rahul Sharma', phone: '+91 98765 43210', note: 'Urgent PLA black keychain order for tech event', status: 'PENDING', createdAt: Date.now() }
  ];

  const seedProfile = {
    id: 1,
    name: 'Creative Layers',
    logoPath: 'assets/logo.png',
    phone: '+91 98765 43210',
    address: '3D Printing Studio, Tech Hub, India'
  };

  return (
    <div className="space-y-6 pb-16 text-slate-200">
      {/* Header */}
      <div className="flex items-center justify-between bg-slate-900 border border-slate-800 p-6 rounded-3xl shadow-xl">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 rounded-2xl bg-indigo-600/20 border border-indigo-500/40 flex items-center justify-center text-indigo-400">
            <Database className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-white">Room Database Schema Inspector</h1>
            <p className="text-xs text-slate-400">SQLite persistence, Entities, DAOs, Relations & First-Launch Seed Data</p>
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
      <div className="bg-gradient-to-r from-indigo-950/40 via-slate-900 to-slate-900 border border-indigo-500/30 p-6 rounded-3xl space-y-3">
        <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/30 text-indigo-300 text-xs font-semibold">
          <CheckCircle className="w-3.5 h-3.5 text-indigo-400" />
          <span>Database Name: creative_layers_catalogue.db (Version 1)</span>
        </div>
        <p className="text-sm text-slate-300">
          Includes CASCADE deletion on <code className="text-indigo-300 bg-indigo-950/60 px-2 py-0.5 rounded font-mono">ProductImage</code> and <code className="text-indigo-300 bg-indigo-950/60 px-2 py-0.5 rounded font-mono">OrderNoteItem</code>, reactive Flow DAOs, and safe migrations without destructive fallback.
        </p>
      </div>

      {/* Table Selector Tabs */}
      <div className="flex overflow-x-auto space-x-2 pb-2">
        <button
          onClick={() => setActiveTable('categories')}
          className={`px-4 py-2 text-xs font-semibold rounded-xl transition-all whitespace-nowrap ${
            activeTable === 'categories' ? 'bg-indigo-600 text-white shadow' : 'bg-slate-900 text-slate-300 border border-slate-800'
          }`}
        >
          Categories (Seeded)
        </button>
        <button
          onClick={() => setActiveTable('products')}
          className={`px-4 py-2 text-xs font-semibold rounded-xl transition-all whitespace-nowrap ${
            activeTable === 'products' ? 'bg-indigo-600 text-white shadow' : 'bg-slate-900 text-slate-300 border border-slate-800'
          }`}
        >
          Products & Relations
        </button>
        <button
          onClick={() => setActiveTable('images')}
          className={`px-4 py-2 text-xs font-semibold rounded-xl transition-all whitespace-nowrap ${
            activeTable === 'images' ? 'bg-indigo-600 text-white shadow' : 'bg-slate-900 text-slate-300 border border-slate-800'
          }`}
        >
          Product Images (CASCADE)
        </button>
        <button
          onClick={() => setActiveTable('notes')}
          className={`px-4 py-2 text-xs font-semibold rounded-xl transition-all whitespace-nowrap ${
            activeTable === 'notes' ? 'bg-indigo-600 text-white shadow' : 'bg-slate-900 text-slate-300 border border-slate-800'
          }`}
        >
          Order Notes
        </button>
        <button
          onClick={() => setActiveTable('profile')}
          className={`px-4 py-2 text-xs font-semibold rounded-xl transition-all whitespace-nowrap ${
            activeTable === 'profile' ? 'bg-indigo-600 text-white shadow' : 'bg-slate-900 text-slate-300 border border-slate-800'
          }`}
        >
          Business Profile (id=1)
        </button>
      </div>

      {/* Table Viewer */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 overflow-x-auto">
        {activeTable === 'categories' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white flex items-center space-x-2">
                <Table className="w-4 h-4 text-indigo-400" />
                <span>Table: categories (Seeded on first launch)</span>
              </h3>
              <span className="text-xs text-indigo-400 bg-indigo-950/60 px-2.5 py-1 rounded-lg border border-indigo-500/30">4 Records</span>
            </div>
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="pb-3">id</th>
                  <th className="pb-3">name</th>
                  <th className="pb-3">sortOrder</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {seedCategories.map(c => (
                  <tr key={c.id}>
                    <td className="py-3 font-mono text-indigo-300">{c.id}</td>
                    <td className="py-3 font-semibold text-white">{c.name}</td>
                    <td className="py-3 font-mono text-slate-400">{c.sortOrder}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeTable === 'products' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white flex items-center space-x-2">
                <Table className="w-4 h-4 text-indigo-400" />
                <span>Table: products (with ProductWithImages Relation)</span>
              </h3>
              <span className="text-xs text-indigo-400 bg-indigo-950/60 px-2.5 py-1 rounded-lg border border-indigo-500/30">4 Records</span>
            </div>
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="pb-3">id</th>
                  <th className="pb-3">name</th>
                  <th className="pb-3">caption</th>
                  <th className="pb-3">price (₹)</th>
                  <th className="pb-3">categoryId</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {seedProducts.map(p => (
                  <tr key={p.id}>
                    <td className="py-3 font-mono text-indigo-300">{p.id}</td>
                    <td className="py-3 font-semibold text-white">{p.name}</td>
                    <td className="py-3 text-slate-400">{p.caption}</td>
                    <td className="py-3 font-mono text-emerald-400">₹{(p.price ?? 0).toLocaleString('en-IN')}</td>
                    <td className="py-3 font-mono text-indigo-300">{p.categoryId}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeTable === 'images' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white flex items-center space-x-2">
                <Table className="w-4 h-4 text-indigo-400" />
                <span>Table: product_images (Foreign Key with CASCADE delete)</span>
              </h3>
              <span className="text-xs text-indigo-400 bg-indigo-950/60 px-2.5 py-1 rounded-lg border border-indigo-500/30">3 Records</span>
            </div>
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="pb-3">id</th>
                  <th className="pb-3">productId (FK)</th>
                  <th className="pb-3">filePath</th>
                  <th className="pb-3">position</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {seedImages.map(img => (
                  <tr key={img.id}>
                    <td className="py-3 font-mono text-indigo-300">{img.id}</td>
                    <td className="py-3 font-mono text-purple-400">{img.productId}</td>
                    <td className="py-3 font-mono text-slate-300">{img.filePath}</td>
                    <td className="py-3 font-mono text-slate-400">{img.position}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeTable === 'notes' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white flex items-center space-x-2">
                <Table className="w-4 h-4 text-indigo-400" />
                <span>Table: order_notes (with OrderNoteWithItems Relation)</span>
              </h3>
              <span className="text-xs text-indigo-400 bg-indigo-950/60 px-2.5 py-1 rounded-lg border border-indigo-500/30">1 Record</span>
            </div>
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="pb-3">id</th>
                  <th className="pb-3">customerName</th>
                  <th className="pb-3">phone</th>
                  <th className="pb-3">note</th>
                  <th className="pb-3">status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {seedNotes.map(n => (
                  <tr key={n.id}>
                    <td className="py-3 font-mono text-indigo-300">{n.id}</td>
                    <td className="py-3 font-semibold text-white">{n.customerName}</td>
                    <td className="py-3 font-mono text-slate-300">{n.phone}</td>
                    <td className="py-3 text-slate-400">{n.note}</td>
                    <td className="py-3 font-bold text-amber-400">{n.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeTable === 'profile' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white flex items-center space-x-2">
                <Table className="w-4 h-4 text-indigo-400" />
                <span>Table: business_profile (Singleton id=1)</span>
              </h3>
              <span className="text-xs text-indigo-400 bg-indigo-950/60 px-2.5 py-1 rounded-lg border border-indigo-500/30">1 Record</span>
            </div>
            <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 font-mono text-xs text-indigo-300 space-y-2">
              <p>id: <span className="text-white">{seedProfile.id}</span></p>
              <p>name: <span className="text-white">{seedProfile.name}</span></p>
              <p>logoPath: <span className="text-white">{seedProfile.logoPath || 'null'}</span></p>
              <p>phone: <span className="text-white">{seedProfile.phone}</span></p>
              <p>address: <span className="text-white">{seedProfile.address}</span></p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
