import React from 'react';
import { Smartphone, CheckCircle, Code, Layers, Database, Cpu, FolderTree, ArrowLeft } from 'lucide-react';

interface AndroidSpecScreenProps {
  onBackToCatalogue: () => void;
}

export const AndroidSpecScreen: React.FC<AndroidSpecScreenProps> = ({ onBackToCatalogue }) => {
  return (
    <div className="space-y-6 pb-16 text-slate-200">
      {/* Header */}
      <div className="flex items-center justify-between bg-slate-900 border border-slate-800 p-6 rounded-3xl shadow-xl">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 rounded-2xl bg-purple-600/20 border border-purple-500/40 flex items-center justify-center text-purple-400">
            <Smartphone className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-white">Android Project Architecture Spec</h1>
            <p className="text-xs text-slate-400">Native Android, Kotlin, Jetpack Compose, Room DB & MVVM Foundation</p>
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
      <div className="bg-gradient-to-r from-purple-950/40 via-slate-900 to-slate-900 border border-purple-500/30 p-8 rounded-3xl space-y-4">
        <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/30 text-purple-300 text-xs font-semibold">
          <CheckCircle className="w-3.5 h-3.5 text-purple-400" />
          <span>Gradle Project Skeleton Configured Successfully</span>
        </div>
        <h2 className="text-xl font-bold text-white">Project: ProductCatalogue ("Creative Layers Catalogue")</h2>
        <p className="text-sm text-slate-300 leading-relaxed">
          Package name: <code className="text-purple-300 bg-purple-950/60 px-2 py-0.5 rounded border border-purple-500/30">com.creativelayers.catalogue</code>. 
          Configured as an offline-only, single-activity MVVM native Android application with zero networking, zero login, and zero payments required.
        </p>
      </div>

      {/* Grid of Architecture Highlights */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Tech Stack */}
        <div className="bg-slate-900/80 border border-slate-800 p-6 rounded-3xl space-y-4">
          <div className="w-10 h-10 rounded-xl bg-cyan-500/20 border border-cyan-500/40 flex items-center justify-center text-cyan-400">
            <Cpu className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-base text-white">Tech Stack & SDKs</h3>
          <ul className="space-y-2 text-xs text-slate-300">
            <li className="flex items-center justify-between py-1 border-b border-slate-800">
              <span className="text-slate-400">minSdk / targetSdk:</span>
              <span className="font-semibold text-white">24 / 35</span>
            </li>
            <li className="flex items-center justify-between py-1 border-b border-slate-800">
              <span className="text-slate-400">UI Toolkit:</span>
              <span className="font-semibold text-cyan-400">Jetpack Compose + Material 3</span>
            </li>
            <li className="flex items-center justify-between py-1 border-b border-slate-800">
              <span className="text-slate-400">Navigation:</span>
              <span className="font-semibold text-white">Navigation Compose</span>
            </li>
            <li className="flex items-center justify-between py-1 border-b border-slate-800">
              <span className="text-slate-400">Image Loading:</span>
              <span className="font-semibold text-white">Coil Compose</span>
            </li>
            <li className="flex items-center justify-between py-1">
              <span className="text-slate-400">Concurrency:</span>
              <span className="font-semibold text-white">Coroutines & Kotlin Flow</span>
            </li>
          </ul>
        </div>

        {/* Database & Room */}
        <div className="bg-slate-900/80 border border-slate-800 p-6 rounded-3xl space-y-4">
          <div className="w-10 h-10 rounded-xl bg-indigo-500/20 border border-indigo-500/40 flex items-center justify-center text-indigo-400">
            <Database className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-base text-white">Room Database & KSP</h3>
          <ul className="space-y-2 text-xs text-slate-300">
            <li className="flex items-center justify-between py-1 border-b border-slate-800">
              <span className="text-slate-400">ORM Compiler:</span>
              <span className="font-semibold text-indigo-400">KSP (Kotlin Symbol Processing)</span>
            </li>
            <li className="flex items-center justify-between py-1 border-b border-slate-800">
              <span className="text-slate-400">Entities:</span>
              <span className="font-semibold text-white">ProductEntity, CategoryEntity</span>
            </li>
            <li className="flex items-center justify-between py-1 border-b border-slate-800">
              <span className="text-slate-400">DAOs:</span>
              <span className="font-semibold text-white">ProductDao (Flow reactive queries)</span>
            </li>
            <li className="flex items-center justify-between py-1">
              <span className="text-slate-400">Storage Mode:</span>
              <span className="font-semibold text-emerald-400">100% Offline SQLite</span>
            </li>
          </ul>
        </div>

        {/* Directory Structure */}
        <div className="bg-slate-900/80 border border-slate-800 p-6 rounded-3xl space-y-4">
          <div className="w-10 h-10 rounded-xl bg-purple-500/20 border border-purple-500/40 flex items-center justify-center text-purple-400">
            <FolderTree className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-base text-white">Required Folders</h3>
          <ul className="space-y-1.5 text-xs text-slate-300 font-mono">
            <li className="text-cyan-400">/data/db</li>
            <li className="text-cyan-400">/data/repository</li>
            <li className="text-cyan-400">/data/storage</li>
            <li className="text-purple-400">/ui/theme</li>
            <li className="text-purple-400">/ui/screens</li>
            <li className="text-purple-400">/ui/components</li>
            <li className="text-emerald-400">/navigation</li>
            <li className="text-emerald-400">/util</li>
            <li className="text-amber-400">/pdf</li>
          </ul>
        </div>
      </div>

      {/* Gradle Version Catalog Code Snippet */}
      <div className="bg-slate-900 border border-slate-800 p-6 rounded-3xl space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-white flex items-center space-x-2">
            <Code className="w-4 h-4 text-cyan-400" />
            <span>Version Catalog (`libs.versions.toml`) Reference</span>
          </h3>
          <span className="text-xs text-slate-400 font-mono">Kotlin DSL</span>
        </div>
        <pre className="bg-slate-950 p-4 rounded-2xl text-xs font-mono text-cyan-300 overflow-x-auto border border-slate-800">
{`[versions]
minSdk = "24"
targetSdk = "35"
composeBom = "2025.02.00"
room = "2.6.1"
ksp = "2.0.21-1.0.27"
coil = "3.0.4"
navigationCompose = "2.8.7"

[libraries]
androidx-room-runtime = { module = "androidx.room:room-runtime", version.ref = "room" }
androidx-room-compiler = { module = "androidx.room:room-compiler", version.ref = "room" }
androidx-room-ktx = { module = "androidx.room:room-ktx", version.ref = "room" }
coil-compose = { module = "io.coil-kt.coil3:coil-compose", version.ref = "coil" }
androidx-navigation-compose = { module = "androidx.navigation:navigation-compose", version.ref = "navigationCompose" }`}
        </pre>
      </div>
    </div>
  );
};
