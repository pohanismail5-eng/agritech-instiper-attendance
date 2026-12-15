import React, { useState } from 'react';
import { 
  ShieldCheck, 
  Key, 
  Wrench, 
  User, 
  ArrowRight, 
  Lock, 
  Sparkles,
  AlertCircle
} from 'lucide-react';
import { ROTATION_STATIONS, DEFAULT_COASS_PASSCODE } from '../../config/constants';

export default function CoassLogin({ onLoginSuccess }) {
  const [selectedStation, setSelectedStation] = useState(ROTATION_STATIONS[0].code);
  const [coassName, setCoassName] = useState(ROTATION_STATIONS[0].defaultCoass);
  const [passcode, setPasscode] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const handleStationChange = (code) => {
    setSelectedStation(code);
    const station = ROTATION_STATIONS.find(s => s.code === code);
    if (station) {
      setCoassName(station.defaultCoass);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!passcode.trim()) {
      setErrorMsg('Silakan masukkan PIN / Kunci Akses Coass.');
      return;
    }

    setLoading(true);

    // Verifikasi passcode coass: 'coass2026' atau 'instiper2026'
    const cleanPass = passcode.trim();
    if (cleanPass === DEFAULT_COASS_PASSCODE || cleanPass === 'instiper2026') {
      const station = ROTATION_STATIONS.find(s => s.code === selectedStation) || ROTATION_STATIONS[0];
      const coassUser = {
        name: coassName.trim() || station.defaultCoass,
        stationCode: station.code,
        stationName: station.name,
        role: 'Fasilitator Stasiun Lapangan',
        loginTime: new Date().toLocaleTimeString('id-ID')
      };

      try {
        localStorage.setItem('instiper_active_coass', JSON.stringify(coassUser));
      } catch (err) {}

      onLoginSuccess(coassUser);
    } else {
      setErrorMsg('PIN / Kunci Akses Coass salah. Silakan periksa kembali.');
    }
    setLoading(false);
  };

  return (
    <div className="py-8 sm:py-12 px-4 sm:px-6 lg:px-8 max-w-md mx-auto animate-fade-in">
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/90 shadow-elevated relative overflow-hidden">
        
        {/* Top Decorative Gradient */}
        <div className="absolute top-0 left-0 right-0 h-2.5 bg-gradient-to-r from-instiper-green via-emerald-500 to-instiper-darkgreen" />

        {/* Header Icon & Title */}
        <div className="text-center mb-6 pt-2">
          <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-instiper-green flex items-center justify-center mx-auto mb-3.5 border border-emerald-200 shadow-xs">
            <Lock className="w-7 h-7" />
          </div>
          <span className="text-[10px] font-black tracking-widest uppercase text-emerald-800 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
            Akses Terproteksi
          </span>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 mt-2">
            Login Fasilitator / Coass
          </h2>
          <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
            Khusus Asisten & Fasilitator Stasiun Lapangan Praktikum AgriTech 2026
          </p>
        </div>

        {/* Error Alert */}
        {errorMsg && (
          <div className="mb-5 p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          
          {/* 1. Pilih Stasiun yang Dijaga */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
              <Wrench className="w-3.5 h-3.5 text-instiper-green" />
              <span>Stasiun yang Anda Jaga *</span>
            </label>
            <select
              value={selectedStation}
              onChange={(e) => handleStationChange(e.target.value)}
              className="w-full px-4 py-3 rounded-2xl border border-slate-300 bg-white text-slate-800 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-instiper-green cursor-pointer"
            >
              {ROTATION_STATIONS.map((st) => (
                <option key={st.code} value={st.code}>
                  Stasiun {st.code}: {st.name.replace(/^Stasiun [A-F]:\s*/, '')}
                </option>
              ))}
            </select>
          </div>

          {/* 2. Nama Fasilitator / Coass */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-instiper-green" />
              <span>Nama Fasilitator / Coass *</span>
            </label>
            <input
              type="text"
              value={coassName}
              onChange={(e) => setCoassName(e.target.value)}
              placeholder="Masukkan nama fasilitator..."
              required
              className="w-full px-4 py-3 rounded-2xl border border-slate-300 bg-white text-slate-800 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-instiper-green"
            />
          </div>

          {/* 3. Kunci Akses / PIN Coass */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
              <Key className="w-3.5 h-3.5 text-instiper-green" />
              <span>Kunci Akses / PIN Coass *</span>
            </label>
            <input
              type="password"
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              placeholder="Masukkan kunci akses Coass..."
              required
              className="w-full px-4 py-3 rounded-2xl border border-slate-300 bg-white text-slate-800 text-xs font-mono font-bold focus:outline-none focus:ring-2 focus:ring-instiper-green"
            />
          </div>

          {/* Submit Button */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-instiper-green hover:from-emerald-700 hover:to-instiper-darkgreen text-white font-extrabold text-xs shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95"
            >
              {loading ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4" />
                  <span>Buka Portal Fasilitator</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>

        </form>

        {/* Footer Note */}
        <div className="mt-6 pt-4 border-t border-slate-100 text-center">
          <p className="text-[11px] text-slate-400">
            Hanya asisten & fasilitator resmi yang diizinkan memvalidasi kehadiran dan memberi nilai.
          </p>
        </div>

      </div>
    </div>
  );
}
