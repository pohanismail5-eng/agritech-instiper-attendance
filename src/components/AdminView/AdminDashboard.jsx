import React, { useState, useMemo, useEffect, useRef } from 'react';
import { 
  Users, 
  UserCheck, 
  Clock, 
  Award, 
  Wrench, 
  QrCode as QrIcon, 
  Download, 
  Upload,
  Search, 
  Database, 
  BookOpen, 
  LogOut, 
  Sparkles, 
  Eye, 
  CheckCircle2, 
  Trash2, 
  Trophy,
  Layers,
  X,
  Compass,
  Bell,
  Play,
  Pause,
  RefreshCw,
  AlertTriangle,
  Lock,
  Unlock,
  RotateCw,
  ShieldAlert,
  ChevronRight,
  RotateCcw
} from 'lucide-react';
import { 
  STUDY_PROGRAMS, 
  DEFAULT_WAVES, 
  ROTATION_STATIONS, 
  getGroupForStation,
  playNotificationSound 
} from '../../config/constants';
import { 
  exportToCSV, 
  exportToExcel,
  importBackupJSON,
  clearAllAttendances, 
  deleteStudentAttendance,
  broadcastStationAlert,
  setWaveQuizSyncStatus,
  getWaveQuizSyncStatus,
  saveWaveWinners,
  getWaveWinners,
  getWaveRotationStatus,
  setWaveRotationStatus,
  onRotationStatusChange,
  syncCloudAttendances
} from '../../services/attendanceService';
import QRGeneratorModal from './QRGeneratorModal';
import StudentDetailModal from './StudentDetailModal';
import QuizManagerModal from './QuizManagerModal';
import WaveManagerModal from './WaveManagerModal';
import RewardSpinnerModal from './RewardSpinnerModal';

export default function AdminDashboard({ 
  adminUser, 
  onLogout, 
  attendances = [], 
  onOpenDbModal,
  quizQuestions,
  onUpdateQuestions,
  waves = DEFAULT_WAVES,
  activeWave = DEFAULT_WAVES[0],
  onUpdateWaves
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedWave, setSelectedWave] = useState('ALL');
  const [selectedProdi, setSelectedProdi] = useState('ALL');
  const [selectedStatus, setSelectedStatus] = useState('ALL');

  const [isQrModalOpen, setIsQrModalOpen] = useState(false);
  const [isWaveModalOpen, setIsWaveModalOpen] = useState(false);
  const [selectedStudentForDetail, setSelectedStudentForDetail] = useState(null);
  const [studentToDelete, setStudentToDelete] = useState(null);
  const [deleteSuccessNotice, setDeleteSuccessNotice] = useState('');
  const [isQuizModalOpen, setIsQuizModalOpen] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncToast, setSyncToast] = useState('');
  const backupInputRef = useRef(null);

  // =====================================================================
  // 1. KONTROL JADWAL ROTASI OLEH ADMIN & MONITORING REAL-TIME (TEMA TERANG)
  // =====================================================================
  const [rotationStatus, setRotationStatusState] = useState(() => getWaveRotationStatus(activeWave));
  const [rotationElapsed, setRotationElapsed] = useState(0); // Detik dalam putaran aktif
  const [rotationTimerRunning, setRotationTimerRunning] = useState(false);

  // Sync rotation status from storage / external events
  useEffect(() => {
    const status = getWaveRotationStatus(activeWave);
    setRotationStatusState(status);
    if (status.isStarted) {
      setRotationTimerRunning(true);
      if (status.startTime) {
        const totalSecs = Math.floor((Date.now() - status.startTime) / 1000);
        setRotationElapsed(totalSecs % (20 * 60));
      }
    } else {
      setRotationTimerRunning(false);
      setRotationElapsed(0);
    }

    const unsub = onRotationStatusChange((newStatus, wave) => {
      if (wave === activeWave) {
        setRotationStatusState(newStatus);
        if (newStatus.isStarted) {
          setRotationTimerRunning(true);
        } else {
          setRotationTimerRunning(false);
          setRotationElapsed(0);
        }
      }
    });

    return () => unsub();
  }, [activeWave]);

  // Timer per putaran
  useEffect(() => {
    let interval = null;
    if (rotationTimerRunning && rotationStatus.isStarted) {
      interval = setInterval(() => {
        setRotationElapsed(prev => prev + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [rotationTimerRunning, rotationStatus.isStarted]);

  // Mulai Jadwal Rotasi (Admin Trigger)
  const handleStartRotation = async () => {
    const updated = await setWaveRotationStatus(activeWave, {
      isStarted: true,
      startTime: Date.now(),
      currentRound: 1
    });
    setRotationStatusState(updated);
    setRotationTimerRunning(true);
    setRotationElapsed(0);
    playNotificationSound('chime');
  };

  // Reset / Selesaikan Rotasi
  const handleResetRotation = async () => {
    if (window.confirm(`Hentikan dan reset jadwal rotasi untuk ${activeWave}?`)) {
      const updated = await setWaveRotationStatus(activeWave, {
        isStarted: false,
        startTime: null,
        currentRound: 1
      });
      setRotationStatusState(updated);
      setRotationTimerRunning(false);
      setRotationElapsed(0);
    }
  };

  // Pindah ke Putaran Berikutnya
  const handleNextMonitoringRound = async () => {
    if (rotationStatus.currentRound < 6) {
      const nextRound = rotationStatus.currentRound + 1;
      const updated = await setWaveRotationStatus(activeWave, {
        isStarted: true,
        currentRound: nextRound,
        startTime: Date.now() - (nextRound - 1) * (20 * 60 * 1000)
      });
      setRotationStatusState(updated);
      setRotationElapsed(0);
      playNotificationSound('chime');
    }
  };

  const handlePrevMonitoringRound = async () => {
    if (rotationStatus.currentRound > 1) {
      const prevRound = rotationStatus.currentRound - 1;
      const updated = await setWaveRotationStatus(activeWave, {
        isStarted: true,
        currentRound: prevRound,
        startTime: Date.now() - (prevRound - 1) * (20 * 60 * 1000)
      });
      setRotationStatusState(updated);
      setRotationElapsed(0);
    }
  };

  // Broadcast Peringatan Cepat ke Seluruh Layar Peserta & Coass
  const handleBroadcastAlert = async () => {
    await broadcastStationAlert(
      `PERINGATAN WAKTU ROTASI PUTARAN ${rotationStatus.currentRound}`,
      `Waktu praktikum stasiun telah mencapai 20 menit! Seluruh kelompok praktikum diwajibkan segera menyelesaikan penjelasan dan berpindah ke stasiun berikutnya searah jarum jam.`
    );
    playNotificationSound('alarm');
    alert('Peringatan suara dan banner telah dikirimkan secara serentak ke seluruh HP Mahasiswa dan Fasilitator!');
  };

  const isRotationDelayed = rotationElapsed >= 20 * 60; // Melebihi 20 menit

  // =====================================================================
  // 2. KONTROL UJIAN QUIZ SERENTAK PER GELOMBANG
  // =====================================================================
  const [waveQuizSync, setWaveQuizSync] = useState({
    [DEFAULT_WAVES[0]]: getWaveQuizSyncStatus(DEFAULT_WAVES[0]),
    [DEFAULT_WAVES[1]]: getWaveQuizSyncStatus(DEFAULT_WAVES[1])
  });

  const handleToggleQuizSync = async (targetWave) => {
    const currentStatus = Boolean(waveQuizSync[targetWave]);
    const nextStatus = !currentStatus;
    await setWaveQuizSyncStatus(targetWave, nextStatus);
    setWaveQuizSync(prev => ({ ...prev, [targetWave]: nextStatus }));
    playNotificationSound('chime');
  };

  // =====================================================================
  // 3. TOP 3 LEADERBOARD & FAIR TIE-BREAKER SPINNER
  // =====================================================================
  const [spinnerModalOpen, setSpinnerModalOpen] = useState(false);
  const [spinnerCandidates, setSpinnerCandidates] = useState([]);
  const [spinnerRankTitle, setSpinnerRankTitle] = useState('Juara 1');
  const [spinnerWave, setSpinnerWave] = useState(DEFAULT_WAVES[0]);

  const [waveWinners, setWaveWinners] = useState({
    [DEFAULT_WAVES[0]]: getWaveWinners(DEFAULT_WAVES[0]) || {},
    [DEFAULT_WAVES[1]]: getWaveWinners(DEFAULT_WAVES[1]) || {}
  });

  const handleOpenSpinner = (wave, rankTitle, candidates) => {
    setSpinnerWave(wave);
    setSpinnerRankTitle(rankTitle);
    setSpinnerCandidates(candidates);
    setSpinnerModalOpen(true);
  };

  const handleWinnerConfirmed = async (winner) => {
    const current = waveWinners[spinnerWave] || {};
    const updated = {
      ...current,
      [spinnerRankTitle]: winner
    };
    setWaveWinners(prev => ({
      ...prev,
      [spinnerWave]: updated
    }));
    await saveWaveWinners(spinnerWave, updated);
  };

  const handleResetWinners = async (wave) => {
    if (window.confirm(`Reset seluruh pemenang untuk ${wave}?`)) {
      setWaveWinners(prev => ({
        ...prev,
        [wave]: {}
      }));
      await saveWaveWinners(wave, {});
    }
  };

  // Perhitungan Top 3 Skor Berurutan (Juara 1 -> Juara 2 -> Juara 3)
  const waveTopRankings = useMemo(() => {
    const result = {};
    waves.forEach(w => {
      const listInWave = attendances.filter(a => (a.gelombang || '').trim() === w.trim());
      const scored = listInWave
        .filter(a => a.quizScore !== null && a.quizScore !== undefined && !a.quizDisqualified)
        .sort((a, b) => b.quizScore - a.quizScore);

      const winners = waveWinners[w] || {};

      // Juara 1 Pool
      let pool1 = [...scored];
      let rank1Winner = winners['Juara 1'] || null;
      let rank1Candidates = [];
      let rank1Score = null;

      if (pool1.length > 0) {
        rank1Score = pool1[0].quizScore;
        rank1Candidates = pool1.filter(s => s.quizScore === rank1Score);
        // Jika hanya 1 kandidat tunggal dan belum diset, otomatis jadi pemenang tanpa spinner
        if (rank1Candidates.length === 1 && !rank1Winner) {
          rank1Winner = rank1Candidates[0];
        }
      }

      // Juara 2 Pool (Keluarkan pemenang Juara 1)
      let pool2 = pool1.filter(s => s.id !== rank1Winner?.id);
      let rank2Winner = winners['Juara 2'] || null;
      let rank2Candidates = [];
      let rank2Score = null;

      if (pool2.length > 0 && rank1Winner) {
        rank2Score = pool2[0].quizScore;
        rank2Candidates = pool2.filter(s => s.quizScore === rank2Score);
        if (rank2Candidates.length === 1 && !rank2Winner) {
          rank2Winner = rank2Candidates[0];
        }
      }

      // Juara 3 Pool (Keluarkan pemenang Juara 1 & 2)
      let pool3 = pool2.filter(s => s.id !== rank2Winner?.id);
      let rank3Winner = winners['Juara 3'] || null;
      let rank3Candidates = [];
      let rank3Score = null;

      if (pool3.length > 0 && rank2Winner) {
        rank3Score = pool3[0].quizScore;
        rank3Candidates = pool3.filter(s => s.quizScore === rank3Score);
        if (rank3Candidates.length === 1 && !rank3Winner) {
          rank3Winner = rank3Candidates[0];
        }
      }

      result[w] = {
        scoredCount: scored.length,
        rank1: { score: rank1Score, candidates: rank1Candidates, winner: rank1Winner, isTied: rank1Candidates.length > 1 },
        rank2: { score: rank2Score, candidates: rank2Candidates, winner: rank2Winner, isTied: rank2Candidates.length > 1 },
        rank3: { score: rank3Score, candidates: rank3Candidates, winner: rank3Winner, isTied: rank3Candidates.length > 1 },
        winners
      };
    });
    return result;
  }, [attendances, waves, waveWinners]);

  // Filter Data Presensi
  const filteredAttendances = useMemo(() => {
    return attendances.filter(item => {
      const matchSearch = 
        (item.nama || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (item.nim || '').toLowerCase().includes(searchTerm.toLowerCase());

      const itemWave = (item.gelombang || '').trim();
      const matchWave = selectedWave === 'ALL' || itemWave === selectedWave.trim();
      const matchProdi = selectedProdi === 'ALL' || item.prodi === selectedProdi;
      const matchStatus = selectedStatus === 'ALL' || item.status === selectedStatus;

      return matchSearch && matchWave && matchProdi && matchStatus;
    });
  }, [attendances, searchTerm, selectedWave, selectedProdi, selectedStatus]);

  // Statistik Real-time
  const stats = useMemo(() => {
    const total = filteredAttendances.length;
    const checkedInOnly = filteredAttendances.filter(a => a.status === 'check_in').length;
    const logbookDone = filteredAttendances.filter(a => a.status === 'logbook_done').length;
    const quizDone = filteredAttendances.filter(a => a.status === 'quiz_done').length;
    const checkedOut = filteredAttendances.filter(a => a.status === 'checked_out').length;
    const sedangPraktikum = checkedInOnly + logbookDone;

    const scoredList = filteredAttendances.filter(a => a.quizScore !== null && a.quizScore !== undefined && !a.quizDisqualified);
    const avgScore = scoredList.length > 0 
      ? Math.round(scoredList.reduce((acc, curr) => acc + curr.quizScore, 0) / scoredList.length)
      : 0;

    let highestScore = null;
    let topScorers = [];
    if (scoredList.length > 0) {
      highestScore = Math.max(...scoredList.map(a => a.quizScore));
      topScorers = scoredList.filter(a => a.quizScore === highestScore);
    }

    return {
      total,
      sedangPraktikum,
      quizDone,
      checkedOut,
      avgScore,
      highestScore,
      topScorers
    };
  }, [filteredAttendances]);

  const handleExportCSV = () => {
    exportToCSV(filteredAttendances, selectedWave);
  };

  const handleExportExcel = () => {
    exportToExcel(filteredAttendances);
  };

  const handleImportBackupClick = () => {
    if (backupInputRef.current) {
      backupInputRef.current.value = '';
      backupInputRef.current.click();
    }
  };

  const handleImportBackupFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const result = importBackupJSON(parsed);
      playNotificationSound('chime');
      setSyncToast(`Berhasil memulihkan ${result.importedCount} data mahasiswa dari backup! Total aktif: ${result.totalCount} mahasiswa.`);
      setTimeout(() => setSyncToast(''), 5000);
    } catch (err) {
      console.error("Gagal import backup JSON:", err);
      alert(`Gagal mengimpor file backup JSON: ${err.message || 'Format tidak valid'}`);
    }
  };

  const handleClearAll = async () => {
    if (window.confirm("PERINGATAN: Apakah Anda yakin ingin mengosongkan seluruh data presensi mahasiswa di database cloud?")) {
      setActionLoading(true);
      await clearAllAttendances();
      setActionLoading(false);
    }
  };

  const handleManualSync = async () => {
    setIsSyncing(true);
    try {
      const records = await syncCloudAttendances();
      playNotificationSound('chime');
      setSyncToast(`Sinkronisasi berhasil! ${records.length} data mahasiswa aktif.`);
      setTimeout(() => setSyncToast(''), 4000);
    } catch (err) {
      console.error("Gagal sinkronisasi data:", err);
      setSyncToast("Gagal melakukan sinkronisasi cloud.");
      setTimeout(() => setSyncToast(''), 4000);
    } finally {
      setIsSyncing(false);
    }
  };

  const handleConfirmDeleteStudent = async () => {
    if (!studentToDelete) return;
    setActionLoading(true);
    try {
      await deleteStudentAttendance(studentToDelete.id);
      setDeleteSuccessNotice(`Data peserta "${studentToDelete.nama}" (${studentToDelete.nim}) berhasil dihapus permanen dari database cloud.`);
      setStudentToDelete(null);
      setTimeout(() => setDeleteSuccessNotice(''), 4500);
    } catch (err) {
      console.error("Gagal menghapus mahasiswa:", err);
      alert("Gagal menghapus data peserta. Silakan coba lagi.");
    } finally {
      setActionLoading(false);
    }
  };

  const formatTimer = (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div className="py-6 sm:py-8 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-6">
      
      {/* Top Admin Header Bar */}
      <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/90 shadow-card flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-instiper-green to-instiper-darkgreen text-white flex items-center justify-center font-bold text-lg shadow-green-glow">
            {adminUser?.name ? adminUser.name.charAt(0) : 'A'}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-lg font-black text-slate-800">
                {adminUser?.name || 'Asisten Praktikum'}
              </h2>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-200">
                {adminUser?.role || 'Koordinator'}
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-900 border border-amber-300">
                Sesi Aktif: {activeWave}
              </span>
            </div>
            {/* Subjudul Sesuai Revisi Permintaan User */}
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              Portal Monitoring Realtime
            </p>
          </div>
        </div>

        {/* Action Buttons Top */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
          <button
            onClick={handleManualSync}
            disabled={isSyncing}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-blue-50 hover:bg-blue-100 border border-blue-300 text-blue-800 font-bold text-xs transition-colors cursor-pointer disabled:opacity-50"
            title="Sinkronkan data dengan cloud realtime"
          >
            <RefreshCw className={`w-4 h-4 text-blue-700 ${isSyncing ? 'animate-spin' : ''}`} />
            <span>{isSyncing ? 'Menyinkronkan...' : 'Sinkronkan Data'}</span>
          </button>

          <button
            onClick={() => setIsQrModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-instiper-gold to-amber-500 hover:from-amber-400 hover:to-amber-600 text-instiper-darkgreen font-extrabold text-xs shadow-gold-glow transition-all cursor-pointer"
          >
            <QrIcon className="w-4 h-4 text-instiper-darkgreen" />
            <span>Tampilkan QR Code</span>
          </button>

          <button
            onClick={() => setIsWaveModalOpen(true)}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 text-emerald-800 font-bold text-xs transition-colors cursor-pointer"
          >
            <Layers className="w-4 h-4 text-emerald-700" />
            <span>Kelola Gelombang</span>
          </button>

          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </button>

          <button
            onClick={() => setIsQuizModalOpen(true)}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 font-bold text-xs transition-colors cursor-pointer"
          >
            <BookOpen className="w-4 h-4 text-instiper-green" />
            <span className="hidden sm:inline">Bank Soal</span>
          </button>

          <button
            onClick={onOpenDbModal}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 font-bold text-xs transition-colors cursor-pointer"
          >
            <Database className="w-4 h-4 text-emerald-600" />
            <span className="hidden sm:inline">Database</span>
          </button>

          <button
            onClick={onLogout}
            title="Keluar dari sesi Admin"
            className="p-2.5 rounded-xl border border-slate-300 hover:bg-red-50 hover:text-red-600 text-slate-500 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>

      {deleteSuccessNotice && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-bold flex items-center justify-between shadow-xs animate-fade-in">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>{deleteSuccessNotice}</span>
          </div>
          <button onClick={() => setDeleteSuccessNotice('')} className="text-emerald-600 hover:text-emerald-900">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {syncToast && (
        <div className="p-4 rounded-2xl bg-blue-50 border border-blue-300 text-blue-900 text-xs font-bold flex items-center justify-between shadow-xs animate-fade-in">
          <div className="flex items-center gap-2.5">
            <RefreshCw className="w-5 h-5 text-blue-600 shrink-0" />
            <span>{syncToast}</span>
          </div>
          <button onClick={() => setSyncToast('')} className="text-blue-600 hover:text-blue-900">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* =====================================================================
          1. PANEL MONITORING ROTASI STASIUN & KONTROL MULAI OLEH ADMIN
          (PENYELARASAN TEMA TERANG INSTITUSI - BEBAS BLOK GELAP/HITAM)
          ===================================================================== */}
      <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/90 shadow-card space-y-5">
        
        {/* Header Panel Monitoring */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 text-xs font-bold border border-emerald-200 mb-2">
              <Compass className="w-3.5 h-3.5 text-emerald-600" />
              <span>Monitoring Posisi Stasiun & Rotasi Lapangan Real-Time</span>
            </div>
            
            <h3 className="text-lg sm:text-xl font-black text-slate-800 flex items-center gap-2">
              <span>Status Rotasi: {activeWave}</span>
              {rotationStatus.isStarted ? (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-300">
                  Putaran {rotationStatus.currentRound} dari 6
                </span>
              ) : (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-amber-100 text-amber-900 border border-amber-300">
                  Menunggu Dimulai Admin
                </span>
              )}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Urutan stasiun searah jarum jam: Stasiun A s.d. F dikunjungi oleh seluruh kelompok (20 menit/stasiun).
            </p>
          </div>

          {/* Action / Trigger Mulai Jadwal Rotasi */}
          <div className="flex flex-wrap items-center gap-3">
            {!rotationStatus.isStarted ? (
              <button
                type="button"
                onClick={handleStartRotation}
                className="px-6 py-3 rounded-2xl bg-gradient-to-r from-instiper-green to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white font-extrabold text-xs sm:text-sm flex items-center gap-2 shadow-green-glow transition-all cursor-pointer active:scale-95"
              >
                <Play className="w-4 h-4 fill-white text-white" />
                <span>Mulai Jadwal Rotasi Lapangan</span>
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                
                {/* Timer 20 Menit per Putaran */}
                <div className={`px-4 py-2 rounded-2xl flex items-center gap-3 transition-all ${
                  isRotationDelayed 
                    ? 'bg-red-50 border-2 border-red-500 text-red-700 animate-pulse' 
                    : 'bg-emerald-50/80 border border-emerald-200 text-emerald-900'
                }`}>
                  <div>
                    <div className="text-[9px] uppercase font-bold text-slate-500">
                      {isRotationDelayed ? '⚠️ Terlambat (>20m)' : 'Timer Putaran'}
                    </div>
                    <div className="text-xl font-black font-mono tracking-wider">
                      {formatTimer(rotationElapsed)}
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setRotationTimerRunning(!rotationTimerRunning)}
                      className="p-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 cursor-pointer"
                      title={rotationTimerRunning ? 'Jeda Timer' : 'Jalankan Timer'}
                    >
                      {rotationTimerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                {/* Tombol Peringatan Cepat (Broadcast) */}
                <button
                  type="button"
                  onClick={handleBroadcastAlert}
                  className="px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-extrabold text-xs flex items-center gap-2 shadow-xs transition-all cursor-pointer"
                  title="Kirim alarm suara dan instruksi pindah stasiun ke seluruh HP mahasiswa & coass"
                >
                  <Bell className="w-4 h-4 text-yellow-300" />
                  <span>Kirim Peringatan Cepat</span>
                </button>

                {/* Tombol Reset */}
                <button
                  type="button"
                  onClick={handleResetRotation}
                  className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer"
                  title="Hentikan / Reset Jadwal Rotasi"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* 6 Stations Live Mapping (Desain Bersih & Elegan Sesuai Institusi) */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {ROTATION_STATIONS.map((st) => {
            const currentRoundNum = rotationStatus.isStarted ? rotationStatus.currentRound : 1;
            const visitingGroup = getGroupForStation(st.code, currentRoundNum);
            return (
              <div 
                key={st.code}
                className={`p-4 rounded-2xl border transition-all text-left ${
                  isRotationDelayed 
                    ? 'bg-red-50/60 border-red-300' 
                    : 'bg-emerald-50/40 border-emerald-200/80 hover:border-emerald-300 hover:bg-emerald-50'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="w-7 h-7 rounded-xl bg-instiper-green text-white font-black text-xs flex items-center justify-center shadow-xs">
                    {st.code}
                  </span>
                  <span className="text-[10px] text-emerald-800 font-bold bg-emerald-100 px-1.5 py-0.5 rounded">
                    P{currentRoundNum}
                  </span>
                </div>
                <h4 className="font-extrabold text-xs sm:text-sm text-slate-800 truncate">
                  {st.shortName}
                </h4>
                <div className="mt-2.5 pt-2 border-t border-emerald-200/60">
                  <span className="text-[9px] text-slate-400 block uppercase font-bold">
                    Kelompok Saat Ini:
                  </span>
                  <span className="text-xs font-black text-instiper-darkgreen truncate block mt-0.5">
                    {visitingGroup}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Stepper Buttons Putaran */}
        {rotationStatus.isStarted && (
          <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-100">
            <button
              type="button"
              onClick={handlePrevMonitoringRound}
              disabled={rotationStatus.currentRound <= 1}
              className="px-3.5 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-30 text-slate-700 font-bold cursor-pointer"
            >
              ← Putaran Sebelumnya
            </button>
            <span className="text-slate-600 font-bold">
              Putaran {rotationStatus.currentRound} dari 6 (Setiap Putaran = 20 Menit)
            </span>
            <button
              type="button"
              onClick={handleNextMonitoringRound}
              disabled={rotationStatus.currentRound >= 6}
              className="px-4 py-1.5 rounded-xl bg-instiper-green hover:bg-instiper-darkgreen disabled:opacity-30 text-white font-bold cursor-pointer shadow-xs"
            >
              Putaran Berikutnya →
            </button>
          </div>
        )}
      </div>

      {/* =====================================================================
          2. KONTROL UJIAN QUIZ SERENTAK PER GELOMBANG
          ===================================================================== */}
      <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/90 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100 mb-5">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-800 text-xs font-bold border border-blue-200 mb-1">
              <Lock className="w-3.5 h-3.5 text-blue-600" />
              <span>Sinkronisasi Ujian Serentak</span>
            </div>
            <h3 className="text-base sm:text-lg font-black text-slate-800">
              Kontrol Pembukaan Quiz Evaluasi per Gelombang
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Quiz terkunci secara otomatis hingga Admin mengaktifkan tombol mulai serentak di bawah ini.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {DEFAULT_WAVES.map((wave) => {
            const isUnlocked = Boolean(waveQuizSync[wave]);
            return (
              <div 
                key={wave}
                className={`p-5 rounded-2xl border transition-all flex items-center justify-between gap-4 ${
                  isUnlocked 
                    ? 'bg-emerald-50/80 border-emerald-300' 
                    : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs sm:text-sm font-black text-slate-800">
                      {wave}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      isUnlocked 
                        ? 'bg-emerald-600 text-white' 
                        : 'bg-slate-200 text-slate-700'
                    }`}>
                      {isUnlocked ? '🟢 TERBUKA / UJIAN BERJALAN' : '🔴 TERKUNCI'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    {isUnlocked 
                      ? 'Peserta pada gelombang ini dapat mengerjakan soal quiz.' 
                      : 'Halaman quiz pada HP peserta menampilkan layar tunggu serentak.'}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleToggleQuizSync(wave)}
                  className={`px-4 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 transition-all cursor-pointer shadow-xs shrink-0 ${
                    isUnlocked 
                      ? 'bg-amber-600 hover:bg-amber-700 text-white' 
                      : 'bg-instiper-green hover:bg-instiper-darkgreen text-white'
                  }`}
                >
                  {isUnlocked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                  <span>{isUnlocked ? 'Kunci Ujian' : 'Buka & Mulai Ujian'}</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* =====================================================================
          3. TOP 3 LEADERBOARD & FAIR TIE-BREAKER SPINNER (BERURUTAN ADIL)
          ===================================================================== */}
      <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/90 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100 mb-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center font-black">
              <Trophy className="w-6 h-6 text-instiper-gold" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black text-slate-800">
                Peringkat Top 3 & Undian Fair Spin Wheel
              </h3>
              <p className="text-xs text-slate-500">
                Penentuan juara berurutan: Juara 1 → Juara 2 → Juara 3. Spinner hanya aktif jika terdapat ≥ 2 peserta dengan nilai sama persis.
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {DEFAULT_WAVES.map((wave) => {
            const data = waveTopRankings[wave] || {};
            const winners = data.winners || {};

            return (
              <div key={wave} className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
                <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                  <span className="text-xs font-black text-slate-800 uppercase tracking-wider">
                    {wave}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-slate-500">
                      {data.scoredCount || 0} Mahasiswa Selesai Quiz
                    </span>
                    {(winners['Juara 1'] || winners['Juara 2'] || winners['Juara 3']) && (
                      <button
                        type="button"
                        onClick={() => handleResetWinners(wave)}
                        className="text-[10px] text-red-600 hover:underline font-bold"
                        title="Reset pemenang gelombang ini"
                      >
                        Reset Pemenang
                      </button>
                    )}
                  </div>
                </div>

                {/* Juara 1, 2, 3 Cards */}
                {[
                  { rank: 'Juara 1', key: 'rank1', badgeClass: 'bg-amber-100 text-amber-900 border-amber-300' },
                  { rank: 'Juara 2', key: 'rank2', badgeClass: 'bg-slate-200 text-slate-800 border-slate-300' },
                  { rank: 'Juara 3', key: 'rank3', badgeClass: 'bg-orange-100 text-orange-900 border-orange-300' }
                ].map(({ rank, key, badgeClass }, rIdx) => {
                  const rankInfo = data[key] || { score: null, candidates: [], winner: null, isTied: false };
                  const fixedWinner = winners[rank] || rankInfo.winner;
                  const candidates = rankInfo.candidates || [];
                  const isTied = rankInfo.isTied && !winners[rank];

                  // Syarat berurutan: Juara 2 hanya bisa diputar jika Juara 1 sudah ditentukan; Juara 3 hanya jika Juara 2 sudah ditentukan
                  const canSpin = (rIdx === 0) || 
                                  (rIdx === 1 && (winners['Juara 1'] || data.rank1.winner)) ||
                                  (rIdx === 2 && (winners['Juara 2'] || data.rank2.winner));

                  return (
                    <div 
                      key={rank}
                      className="p-3.5 rounded-xl bg-white border border-slate-200 flex items-center justify-between gap-3 shadow-xs"
                    >
                      <div className="flex items-center gap-3">
                        <span className={`w-8 h-8 rounded-xl font-black text-xs flex items-center justify-center border ${badgeClass}`}>
                          #{rIdx + 1}
                        </span>

                        <div>
                          <div className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                            <span>{rank}</span>
                            {rankInfo.score !== null && (
                              <span className="text-[11px] font-mono text-emerald-700 font-bold">
                                ({rankInfo.score} Poin)
                              </span>
                            )}
                          </div>

                          <div className="text-[11px] text-slate-600 mt-0.5">
                            {fixedWinner ? (
                              <span className="font-bold text-emerald-800">
                                🏆 {fixedWinner.nama} ({fixedWinner.nim})
                              </span>
                            ) : isTied ? (
                              <span className="text-amber-700 font-bold">
                                ⚖️ Imbang {candidates.length} Mahasiswa (Skor {rankInfo.score})
                              </span>
                            ) : candidates.length === 1 ? (
                              <span className="font-bold text-slate-800">
                                {candidates[0].nama} ({candidates[0].nim})
                              </span>
                            ) : (
                              <span className="text-slate-400 italic">Belum ada peraih</span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Tombol Spinner: HANYA aktif jika terdapat ≥ 2 peserta dengan nilai sama persis */}
                      {isTied ? (
                        <button
                          type="button"
                          disabled={!canSpin}
                          onClick={() => handleOpenSpinner(wave, rank, candidates)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-black flex items-center gap-1 shadow-sm transition-all cursor-pointer ${
                            canSpin 
                              ? 'bg-gradient-to-r from-amber-500 to-instiper-gold text-instiper-darkgreen hover:brightness-105 active:scale-95' 
                              : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                          }`}
                          title={canSpin ? `Putar undian tie-breaker untuk ${rank}` : `Selesaikan peringkat sebelumnya terlebih dahulu`}
                        >
                          <RotateCw className="w-3.5 h-3.5" />
                          <span>Spin Roda</span>
                        </button>
                      ) : (
                        <span className="text-[10px] text-slate-400 font-medium italic">
                          {candidates.length === 1 ? 'Pemenang Tunggal' : '-'}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>

      {/* Realtime Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5 sm:gap-4">
        <div className="bg-white rounded-3xl p-5 border border-slate-200/90 shadow-card">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Total Check-In</span>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-instiper-green flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <span className="text-2xl sm:text-3xl font-black text-slate-800 font-mono">
            {stats.total}
          </span>
          <p className="text-[11px] text-slate-400 mt-1 font-medium">
            {selectedWave === 'ALL' ? 'Semua Gelombang' : selectedWave}
          </p>
        </div>

        <div className="bg-white rounded-3xl p-5 border border-slate-200/90 shadow-card">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Sedang Praktikum</span>
            <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Wrench className="w-4 h-4" />
            </div>
          </div>
          <span className="text-2xl sm:text-3xl font-black text-amber-600 font-mono">
            {stats.sedangPraktikum}
          </span>
          <p className="text-[11px] text-slate-400 mt-1 font-medium">Eksplorasi Alat</p>
        </div>

        <div className="bg-white rounded-3xl p-5 border border-slate-200/90 shadow-card">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Selesai Quiz</span>
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Award className="w-4 h-4" />
            </div>
          </div>
          <span className="text-2xl sm:text-3xl font-black text-blue-600 font-mono">
            {stats.quizDone}
          </span>
          <p className="text-[11px] text-slate-400 mt-1 font-medium">Menunggu Check-Out</p>
        </div>

        <div className="bg-white rounded-3xl p-5 border border-slate-200/90 shadow-card">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Sudah Check-Out</span>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-instiper-darkgreen flex items-center justify-center">
              <UserCheck className="w-4 h-4" />
            </div>
          </div>
          <span className="text-2xl sm:text-3xl font-black text-instiper-darkgreen font-mono">
            {stats.checkedOut}
          </span>
          <p className="text-[11px] text-slate-400 mt-1 font-medium">Selesai Lengkap</p>
        </div>

        <div className="bg-white rounded-3xl p-5 border border-slate-200/90 shadow-card">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Rata-Rata Nilai</span>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-instiper-green flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-2xl sm:text-3xl font-black text-slate-800 font-mono">
              {stats.avgScore}
            </span>
            <span className="text-xs text-slate-400 font-bold">/ 100</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1 font-medium">Evaluasi Materi Quiz</p>
        </div>

        <div className="bg-gradient-to-br from-amber-50/70 via-white to-amber-50/30 rounded-3xl p-5 border border-amber-200 shadow-card relative overflow-hidden">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-black text-amber-900 uppercase tracking-wider">
              {selectedWave === 'ALL' ? 'Tertinggi (Semua)' : `Tertinggi (${selectedWave})`}
            </span>
            <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shadow-xs">
              <Trophy className="w-4 h-4 text-instiper-gold" />
            </div>
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-2xl sm:text-3xl font-black text-amber-950 font-mono">
              {stats.highestScore !== null ? stats.highestScore : '-'}
            </span>
            {stats.highestScore !== null && <span className="text-xs text-amber-700 font-bold">/ 100</span>}
          </div>
          <p className="text-[11px] text-amber-900 font-bold mt-1 truncate" title={stats.topScorers.map(s => s.nama).join(', ')}>
            {stats.topScorers.length === 0 
              ? 'Belum ada quiz' 
              : stats.topScorers.length === 1 
              ? `${stats.topScorers[0].nama} (${stats.topScorers[0].gelombang || 'G1'})` 
              : `${stats.topScorers[0].nama} (+${stats.topScorers.length - 1} mhs)`}
          </p>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white rounded-3xl p-5 border border-slate-200/90 shadow-card space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
              <Search className="w-4 h-4" />
            </div>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Cari Nama / NIM Mahasiswa..."
              className="w-full pl-10 pr-4 py-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-instiper-green font-medium"
            />
          </div>

          <div>
            <select
              value={selectedWave}
              onChange={(e) => setSelectedWave(e.target.value)}
              className="w-full px-3 py-2.5 text-xs rounded-xl border border-slate-300 bg-white font-bold text-emerald-900 focus:outline-none focus:ring-2 focus:ring-instiper-green"
            >
              <option value="ALL">Semua Gelombang (Keseluruhan)</option>
              {waves.map((w, idx) => (
                <option key={idx} value={w}>
                  {w} {w === activeWave ? '(Sesi Aktif)' : ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="w-full px-3 py-2.5 text-xs rounded-xl border border-slate-300 bg-white font-medium focus:outline-none focus:ring-2 focus:ring-instiper-green"
            >
              <option value="ALL">Semua Status Praktikum</option>
              <option value="check_in">Hanya Check-In (Absen Datang)</option>
              <option value="logbook_done">Sedang Eksplorasi (Logbook)</option>
              <option value="quiz_done">Selesai Quiz</option>
              <option value="checked_out">Sudah Check-Out (Selesai)</option>
            </select>
          </div>

          <div>
            <select
              value={selectedProdi}
              onChange={(e) => setSelectedProdi(e.target.value)}
              className="w-full px-3 py-2.5 text-xs rounded-xl border border-slate-300 bg-white font-medium focus:outline-none focus:ring-2 focus:ring-instiper-green truncate"
            >
              <option value="ALL">Semua Program Studi</option>
              {STUDY_PROGRAMS.map((p, idx) => (
                <option key={idx} value={p}>{p}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-xs text-slate-500 border-t border-slate-100">
          <div>
            Menampilkan <strong className="text-slate-800">{filteredAttendances.length}</strong> dari{' '}
            <strong className="text-slate-800">{attendances.length}</strong> mahasiswa terdaftar{' '}
            {selectedWave !== 'ALL' && <span className="font-bold text-instiper-green">({selectedWave})</span>}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={backupInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleImportBackupFile}
              className="hidden"
            />
            <button
              onClick={handleImportBackupClick}
              className="px-3 py-1.5 rounded-lg border border-amber-200 text-amber-700 bg-amber-50 hover:bg-amber-100 font-bold transition-colors cursor-pointer flex items-center gap-1.5"
              title="Muat ulang data mahasiswa dari file backup_data_mahasiswa.json"
            >
              <Upload className="w-3.5 h-3.5 text-amber-600" />
              <span>Import Backup JSON</span>
            </button>

            <button
              onClick={handleExportExcel}
              className="px-3 py-1.5 rounded-lg border border-emerald-200 text-emerald-700 bg-emerald-50 hover:bg-emerald-100 font-bold transition-colors cursor-pointer flex items-center gap-1.5"
              title="Download rekap data mahasiswa dalam format Excel (.xlsx)"
            >
              <Download className="w-3.5 h-3.5 text-emerald-600" />
              <span>Download Excel (.xlsx)</span>
            </button>

            <button
              onClick={handleManualSync}
              disabled={isSyncing}
              className="px-3 py-1.5 rounded-lg border border-blue-200 text-blue-700 bg-blue-50 hover:bg-blue-100 font-bold transition-colors cursor-pointer flex items-center gap-1.5 disabled:opacity-40"
              title="Perbarui & sinkronkan data langsung dari cloud"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-blue-600 ${isSyncing ? 'animate-spin' : ''}`} />
              <span>{isSyncing ? 'Sinkronisasi...' : 'Sinkronkan Data'}</span>
            </button>

            <button
              onClick={handleClearAll}
              disabled={actionLoading || attendances.length === 0}
              className="px-3 py-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 font-bold transition-colors cursor-pointer flex items-center gap-1.5 disabled:opacity-40"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Kosongkan Database Cloud</span>
            </button>
          </div>
        </div>
      </div>

      {/* Tabel Rekapitulasi Presensi & Logbook Mahasiswa */}
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3.5 px-4">No</th>
                <th className="py-3.5 px-4">Mahasiswa (Foto & Nama)</th>
                <th className="py-3.5 px-4">Kelompok & Sesi</th>
                <th className="py-3.5 px-4">Program Studi</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-center">Waktu Presensi</th>
                <th className="py-3.5 px-4 text-center">Logbook Alat</th>
                <th className="py-3.5 px-4 text-center">Nilai Quiz</th>
                <th className="py-3.5 px-4 text-center">Integritas</th>
                <th className="py-3.5 px-4 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredAttendances.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-12 text-center text-slate-400">
                    Belum ada data mahasiswa masuk pada kriteria ini. Data dari HP mahasiswa akan otomatis tersinkronisasi di sini secara real-time.
                  </td>
                </tr>
              ) : (
                filteredAttendances.map((item, index) => {
                  let statusBadge = (
                    <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-slate-100 text-slate-700 border border-slate-200">
                      Check-In
                    </span>
                  );
                  if (item.status === 'logbook_done') {
                    statusBadge = (
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-800 border border-amber-200">
                        Eksplorasi Alat
                      </span>
                    );
                  } else if (item.status === 'quiz_done') {
                    statusBadge = (
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-blue-100 text-blue-800 border border-blue-200">
                        Quiz Selesai
                      </span>
                    );
                  } else if (item.status === 'checked_out') {
                    statusBadge = (
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center gap-1 w-fit">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        <span>Selesai</span>
                      </span>
                    );
                  }

                  return (
                    <tr 
                      key={item.id} 
                      className="hover:bg-emerald-50/40 transition-colors cursor-pointer group"
                      onClick={() => setSelectedStudentForDetail(item)}
                    >
                      <td className="py-3.5 px-4 font-mono font-medium text-slate-400">
                        {index + 1}
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2.5">
                          {item.foto ? (
                            <img 
                              src={item.foto} 
                              alt="" 
                              className="w-9 h-9 rounded-lg object-cover border border-emerald-500 shrink-0" 
                            />
                          ) : (
                            <div className="w-9 h-9 rounded-lg bg-slate-200 font-bold flex items-center justify-center shrink-0">
                              {item.nama ? item.nama.charAt(0) : '?'}
                            </div>
                          )}
                          <div>
                            <div className="font-extrabold text-slate-800 group-hover:text-instiper-darkgreen transition-colors">
                              {item.nama || '(Tanpa Nama)'}
                            </div>
                            <div className="font-mono text-[11px] text-slate-500 font-semibold">
                              {item.nim || '-'}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-800">
                          {item.kelompok || 'Kelompok 1'}
                        </div>
                        <span className="inline-block mt-0.5 px-2 py-0.5 rounded-full text-[9px] font-black bg-emerald-50 text-emerald-800 border border-emerald-200">
                          {item.gelombang || 'Gelombang 1'}
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-700">
                          {item.prodi}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        {statusBadge}
                      </td>

                      <td className="py-3.5 px-4 text-center font-mono text-[11px]">
                        <div className="text-slate-700 font-medium">In: {item.checkInTime || '-'}</div>
                        <div className="text-slate-400">Out: {item.checkOutTime || '-'}</div>
                      </td>

                      <td className="py-3.5 px-4 text-center">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 font-extrabold text-slate-800">
                          <Wrench className="w-3 h-3 text-instiper-green" />
                          <span>{item.logbook ? item.logbook.length : 0} Alat</span>
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-center font-mono">
                        {item.quizScore !== null ? (
                          <span className={`px-2 py-0.5 rounded-md font-extrabold ${
                            item.quizScore >= 80 
                              ? 'bg-emerald-100 text-emerald-800' 
                              : item.quizScore >= 60 
                              ? 'bg-amber-100 text-amber-800' 
                              : 'bg-red-100 text-red-800'
                          }`}>
                            {item.quizScore}
                          </span>
                        ) : (
                          <span className="text-slate-300">-</span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-center">
                        {item.quizDisqualified ? (
                          <span className="px-2 py-0.5 rounded bg-red-600 text-white font-extrabold text-[10px]">
                            DISKUALIFIKASI
                          </span>
                        ) : item.quizViolations > 0 ? (
                          <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-bold text-[10px]">
                            ⚠️ {item.quizViolations}x Pindah Tab
                          </span>
                        ) : (
                          <span className="text-emerald-700 font-bold text-[10px]">
                            Aman (0)
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-center" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => setSelectedStudentForDetail(item)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-instiper-green hover:bg-slate-100 transition-colors"
                            title="Lihat Detail Logbook & Nilai"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setStudentToDelete(item)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                            title="Hapus Data Peserta Ini (Permanen)"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modals */}
      <QRGeneratorModal 
        isOpen={isQrModalOpen}
        onClose={() => setIsQrModalOpen(false)}
      />

      <WaveManagerModal 
        isOpen={isWaveModalOpen}
        onClose={() => setIsWaveModalOpen(false)}
        waves={waves}
        activeWave={activeWave}
        onUpdateWaves={onUpdateWaves}
        attendances={attendances}
      />

      <StudentDetailModal 
        student={selectedStudentForDetail}
        isOpen={Boolean(selectedStudentForDetail)}
        onClose={() => setSelectedStudentForDetail(null)}
      />

      <QuizManagerModal 
        isOpen={isQuizModalOpen}
        onClose={() => setIsQuizModalOpen(false)}
        questions={quizQuestions}
        onUpdateQuestions={onUpdateQuestions}
      />

      {/* Modal Undian Fair Tie-Breaker Spinner */}
      <RewardSpinnerModal
        isOpen={spinnerModalOpen}
        onClose={() => setSpinnerModalOpen(false)}
        candidates={spinnerCandidates}
        rankTitle={spinnerRankTitle}
        onWinnerSelected={handleWinnerConfirmed}
      />

      {/* Modal Konfirmasi Hapus Peserta Anomali */}
      {studentToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-7 border border-slate-200 shadow-2xl relative">
            <div className="w-14 h-14 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto mb-4 border border-red-200">
              <Trash2 className="w-7 h-7" />
            </div>

            <h3 className="text-lg font-black text-slate-900 text-center">
              Hapus Data Peserta Permanen?
            </h3>
            <p className="text-xs text-slate-500 text-center mt-1">
              Apakah Anda yakin ingin menghapus data peserta ini dari sistem?
            </p>

            <div className="my-4 p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-400 font-medium">Nama Peserta:</span>
                <strong className="text-slate-800 text-right">{studentToDelete.nama}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400 font-medium">NIM:</span>
                <span className="font-mono font-bold text-slate-700">{studentToDelete.nim}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400 font-medium">Kelompok:</span>
                <span className="font-bold text-slate-800">{studentToDelete.kelompok || 'Kelompok 1'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400 font-medium">Gelombang:</span>
                <span className="font-bold text-emerald-800">{studentToDelete.gelombang || 'Gelombang 1'}</span>
              </div>
              <div className="pt-2 border-t border-slate-200/80 mt-2 text-[11px] text-red-600 leading-relaxed font-medium">
                ⚠️ Seluruh riwayat presensi, eksplorasi alat, dan nilai quiz akan dihapus permanen dari server database cloud. Data tidak akan muncul kembali saat reload.
              </div>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                disabled={actionLoading}
                onClick={() => setStudentToDelete(null)}
                className="flex-1 py-3 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={actionLoading}
                onClick={handleConfirmDeleteStudent}
                className="flex-1 py-3 px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs transition-colors shadow-xs cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                {actionLoading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Menghapus...</span>
                  </>
                ) : (
                  <span>Ya, Hapus Permanen</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
