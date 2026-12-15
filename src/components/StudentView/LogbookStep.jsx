import React, { useState, useEffect } from 'react';
import { 
  Wrench, 
  Plus, 
  Trash2, 
  UserCheck, 
  FileText, 
  Clock, 
  ArrowRight, 
  AlertCircle, 
  Sparkles,
  Layers,
  CheckCircle2,
  Bell,
  RefreshCw,
  Play,
  Pause,
  AlertTriangle,
  ChevronRight,
  Compass
} from 'lucide-react';
import { 
  ROTATION_STATIONS, 
  parseGroupNumber, 
  getRotationScheduleForGroup,
  playNotificationSound
} from '../../config/constants';
import { 
  formatTimeIndo,
  onStationAlert,
  getWaveRotationStatus,
  onRotationStatusChange
} from '../../services/attendanceService';

export default function LogbookStep({ student, onSaveAndProceed }) {
  const [logbookItems, setLogbookItems] = useState(student.logbook || []);
  const [namaAlat, setNamaAlat] = useState('');
  const [coass, setCoass] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  // Rotasi 6 Stasiun
  const groupNum = parseGroupNumber(student.kelompok || 'Kelompok 1');
  const schedule = getRotationScheduleForGroup(groupNum);
  const [activeRound, setActiveRound] = useState(1);

  // Status Jadwal Rotasi dari Admin
  const [rotationStatus, setRotationStatus] = useState(() => 
    getWaveRotationStatus(student.gelombang)
  );

  // Timer 20 Menit per Stasiun (1200 detik)
  const [secondsLeft, setSecondsLeft] = useState(20 * 60);
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerExpired, setTimerExpired] = useState(false);

  // Broadcast Alert dari Admin
  const [broadcastAlert, setBroadcastAlert] = useState(null);

  // 1. Listen to admin rotation start & round changes
  useEffect(() => {
    const status = getWaveRotationStatus(student.gelombang);
    setRotationStatus(status);
    if (status.isStarted) {
      setActiveRound(status.currentRound || 1);
      setTimerRunning(true);
      if (status.startTime) {
        const totalSecs = Math.floor((Date.now() - status.startTime) / 1000);
        const roundElapsed = totalSecs % (20 * 60);
        setSecondsLeft(Math.max(0, (20 * 60) - roundElapsed));
      }
    } else {
      setTimerRunning(false);
    }

    const unsub = onRotationStatusChange((newStatus, wave) => {
      if (!wave || wave === student.gelombang) {
        setRotationStatus(newStatus);
        if (newStatus.isStarted) {
          setActiveRound(newStatus.currentRound || 1);
          setTimerRunning(true);
          setTimerExpired(false);
          setSecondsLeft(20 * 60);
          playNotificationSound('chime');
        } else {
          setTimerRunning(false);
        }
      }
    });
    return () => unsub();
  }, [student.gelombang]);

  // 2. Listen to admin broadcast alerts
  useEffect(() => {
    const unsub = onStationAlert((data) => {
      setBroadcastAlert(data);
      playNotificationSound('alarm');
    });
    return () => unsub();
  }, []);

  // 3. Timer countdown
  useEffect(() => {
    let interval = null;
    if (timerRunning && rotationStatus.isStarted && secondsLeft > 0) {
      interval = setInterval(() => {
        setSecondsLeft(prev => {
          if (prev <= 1) {
            setTimerExpired(true);
            playNotificationSound('alarm');
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [timerRunning, rotationStatus.isStarted, secondsLeft]);

  const handleResetTimer = () => {
    setSecondsLeft(20 * 60);
    setTimerExpired(false);
    setTimerRunning(true);
  };

  const handleNextRound = () => {
    if (activeRound < 6) {
      setActiveRound(prev => prev + 1);
      handleResetTimer();
      playNotificationSound('chime');
    }
  };

  const handlePrevRound = () => {
    if (activeRound > 1) {
      setActiveRound(prev => prev - 1);
      handleResetTimer();
    }
  };

  const currentStationInfo = schedule[activeRound - 1]?.station || ROTATION_STATIONS[0];
  const nextStationInfo = activeRound < 6 ? schedule[activeRound]?.station : null;
  const initialStation = schedule[0]?.station || ROTATION_STATIONS[0];

  // Auto-fill form from selected station in rotation route
  const handleSelectStationForForm = (station) => {
    setNamaAlat(station.name);
    setCoass(station.defaultCoass || '');
  };

  const handleAddTool = (e) => {
    e.preventDefault();
    if (!namaAlat.trim()) {
      setError('Mohon masukkan Nama Stasiun Alat yang dijumpai.');
      return;
    }
    if (!coass.trim()) {
      setError('Mohon masukkan Nama Fasilitator yang mendampingi.');
      return;
    }

    const newItem = {
      id: `tool-${Date.now()}`,
      namaAlat: namaAlat.trim(),
      coass: coass.trim(),
      fasilitator: coass.trim(),
      putaran: activeRound,
      waktuInput: formatTimeIndo(new Date())
    };

    setLogbookItems(prev => [newItem, ...prev]);
    setNamaAlat('');
    setCoass('');
    setError('');
    playNotificationSound('tick');
  };

  const handleRemoveTool = (id) => {
    setLogbookItems(prev => prev.filter(item => item.id !== id));
  };

  const handleProceed = async () => {
    if (logbookItems.length === 0) {
      setError('Harap tambahkan minimal 1 stasiun alat praktikum ke dalam logbook sebelum melanjutkan ke Quiz.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      await onSaveAndProceed(logbookItems);
    } catch (err) {
      setError('Gagal menyimpan logbook. Silakan coba kembali.');
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  // Format menit:detik
  const formatTimer = (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  // Cek berapa banyak stasiun unik yang sudah tercatat
  const recordedStationsCount = new Set(
    logbookItems.map(item => (item.namaAlat || '').toLowerCase().trim())
  ).size;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      
      {/* Broadcast Alert Popup jika ada pesan dari Admin */}
      {broadcastAlert && (
        <div className="bg-red-600 text-white p-4 sm:p-5 rounded-2xl shadow-elevated flex items-start justify-between gap-3 animate-bounce">
          <div className="flex items-start gap-3">
            <Bell className="w-6 h-6 text-yellow-300 shrink-0 mt-0.5" />
            <div>
              <h4 className="font-extrabold text-sm sm:text-base">
                PERINGATAN DARI ADMIN: {broadcastAlert.title || 'WAKTU ROTASI SELESAI'}
              </h4>
              <p className="text-xs sm:text-sm text-red-100 mt-1">
                {broadcastAlert.message || 'Harap segera menyelesaikan penjelasan di stasiun saat ini dan berpindah ke stasiun berikutnya sesuai rute jarum jam!'}
              </p>
            </div>
          </div>
          <button 
            onClick={() => setBroadcastAlert(null)}
            className="text-xs bg-white/20 hover:bg-white/30 px-3 py-1.5 rounded-lg cursor-pointer"
          >
            Tutup
          </button>
        </div>
      )}

      {/* Student Profile Card Strip */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/90 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          {student.foto ? (
            <img 
              src={student.foto} 
              alt={student.nama} 
              className="w-12 h-12 rounded-xl object-cover border-2 border-emerald-500 shadow-sm"
            />
          ) : (
            <div className="w-12 h-12 rounded-xl bg-instiper-lightgreen text-instiper-darkgreen font-bold flex items-center justify-center text-lg">
              {student.nama ? student.nama.charAt(0) : '?'}
            </div>
          )}
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-extrabold text-slate-800 text-sm sm:text-base">{student.nama}</h3>
              <span className="bg-emerald-100 text-emerald-800 text-xs font-bold px-2.5 py-0.5 rounded-full border border-emerald-200">
                {student.kelompok || 'Kelompok 1'}
              </span>
            </div>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              NIM: <strong className="text-slate-700">{student.nim}</strong> • {student.prodi}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs">
          <div className="bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200 flex items-center gap-1.5">
            <Layers className="w-4 h-4 text-emerald-600" />
            <span>{student.gelombang || 'Gelombang 1'}</span>
          </div>
          <div className="bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200 flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-emerald-600" />
            <span>Datang: <strong>{student.checkInTime || '-'}</strong></span>
          </div>
        </div>
      </div>

      {/* =====================================================================
          CARD JADWAL & ARAH ROTASI KELOMPOK
          (PENYELARASAN TEMA TERANG PUTIH-HIJAU SESUAI PERMINTAAN USER)
          ===================================================================== */}
      <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/90 shadow-card space-y-5">
        
        {/* Header Rotasi */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 text-xs font-bold border border-emerald-200 mb-2">
              <Compass className="w-3.5 h-3.5 text-emerald-600" />
              <span>Sistem Rotasi 6 Stasiun Searah Jarum Jam</span>
            </div>
            <h3 className="text-lg sm:text-xl font-black text-slate-800 flex items-center gap-2">
              <span>Jadwal & Rute Rotasi: {student.kelompok || 'Kelompok 1'}</span>
              {rotationStatus.isStarted ? (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-300">
                  Putaran {activeRound} dari 6
                </span>
              ) : (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-amber-100 text-amber-900 border border-amber-300">
                  Standby di Stasiun Awal
                </span>
              )}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Setiap kelompok wajib menjelajahi seluruh 6 stasiun (20 menit per stasiun).
            </p>
          </div>

          {/* Timer 20 Menit jika rotasi sudah dimulai admin */}
          {rotationStatus.isStarted ? (
            <div className={`p-3.5 rounded-2xl flex items-center gap-3.5 transition-all ${
              timerExpired 
                ? 'bg-red-50 border-2 border-red-500 text-red-700 animate-pulse' 
                : 'bg-emerald-50/80 border border-emerald-200 text-emerald-900'
            }`}>
              <div>
                <div className="text-[9px] uppercase font-bold text-slate-500">
                  Timer Stasiun Saat Ini (20 Menit)
                </div>
                <div className="text-2xl font-black font-mono tracking-wider">
                  {formatTimer(secondsLeft)}
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setTimerRunning(!timerRunning)}
                  className="p-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 cursor-pointer"
                  title={timerRunning ? 'Jeda Timer' : 'Jalankan Timer'}
                >
                  {timerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={handleResetTimer}
                  className="p-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 cursor-pointer"
                  title="Reset Timer 20 Menit"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ) : (
            <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-600 animate-pulse" />
              <span><strong>Menunggu Dimulai:</strong> Admin akan memulai timer saat lapangan siap.</span>
            </div>
          )}
        </div>

        {/* Current & Next Station Highlight (Tema Bersih Terang) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="bg-emerald-50/60 border border-emerald-200 rounded-2xl p-4">
            <span className="text-[11px] font-bold text-emerald-800 uppercase tracking-wider block mb-1">
              📍 {rotationStatus.isStarted ? `Sedang Berlangsung (Putaran ${activeRound} dari 6)` : `Stasiun Awal Kelompok Anda (Putaran 1)`}
            </span>
            <div className="text-base sm:text-lg font-black text-slate-900">
              {currentStationInfo.name}
            </div>
            <p className="text-xs text-slate-600 mt-1 line-clamp-2">
              {currentStationInfo.desc}
            </p>
            <div className="mt-2 text-xs font-semibold text-emerald-800">
              Fasilitator Stasiun: {currentStationInfo.defaultCoass}
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
              ⏭️ Stasiun Berikutnya (Putaran {activeRound < 6 ? activeRound + 1 : 'Selesai'})
            </span>
            <div className="text-base sm:text-lg font-bold text-slate-800">
              {nextStationInfo ? nextStationInfo.name : 'Semua Putaran Telah Selesai'}
            </div>
            <p className="text-xs text-slate-500 mt-1 line-clamp-2">
              {nextStationInfo ? nextStationInfo.desc : 'Silakan lengkapi eksplorasi stasiun alat dan lanjut ke Evaluasi Quiz.'}
            </p>
            {nextStationInfo && (
              <div className="mt-2 text-xs font-semibold text-slate-600">
                Fasilitator: {nextStationInfo.defaultCoass}
              </div>
            )}
          </div>
        </div>

        {/* 6-Round Stepper / Station Route Path (Tema Terang) */}
        <div className="space-y-2 pt-1">
          <div className="text-xs font-bold text-slate-700 mb-2 flex items-center justify-between">
            <span>Rute Rotasi 6 Putaran Lengkap:</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePrevRound}
                disabled={activeRound <= 1}
                className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-30 text-xs font-semibold cursor-pointer"
              >
                ← Putaran {activeRound > 1 ? activeRound - 1 : 1}
              </button>
              <button
                type="button"
                onClick={handleNextRound}
                disabled={activeRound >= 6}
                className="px-2.5 py-1 rounded-lg bg-instiper-green hover:bg-instiper-darkgreen disabled:opacity-30 text-white text-xs font-semibold cursor-pointer shadow-xs"
              >
                Putaran {activeRound < 6 ? activeRound + 1 : 6} →
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            {schedule.map((step) => {
              const isPast = step.round < activeRound;
              const isCurrent = step.round === activeRound;
              return (
                <div
                  key={step.round}
                  onClick={() => {
                    setActiveRound(step.round);
                    handleResetTimer();
                  }}
                  className={`p-3 rounded-xl border text-left cursor-pointer transition-all ${
                    isCurrent
                      ? 'bg-emerald-50 border-emerald-500 shadow-sm ring-2 ring-emerald-400'
                      : isPast
                      ? 'bg-slate-100 border-slate-200 text-slate-600'
                      : 'bg-white border-slate-200 hover:border-slate-300 text-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px] font-bold mb-1">
                    <span className="text-slate-500">P{step.round} (20m)</span>
                    {isPast && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                    {isCurrent && <span className="bg-emerald-600 text-white px-1.5 py-0.2 rounded text-[9px]">KINI</span>}
                  </div>
                  <div className="font-extrabold text-xs text-slate-800 truncate">
                    {step.station.shortName}
                  </div>
                  <div className="text-[10px] text-slate-500 truncate mt-0.5">
                    Stasiun {step.station.code}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {timerExpired && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-300 text-red-800 text-xs flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
              <span>Waktu 20 menit pada stasiun ini telah selesai! Segera berpindah ke stasiun berikutnya.</span>
            </div>
            <button
              type="button"
              onClick={handleNextRound}
              className="bg-red-600 hover:bg-red-700 text-white font-bold px-3 py-1.5 rounded-lg shrink-0 cursor-pointer text-xs"
            >
              Lanjut Putaran Berikutnya
            </button>
          </div>
        )}
      </div>

      {/* Progress Stasiun Tercatat Indicator */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 font-bold flex items-center justify-center">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-slate-500 font-semibold">Progres Eksplorasi Stasiun</div>
            <div className="text-sm font-black text-slate-800">
              {recordedStationsCount} dari 6 Stasiun Tercatat di Logbook
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => handleSelectStationForForm(currentStationInfo)}
            className="text-xs bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 px-3 py-1.5 rounded-lg font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Salin Info Stasiun Aktif ke Form</span>
          </button>
        </div>
      </div>

      {/* Form Input Pencatatan Manual Sederhana (3 Kolom) */}
      <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/90 shadow-card">
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
          <h4 className="text-sm font-bold text-slate-800 flex items-center gap-2">
            <Plus className="w-4 h-4 text-instiper-green" />
            <span>Formulir Pencatatan Stasiun Alat Praktikum</span>
          </h4>
          <span className="text-xs text-slate-500">
            Catat stasiun alat yang sedang Anda pelajari
          </span>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-500" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleAddTool} className="space-y-4">
          
          {/* 1. NAMA STASIUN ALAT */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              1. NAMA STASIUN ALAT <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <Wrench className="w-4 h-4" />
              </div>
              <input
                type="text"
                value={namaAlat}
                onChange={(e) => setNamaAlat(e.target.value)}
                placeholder="Contoh: Stasiun A: Traktor Otonom / Stasiun E: Drone Spraying"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-instiper-green text-sm text-slate-800 placeholder-slate-400 font-medium"
              />
            </div>
          </div>

          {/* 2. NAMA FASILITATOR */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              2. NAMA FASILITATOR <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <UserCheck className="w-4 h-4" />
              </div>
              <input
                type="text"
                value={coass}
                onChange={(e) => setCoass(e.target.value)}
                placeholder="Nama Fasilitator / Coass yang menjaga dan menjelaskan stasiun alat ini..."
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-instiper-green text-sm text-slate-800 placeholder-slate-400 font-medium"
              />
            </div>
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-instiper-green hover:bg-instiper-darkgreen text-white font-bold text-sm shadow-xs transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Tambahkan Stasiun Alat</span>
            </button>
          </div>
        </form>
      </div>

      {/* Daftar Alat yang Telah Ditambahkan */}
      <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/90 shadow-card">
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-instiper-green" />
            <h4 className="text-sm font-bold text-slate-800">
              Daftar Stasiun Alat Tercatat ({logbookItems.length})
            </h4>
          </div>
          <span className="text-xs text-slate-500">
            {recordedStationsCount}/6 Stasiun Lengkap
          </span>
        </div>

        {logbookItems.length === 0 ? (
          <div className="text-center py-8 px-4 rounded-2xl bg-slate-50 border border-dashed border-slate-200 text-slate-500 text-xs sm:text-sm">
            Belum ada stasiun alat yang dicatat. Silakan gunakan formulir di atas untuk mencatat temuan stasiun alat praktikum.
          </div>
        ) : (
          <div className="space-y-3">
            {logbookItems.map((item, idx) => (
              <div 
                key={item.id || idx}
                className="p-4 rounded-2xl border border-slate-200/90 hover:border-slate-300 transition-all bg-slate-50/50 flex items-start justify-between gap-3"
              >
                <div className="space-y-1.5 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-instiper-green text-white font-bold text-[11px] flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <h5 className="font-extrabold text-sm text-slate-800">
                      {item.namaAlat}
                    </h5>
                    {item.putaran && (
                      <span className="text-[10px] bg-slate-200 text-slate-700 px-2 py-0.5 rounded font-semibold">
                        Putaran {item.putaran}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 text-[11px] text-slate-500 pt-0.5 pl-7">
                    <span className="flex items-center gap-1 font-semibold text-emerald-700">
                      <UserCheck className="w-3.5 h-3.5" />
                      Fasilitator: {item.coass || item.fasilitator || '-'}
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {item.waktuInput}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleRemoveTool(item.id)}
                  className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors cursor-pointer"
                  title="Hapus Stasiun Alat"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Proceed to Quiz Button */}
        <div className="pt-6 mt-6 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-xs text-slate-500">
            {recordedStationsCount < 6 ? (
              <span className="text-amber-600 font-semibold flex items-center gap-1">
                <AlertCircle className="w-4 h-4" />
                Disarankan mencatat seluruh 6 stasiun sebelum melanjutkan ke Quiz.
              </span>
            ) : (
              <span className="text-emerald-600 font-bold flex items-center gap-1">
                <CheckCircle2 className="w-4 h-4" />
                Lengkap! Seluruh 6 stasiun rotasi telah dieksplorasi.
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={handleProceed}
            disabled={saving || logbookItems.length === 0}
            className="w-full sm:w-auto px-7 py-3.5 rounded-2xl bg-gradient-to-r from-instiper-green to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white font-bold text-sm shadow-green-glow transition-all flex items-center justify-center gap-2.5 disabled:opacity-50 cursor-pointer"
          >
            {saving ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Menyimpan Logbook...</span>
              </>
            ) : (
              <>
                <span>Lanjut ke Tahap 3: Evaluasi Quiz</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </div>

    </div>
  );
}
