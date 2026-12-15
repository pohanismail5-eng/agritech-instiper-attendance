import React, { useState } from 'react';
import { 
  X, 
  Layers, 
  Plus, 
  CheckCircle2, 
  Check, 
  AlertCircle,
  Sparkles
} from 'lucide-react';

export default function WaveManagerModal({ 
  isOpen, 
  onClose, 
  waves = [], 
  activeWave, 
  onUpdateWaves,
  attendances = []
}) {
  const [newWaveName, setNewWaveName] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  if (!isOpen) return null;

  const handleAddWave = async (e) => {
    e.preventDefault();
    const clean = newWaveName.trim();
    if (!clean) {
      setError('Mohon masukkan nama gelombang.');
      return;
    }
    if (waves.some(w => w.toLowerCase() === clean.toLowerCase())) {
      setError('Gelombang dengan nama tersebut sudah ada.');
      return;
    }

    setSaving(true);
    setError('');
    const updated = [...waves, clean];
    try {
      await onUpdateWaves(updated, activeWave);
      setNewWaveName('');
    } catch (err) {
      setError('Gagal menambah gelombang ke cloud.');
    } finally {
      setSaving(false);
    }
  };

  const handleSetActive = async (wave) => {
    if (wave === activeWave) return;
    setSaving(true);
    try {
      await onUpdateWaves(waves, wave);
    } catch (err) {
      alert("Gagal mengubah gelombang aktif ke cloud.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-7 border border-slate-200 shadow-2xl relative max-h-[90vh] overflow-y-auto">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3.5 mb-5 pb-4 border-b border-slate-100">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-instiper-green flex items-center justify-center border border-emerald-200">
            <Layers className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-extrabold text-slate-900 text-lg">
              Kelola Gelombang Praktikum
            </h3>
            <p className="text-xs text-slate-500">
              Atur sesi / gelombang aktif peserta dan pemisahan data
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-500" />
            <span>{error}</span>
          </div>
        )}

        {/* Form Tambah Gelombang */}
        <form onSubmit={handleAddWave} className="mb-5 p-4 rounded-2xl bg-slate-50 border border-slate-200/90 space-y-3">
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
            Tambah Gelombang Baru
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={newWaveName}
              onChange={(e) => setNewWaveName(e.target.value)}
              placeholder="Contoh: Gelombang 4, Sesi Siang..."
              className="flex-1 px-3.5 py-2.5 text-xs rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-instiper-green font-medium"
            />
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2.5 rounded-xl bg-instiper-green hover:bg-instiper-darkgreen text-white text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah</span>
            </button>
          </div>
        </form>

        {/* Daftar Gelombang */}
        <div className="space-y-2.5">
          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">
            Daftar Gelombang Tersedia
          </label>

          {waves.map((wave, idx) => {
            const isActive = wave === activeWave;
            const count = attendances.filter(a => (a.gelombang || 'Gelombang 1') === wave).length;

            return (
              <div 
                key={idx} 
                className={`p-3.5 rounded-2xl border transition-all flex items-center justify-between ${
                  isActive 
                    ? 'bg-emerald-50/80 border-emerald-300 shadow-xs' 
                    : 'bg-white border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold text-xs ${
                    isActive 
                      ? 'bg-instiper-green text-white' 
                      : 'bg-slate-100 text-slate-500'
                  }`}>
                    {idx + 1}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-sm text-slate-800">
                        {wave}
                      </span>
                      {isActive && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-instiper-green text-white">
                          Aktif Sekarang
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500">
                      {count} Mahasiswa Terdaftar
                    </p>
                  </div>
                </div>

                <div>
                  {isActive ? (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-white px-3 py-1.5 rounded-xl border border-emerald-200 shadow-2xs">
                      <Check className="w-3.5 h-3.5" />
                      <span>Dipakai</span>
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleSetActive(wave)}
                      className="text-xs font-bold text-slate-600 hover:text-instiper-darkgreen hover:bg-slate-100 px-3 py-1.5 rounded-xl border border-slate-200 transition-colors cursor-pointer"
                    >
                      Pilih Aktif
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Modal Footer */}
        <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
          <p className="text-[11px] text-slate-400">
            Gelombang aktif otomatis digunakan saat mahasiswa check-in.
          </p>
          <button
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
          >
            Tutup
          </button>
        </div>

      </div>
    </div>
  );
}
