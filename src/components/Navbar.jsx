import React, { useState, useEffect } from 'react';
import { 
  ShieldCheck, 
  UserCheck, 
  Cloud, 
  Clock, 
  Sparkles,
  Wrench,
  Users
} from 'lucide-react';
import { EVENT_DETAILS } from '../config/constants';

export default function Navbar({ activeView, setActiveView, adminUser, coassUser, onAdminLogout, onOpenDbModal }) {
  const [timeStr, setTimeStr] = useState('');

  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      setTimeStr(
        now.toLocaleTimeString('id-ID', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false
        }) + ' WIB'
      );
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/90 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-20">
          
          {/* Logo & Brand Identity (Proporsional & Rapi) */}
          <div className="flex items-center gap-3">
            <div 
              className="flex items-center justify-center shrink-0 cursor-pointer p-0.5 rounded-xl border border-slate-200 bg-white shadow-xs group"
              onClick={() => setActiveView('student')}
              style={{ width: '46px', height: '46px', maxHeight: '46px', maxWidth: '46px', overflow: 'hidden' }}
            >
              <img 
                src="./instiper_logo.png" 
                alt="Logo INSTIPER Yogyakarta" 
                className="w-full h-full object-contain filter drop-shadow-xs transition-transform duration-200 group-hover:scale-105"
                style={{ width: 'auto', height: '40px', maxHeight: '40px', maxWidth: '40px', display: 'block', margin: 'auto' }}
              />
            </div>

            <div>
              <div className="flex items-center gap-1.5 sm:gap-2">
                <span className="font-extrabold text-xs sm:text-base text-instiper-darkgreen tracking-tight font-sans">
                  INSTIPER <span className="text-instiper-golddark">YOGYAKARTA</span>
                </span>
                <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-[10px] sm:text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  AgriTech 2026
                </span>
              </div>
              <h1 className="hidden sm:block text-xs font-semibold text-slate-600 truncate max-w-[220px] md:max-w-md lg:max-w-lg">
                Agricultural Engineering Open Technology Innovation
              </h1>
            </div>
          </div>

          {/* Right Header Navigation & Actions */}
          <div className="flex items-center gap-2 sm:gap-3">
            
            {/* Clock & Cloud Status (Desktop) */}
            <div className="hidden lg:flex items-center gap-2.5 text-xs text-slate-600">
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100/80 border border-slate-200 font-mono font-medium">
                <Clock className="w-3.5 h-3.5 text-slate-500" />
                <span>{timeStr || 'Loading WIB...'}</span>
              </div>

              {/* Status Cloud Realtime Aktif */}
              <button 
                onClick={onOpenDbModal}
                title="Status Sinkronisasi Cloud Database Realtime"
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border font-medium bg-emerald-50 border-emerald-300 text-emerald-800 hover:bg-emerald-100 transition-all cursor-pointer"
              >
                <Cloud className="w-3.5 h-3.5 text-emerald-600" />
                <span>Cloud Realtime</span>
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse ml-0.5"></span>
              </button>
            </div>

            {/* View Switcher: [Peserta] [Coass] [Admin] */}
            <div className="flex items-center bg-slate-100 p-0.5 sm:p-1 rounded-xl border border-slate-200 shrink-0">
              {/* Tab Peserta */}
              <button
                onClick={() => setActiveView('student')}
                className={`flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1 sm:py-1.5 rounded-lg text-[11px] sm:text-xs md:text-sm font-bold transition-all cursor-pointer ${
                  activeView === 'student'
                    ? 'bg-instiper-green text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>Peserta</span>
              </button>

              {/* Tab Coass / Fasilitator */}
              <button
                onClick={() => setActiveView('coass')}
                className={`flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1 sm:py-1.5 rounded-lg text-[11px] sm:text-xs md:text-sm font-bold transition-all cursor-pointer ${
                  activeView === 'coass'
                    ? 'bg-emerald-700 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Wrench className="w-3.5 h-3.5 text-instiper-gold" />
                <span>Coass</span>
                {coassUser && (
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse ml-0.5"></span>
                )}
              </button>

              {/* Tab Admin */}
              <button
                onClick={() => setActiveView('admin')}
                className={`flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1 sm:py-1.5 rounded-lg text-[11px] sm:text-xs md:text-sm font-bold transition-all cursor-pointer ${
                  activeView === 'admin'
                    ? 'bg-instiper-darkgreen text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5 text-instiper-gold" />
                <span>Admin</span>
                {adminUser && (
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse ml-0.5"></span>
                )}
              </button>
            </div>

          </div>
        </div>
      </div>
    </header>
  );
}
