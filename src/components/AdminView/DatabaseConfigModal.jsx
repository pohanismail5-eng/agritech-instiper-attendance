import React, { useState, useEffect } from 'react';
import { 
  X, 
  Cloud, 
  Database, 
  Key, 
  CheckCircle2, 
  AlertCircle, 
  RefreshCw, 
  ExternalLink,
  Code2,
  Trash2,
  Save
} from 'lucide-react';
import { defaultFirebaseConfig, isFirebaseConfigured } from '../../config/firebase';

export default function DatabaseConfigModal({ isOpen, onClose }) {
  const [apiKey, setApiKey] = useState(defaultFirebaseConfig.apiKey || '');
  const [authDomain, setAuthDomain] = useState(defaultFirebaseConfig.authDomain || '');
  const [projectId, setProjectId] = useState(defaultFirebaseConfig.projectId || '');
  const [storageBucket, setStorageBucket] = useState(defaultFirebaseConfig.storageBucket || '');
  const [messagingSenderId, setMessagingSenderId] = useState(defaultFirebaseConfig.messagingSenderId || '');
  const [appId, setAppId] = useState(defaultFirebaseConfig.appId || '');
  const [rawSnippet, setRawSnippet] = useState('');
  const [savedSuccess, setSavedSuccess] = useState(false);

  const isConnected = isFirebaseConfigured();

  const handleParseSnippet = () => {
    if (!rawSnippet.trim()) return;
    try {
      // Regex parsing for standard Firebase web snippet
      const extract = (key) => {
        const match = rawSnippet.match(new RegExp(`${key}\\s*:\\s*["']([^"']+)["']`));
        return match ? match[1] : '';
      };

      const extractedApiKey = extract('apiKey');
      const extractedAuthDomain = extract('authDomain');
      const extractedProjectId = extract('projectId');
      const extractedStorageBucket = extract('storageBucket');
      const extractedSenderId = extract('messagingSenderId');
      const extractedAppId = extract('appId');

      if (extractedApiKey) setApiKey(extractedApiKey);
      if (extractedAuthDomain) setAuthDomain(extractedAuthDomain);
      if (extractedProjectId) setProjectId(extractedProjectId);
      if (extractedStorageBucket) setStorageBucket(extractedStorageBucket);
      if (extractedSenderId) setMessagingSenderId(extractedSenderId);
      if (extractedAppId) setAppId(extractedAppId);

      alert("Snippet Firebase berhasil diparsing ke form konfigurasi!");
    } catch (e) {
      alert("Format snippet tidak dikenali. Silakan isi form di bawah secara manual.");
    }
  };

  const handleSaveConfig = () => {
    const configToSave = {
      apiKey: apiKey.trim(),
      authDomain: authDomain.trim(),
      projectId: projectId.trim(),
      storageBucket: storageBucket.trim(),
      messagingSenderId: messagingSenderId.trim(),
      appId: appId.trim()
    };

    localStorage.setItem("instiper_firebase_config", JSON.stringify(configToSave));
    setSavedSuccess(true);
    setTimeout(() => {
      window.location.reload();
    }, 800);
  };

  const handleResetToLocal = () => {
    if (window.confirm("Hapus konfigurasi Firebase kustom dan kembali ke Mode Lokal Realtime?")) {
      localStorage.removeItem("instiper_firebase_config");
      window.location.reload();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-7 border border-slate-200 shadow-2xl relative max-h-[90vh] overflow-y-auto">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3.5 mb-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-instiper-green flex items-center justify-center border border-emerald-200">
            <Database className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-extrabold text-slate-900 text-lg">
              Koneksi Database Cloud (Firebase)
            </h3>
            <p className="text-xs text-slate-500">
              Sinkronisasi real-time antar perangkat asisten dan ponsel mahasiswa
            </p>
          </div>
        </div>

        {/* Connection Status Badge */}
        <div className={`p-4 rounded-2xl border mb-5 flex items-center gap-3 ${
          isConnected 
            ? 'bg-emerald-50 border-emerald-300 text-emerald-800' 
            : 'bg-amber-50 border-amber-300 text-amber-800'
        }`}>
          {isConnected ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
          )}
          <div className="text-xs">
            <p className="font-bold">
              {isConnected 
                ? 'Terhubung Sukses ke Cloud Firestore Real-time!' 
                : 'Berjalan pada Mode Hybrid / Penyimpanan Lokal Realtime'}
            </p>
            <p className="opacity-90 mt-0.5">
              {isConnected 
                ? `Project ID: ${defaultFirebaseConfig.projectId}` 
                : 'Aplikasi tetap berfungsi 100% dan tersinkronisasi antar-tab. Masukkan Firebase API Key untuk akses antar-laptop/HP via internet 24 jam.'}
            </p>
          </div>
        </div>

        {/* Quick Paste Snippet Area */}
        <div className="mb-5 p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
          <div className="flex items-center justify-between mb-2">
            <label className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
              <Code2 className="w-4 h-4 text-instiper-green" />
              <span>Tempel Snippet Firebase Console (Otomatis Parse)</span>
            </label>
          </div>
          <textarea
            rows={2}
            value={rawSnippet}
            onChange={(e) => setRawSnippet(e.target.value)}
            placeholder='const firebaseConfig = { apiKey: "AIza...", projectId: "...", ... };'
            className="w-full p-2.5 rounded-xl border border-slate-300 text-xs font-mono bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-instiper-green"
          />
          <div className="flex justify-end mt-2">
            <button
              type="button"
              onClick={handleParseSnippet}
              className="px-3 py-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
            >
              Parse Snippet ke Form
            </button>
          </div>
        </div>

        {/* Detailed Form */}
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
              API Key (VITE_FIREBASE_API_KEY)
            </label>
            <input
              type="text"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="AIzaSy..."
              className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-instiper-green"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Project ID
              </label>
              <input
                type="text"
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                placeholder="agritech-instiper"
                className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-instiper-green"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Auth Domain
              </label>
              <input
                type="text"
                value={authDomain}
                onChange={(e) => setAuthDomain(e.target.value)}
                placeholder="agritech-instiper.firebaseapp.com"
                className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-instiper-green"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Storage Bucket
              </label>
              <input
                type="text"
                value={storageBucket}
                onChange={(e) => setStorageBucket(e.target.value)}
                placeholder="agritech-instiper.appspot.com"
                className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-instiper-green"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                App ID
              </label>
              <input
                type="text"
                value={appId}
                onChange={(e) => setAppId(e.target.value)}
                placeholder="1:12345:web:..."
                className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-instiper-green"
              />
            </div>
          </div>
        </div>

        {/* Modal Actions */}
        <div className="mt-6 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleResetToLocal}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-slate-500 hover:text-red-600 hover:bg-red-50 text-xs font-bold transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Reset ke Mode Lokal</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 text-xs font-bold transition-colors cursor-pointer"
            >
              Batal
            </button>

            <button
              type="button"
              onClick={handleSaveConfig}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-instiper-green hover:bg-instiper-darkgreen text-white text-xs font-bold shadow-green-glow transition-all cursor-pointer"
            >
              <Save className="w-3.5 h-3.5 text-instiper-gold" />
              <span>Simpan & Refresh Koneksi</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
