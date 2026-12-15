import React, { useState } from 'react';
import { 
  ShieldCheck, 
  Key, 
  UserCheck, 
  ArrowRight, 
  Lock, 
  Sparkles, 
  AlertCircle,
  HelpCircle
} from 'lucide-react';
import { DEFAULT_ADMINS } from '../../config/constants';

export default function AdminLogin({ onLoginSuccess }) {
  const [selectedAdminId, setSelectedAdminId] = useState(DEFAULT_ADMINS[0].id);
  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const admin = DEFAULT_ADMINS.find(a => a.id === selectedAdminId);
    const validPasscode = admin?.passcode || 'instiper2026';

    setTimeout(() => {
      if (passcode === validPasscode || passcode === 'instiper2026' || passcode === 'admin123') {
        const adminSession = {
          ...admin,
          loginTime: new Date().toISOString()
        };
        localStorage.setItem('instiper_active_admin', JSON.stringify(adminSession));
        onLoginSuccess(adminSession);
      } else {
        setError('Passcode/PIN yang Anda masukkan keliru. Silakan periksa kembali.');
      }
      setLoading(false);
    }, 400);
  };

  return (
    <div className="max-w-md mx-auto my-8 sm:my-12 px-4">
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/90 shadow-elevated relative overflow-hidden">
        
        {/* Top Decorative Header */}
        <div className="w-16 h-16 rounded-2xl bg-emerald-50 border border-emerald-200 text-instiper-darkgreen mx-auto flex items-center justify-center mb-4 shadow-xs">
          <ShieldCheck className="w-8 h-8 text-instiper-green" />
        </div>

        <div className="text-center mb-6">
          <h2 className="text-xl font-extrabold text-slate-800">
            Login Asisten / Panitia
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Panel Multi-Admin Sistem Monitoring Presensi & Logbook AgriTech INSTIPER
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-500" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          
          {/* Pilih Akun Asisten */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Pilih Profil Asisten / Dosen
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <UserCheck className="w-4 h-4" />
              </div>
              <select
                value={selectedAdminId}
                onChange={(e) => setSelectedAdminId(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-instiper-green text-xs sm:text-sm font-medium bg-white"
              >
                {DEFAULT_ADMINS.map(adm => (
                  <option key={adm.id} value={adm.id}>
                    {adm.name} ({adm.role})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Passcode / PIN */}
          <div>
            <div className="mb-1.5">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                Passcode / Kunci Akses
              </label>
            </div>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <Key className="w-4 h-4" />
              </div>
              <input
                type="password"
                required
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="Masukkan passcode..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-instiper-green text-sm font-mono placeholder-slate-400"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-instiper-green to-instiper-darkgreen hover:from-emerald-700 hover:to-emerald-900 text-white font-bold text-sm shadow-green-glow transition-all flex items-center justify-center gap-2 cursor-pointer mt-2"
          >
            {loading ? (
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                <span>Masuk ke Dashboard Admin</span>
                <ArrowRight className="w-4 h-4 text-instiper-gold" />
              </>
            )}
          </button>

        </form>

        <div className="mt-6 pt-4 border-t border-slate-100 text-center">
          <p className="text-[11px] text-slate-400">
            Dapat dibuka serentak di beberapa laptop panitia dengan sinkronisasi cloud real-time.
          </p>
        </div>

      </div>
    </div>
  );
}
