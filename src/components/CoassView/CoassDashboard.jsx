import React, { useState, useEffect } from 'react';
import { 
  ROTATION_STATIONS, 
  DEFAULT_WAVES, 
  getStationScheduleForCoass,
  parseGroupNumber,
  playNotificationSound
} from '../../config/constants';
import { 
  toggleGroupStationCheck, 
  getGroupStationCheck,
  submitCoassEvaluation,
  getLocalAttendances,
  syncCloudAttendances
} from '../../services/attendanceService';
import { 
  Wrench, 
  Users, 
  CheckCircle, 
  Clock, 
  Award, 
  Layers, 
  UserCheck, 
  ChevronRight, 
  Sparkles,
  Camera,
  Search,
  Check,
  X,
  ShieldCheck,
  Lock,
  LogOut,
  RefreshCw
} from 'lucide-react';

export default function CoassDashboard({ 
  attendances = [], 
  activeWave = DEFAULT_WAVES[0],
  coassUser = null,
  onLogout = null
}) {
  const [selectedStation, setSelectedStation] = useState(coassUser?.stationCode || ROTATION_STATIONS[0].code);
  const [selectedWave, setSelectedWave] = useState(activeWave || DEFAULT_WAVES[0]);
  const [activeRound, setActiveRound] = useState(1);
  const [selectedPhotoModal, setSelectedPhotoModal] = useState(null);

  // Rubrik Nilai Input Per Mahasiswa
  const [scoresInput, setScoresInput] = useState({});
  const [savingStudentId, setSavingStudentId] = useState(null);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState('');
  const [isSyncing, setIsSyncing] = useState(false);

  // Info Stasiun Terpilih
  const currentStation = ROTATION_STATIONS.find(s => s.code === selectedStation) || ROTATION_STATIONS[0];
  
  // Jadwal 6 Putaran untuk Stasiun ini
  const coassSchedule = getStationScheduleForCoass(selectedStation);
  
  // Kelompok yang sedang bertugas di Putaran aktif
  const currentGroupSchedule = coassSchedule[activeRound - 1];
  const currentGroupName = currentGroupSchedule?.group || 'Kelompok 1';

  // Cek Status Kehadiran Kelompok di Stasiun
  const [isGroupPresent, setIsGroupPresent] = useState(false);

  useEffect(() => {
    const present = getGroupStationCheck(selectedWave, currentGroupName, selectedStation);
    setIsGroupPresent(present);
  }, [selectedWave, currentGroupName, selectedStation]);

  const handleToggleGroupAttendance = async () => {
    const nextVal = !isGroupPresent;
    setIsGroupPresent(nextVal);
    await toggleGroupStationCheck(selectedWave, currentGroupName, selectedStation, nextVal);
    playNotificationSound('chime');
  };

  const handleManualSync = async () => {
    setIsSyncing(true);
    try {
      await syncCloudAttendances();
      playNotificationSound('chime');
    } catch (e) {
      console.warn("Gagal sync:", e);
    } finally {
      setIsSyncing(false);
    }
  };

  // Filter Mahasiswa yang terdaftar di Gelombang & Kelompok ini
  const groupStudents = attendances.filter(s => {
    const matchWave = (s.gelombang || '').trim() === selectedWave.trim();
    const matchGroup = (s.kelompok || '').trim() === currentGroupName.trim();
    return matchWave && matchGroup;
  });

  // Handle Score Input Change
  const handleScoreChange = (studentId, field, value) => {
    setScoresInput(prev => ({
      ...prev,
      [studentId]: {
        ...(prev[studentId] || {}),
        [field]: Number(value)
      }
    }));
  };

  const handleSaveEvaluation = async (student) => {
    const currentInput = scoresInput[student.id] || {};
    const existing = (student.objectiveScores && student.objectiveScores[selectedStation]) || {};

    const keaktifan = currentInput.keaktifan !== undefined ? currentInput.keaktifan : (existing.keaktifan || 40);
    const pemahaman = currentInput.pemahaman !== undefined ? currentInput.pemahaman : (existing.pemahaman || 45);
    const total = Math.min(100, Math.max(0, keaktifan + pemahaman));

    setSavingStudentId(student.id);
    try {
      await submitCoassEvaluation(student.id, {
        stationCode: selectedStation,
        stationName: currentStation.shortName,
        keaktifan,
        pemahaman,
        total,
        coassName: currentStation.defaultCoass
      });
      setSaveSuccessMsg(`Nilai untuk ${student.nama} berhasil disimpan!`);
      playNotificationSound('tick');
      setTimeout(() => setSaveSuccessMsg(''), 3000);
    } catch (err) {
      console.error(err);
    } finally {
      setSavingStudentId(null);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Photo Preview Modal */}
      {selectedPhotoModal && (
        <div 
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 cursor-pointer"
          onClick={() => setSelectedPhotoModal(null)}
        >
          <div className="bg-white rounded-3xl p-5 max-w-sm w-full text-center" onClick={(e) => e.stopPropagation()}>
            <img 
              src={selectedPhotoModal.foto} 
              alt={selectedPhotoModal.nama} 
              className="w-full aspect-square object-cover rounded-2xl border-2 border-emerald-600 mb-3 shadow-md"
            />
            <h4 className="font-extrabold text-slate-900 text-base">{selectedPhotoModal.nama}</h4>
            <p className="text-xs text-slate-500 font-mono">NIM: {selectedPhotoModal.nim}</p>
            <p className="text-xs text-emerald-700 font-bold mt-1">{selectedPhotoModal.prodi}</p>
            <button
              onClick={() => setSelectedPhotoModal(null)}
              className="mt-4 px-6 py-2 rounded-xl bg-slate-900 text-white font-bold text-xs"
            >
              Tutup Preview
            </button>
          </div>
        </div>
      )}

      {/* Header Banner - Clean Institutional Theme */}
      <div className="bg-gradient-to-r from-emerald-800 via-emerald-700 to-instiper-darkgreen text-white rounded-3xl p-6 sm:p-8 shadow-elevated relative overflow-hidden">
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-instiper-gold/20 text-instiper-gold text-xs font-bold mb-2">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Portal Fasilitator Lapangan / Coass Stasiun</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black">
              Verifikasi & Evaluasi Praktikan Lapangan
            </h2>
            <p className="text-emerald-100 text-xs sm:text-sm mt-1 max-w-2xl">
              Pilih stasiun alat yang Anda jaga untuk melihat rotasi kelompok yang bertugas, memverifikasi foto selfie mahasiswa, dan memberikan nilai keaktifan objektif.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {coassUser && (
              <div className="bg-white/10 border border-white/20 rounded-2xl px-4 py-2.5 text-left">
                <span className="text-[10px] text-emerald-300 font-bold uppercase block">Fasilitator Bertugas</span>
                <span className="text-xs sm:text-sm font-extrabold text-white block truncate max-w-[160px]">
                  {coassUser.name}
                </span>
              </div>
            )}

            <div className="bg-white/10 border border-white/20 rounded-2xl p-3 text-right">
              <div className="text-[10px] text-emerald-300 font-bold uppercase">Sesi Gelombang</div>
              <select
                value={selectedWave}
                onChange={(e) => setSelectedWave(e.target.value)}
                className="bg-transparent text-white font-bold text-xs sm:text-sm focus:outline-none cursor-pointer mt-0.5"
              >
                {DEFAULT_WAVES.map((w, idx) => (
                  <option key={idx} value={w} className="text-slate-900">
                    {w}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={handleManualSync}
              disabled={isSyncing}
              className="px-3.5 py-3 rounded-2xl bg-white/15 hover:bg-white/25 border border-white/30 text-white font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer active:scale-95 shadow-sm disabled:opacity-50"
              title="Sinkronkan data realtime dengan cloud"
            >
              <RefreshCw className={`w-4 h-4 text-emerald-200 ${isSyncing ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">{isSyncing ? 'Sinkronisasi...' : 'Sinkronkan'}</span>
            </button>

            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                className="px-3.5 py-3 rounded-2xl bg-white/15 hover:bg-white/25 border border-white/30 text-white font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer active:scale-95 shadow-sm"
                title="Kunci / Keluar dari sesi Coass"
              >
                <Lock className="w-4 h-4 text-instiper-gold" />
                <span className="hidden sm:inline">Kunci Portal</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Selector 6 Stasiun Alat Praktikum */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {ROTATION_STATIONS.map((st) => {
          const isSelected = selectedStation === st.code;
          return (
            <button
              key={st.code}
              type="button"
              onClick={() => setSelectedStation(st.code)}
              className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                isSelected
                  ? 'bg-instiper-green text-white border-instiper-darkgreen shadow-elevated ring-2 ring-emerald-400 scale-[1.02]'
                  : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-800'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className={`w-7 h-7 rounded-xl font-black text-xs flex items-center justify-center ${
                  isSelected ? 'bg-white text-emerald-800' : 'bg-slate-100 text-slate-700'
                }`}>
                  {st.code}
                </span>
                <span className={`text-[10px] font-bold ${isSelected ? 'text-emerald-200' : 'text-slate-400'}`}>
                  20 Min
                </span>
              </div>
              <h4 className="font-extrabold text-xs sm:text-sm truncate">
                {st.shortName}
              </h4>
              <p className={`text-[10px] mt-1 line-clamp-1 ${isSelected ? 'text-emerald-100' : 'text-slate-500'}`}>
                {st.defaultCoass}
              </p>
            </button>
          );
        })}
      </div>

      {/* Info Stasiun & Jadwal Rotasi 6 Putaran */}
      <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/90 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-100 mb-5">
          <div>
            <span className="text-xs font-bold text-emerald-700 uppercase tracking-wider block">
              Stasiun Terpilih
            </span>
            <h3 className="text-lg sm:text-xl font-black text-slate-800">
              {currentStation.name}
            </h3>
            <p className="text-xs text-slate-500 mt-1 max-w-xl">
              {currentStation.desc}
            </p>
          </div>

          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl px-4 py-2 text-xs">
            <span className="text-slate-500 font-semibold block">Fasilitator Utama:</span>
            <span className="font-extrabold text-emerald-900">{currentStation.defaultCoass}</span>
          </div>
        </div>

        {/* Stepper Putaran 1 s.d. 6 untuk Stasiun Ini */}
        <div>
          <div className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2.5 flex items-center justify-between">
            <span>Jadwal Kedatangan Kelompok (Putaran 1 s.d. 6):</span>
            <span className="text-emerald-700">Klik putaran untuk memverifikasi kelompok</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            {coassSchedule.map((item) => {
              const isCurrentRound = item.round === activeRound;
              return (
                <div
                  key={item.round}
                  onClick={() => setActiveRound(item.round)}
                  className={`p-3 rounded-xl border text-left cursor-pointer transition-all ${
                    isCurrentRound
                      ? 'bg-emerald-700 text-white border-emerald-800 ring-2 ring-emerald-400 shadow-md'
                      : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px] font-bold mb-1">
                    <span>Putaran {item.round}</span>
                    {isCurrentRound && <span className="bg-emerald-500 text-white px-1.5 py-0.2 rounded text-[9px]">AKTIF</span>}
                  </div>
                  <div className="font-extrabold text-xs truncate">
                    {item.group}
                  </div>
                  <div className="text-[10px] opacity-70 mt-0.5">
                    Durasi: 20 Menit
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Mahasiswa dalam Kelompok Terpilih */}
      <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/90 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100 mb-5">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-emerald-100 text-emerald-800 flex items-center justify-center font-black">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h4 className="text-base sm:text-lg font-black text-slate-800">
                  Daftar Praktikan: {currentGroupName}
                </h4>
                <span className="bg-emerald-100 text-emerald-800 text-xs font-bold px-2.5 py-0.5 rounded-full">
                  Putaran {activeRound} • {groupStudents.length} Mahasiswa
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Verifikasi kehadiran fisik di stand dan berikan nilai pengamatan lapangan.
              </p>
            </div>
          </div>

          {/* Toggle Checklist Kehadiran Kelompok */}
          <button
            type="button"
            onClick={handleToggleGroupAttendance}
            className={`px-5 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 transition-all cursor-pointer ${
              isGroupPresent
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm'
                : 'bg-white border-2 border-slate-300 hover:border-slate-400 text-slate-700'
            }`}
          >
            <CheckCircle className={`w-4 h-4 ${isGroupPresent ? 'text-white' : 'text-slate-400'}`} />
            <span>{isGroupPresent ? 'Kelompok Hadir di Stasiun' : 'Tandai Kelompok Hadir'}</span>
          </button>
        </div>

        {saveSuccessMsg && (
          <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-600" />
            <span>{saveSuccessMsg}</span>
          </div>
        )}

        {groupStudents.length === 0 ? (
          <div className="text-center py-10 px-4 rounded-2xl bg-slate-50 border border-dashed border-slate-200 text-slate-500 text-xs sm:text-sm">
            Belum ada mahasiswa yang memilih <strong>{currentGroupName}</strong> pada <strong>{selectedWave}</strong>.
          </div>
        ) : (
          <div className="space-y-4">
            {groupStudents.map((student, idx) => {
              const existingEval = (student.objectiveScores && student.objectiveScores[selectedStation]) || null;
              const currentInput = scoresInput[student.id] || {};

              const keaktifanVal = currentInput.keaktifan !== undefined 
                ? currentInput.keaktifan 
                : (existingEval?.keaktifan !== undefined ? existingEval.keaktifan : 40);

              const pemahamanVal = currentInput.pemahaman !== undefined 
                ? currentInput.pemahaman 
                : (existingEval?.pemahaman !== undefined ? existingEval.pemahaman : 45);

              const totalScore = Math.min(100, Math.max(0, Number(keaktifanVal) + Number(pemahamanVal)));

              return (
                <div 
                  key={student.id || idx}
                  className="p-4 sm:p-5 rounded-2xl border border-slate-200 hover:border-slate-300 transition-all bg-slate-50/50 flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
                >
                  {/* Foto Selfie & Biodata */}
                  <div className="flex items-center gap-3.5">
                    {student.foto ? (
                      <div 
                        className="relative cursor-pointer group shrink-0"
                        onClick={() => setSelectedPhotoModal(student)}
                        title="Klik untuk perbesar foto"
                      >
                        <img 
                          src={student.foto} 
                          alt={student.nama} 
                          className="w-14 h-14 rounded-xl object-cover border-2 border-emerald-500 shadow-sm group-hover:scale-105 transition-transform"
                        />
                        <div className="absolute inset-0 bg-black/30 rounded-xl opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition-opacity">
                          <Search className="w-4 h-4" />
                        </div>
                      </div>
                    ) : (
                      <div className="w-14 h-14 rounded-xl bg-slate-200 text-slate-600 font-black text-xl flex items-center justify-center shrink-0">
                        {student.nama.charAt(0)}
                      </div>
                    )}

                    <div>
                      <div className="flex items-center gap-2">
                        <h5 className="font-extrabold text-sm sm:text-base text-slate-800">
                          {student.nama}
                        </h5>
                        {existingEval && (
                          <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded-full">
                            Ternilai: {existingEval.total}/100
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 font-mono mt-0.5">
                        NIM: {student.nim}
                      </p>
                      <p className="text-[11px] text-slate-600 font-medium">
                        {student.prodi}
                      </p>
                    </div>
                  </div>

                  {/* Rubrik Penilaian Objektif Coass (Skala 1-100: Keaktifan maks 50, Pemahaman maks 50) */}
                  <div className="flex flex-wrap items-center gap-3 w-full md:w-auto justify-end pt-2 md:pt-0 border-t md:border-t-0 border-slate-200">
                    <div className="flex items-center gap-2">
                      <div className="text-right">
                        <label className="text-[10px] font-bold text-slate-500 uppercase block">
                          Keaktifan (1-50)
                        </label>
                        <input
                          type="number"
                          min="0"
                          max="50"
                          value={keaktifanVal}
                          onChange={(e) => handleScoreChange(student.id, 'keaktifan', e.target.value)}
                          className="w-16 px-2 py-1 text-center rounded-lg border border-slate-300 text-xs font-bold focus:outline-none focus:ring-1 focus:ring-instiper-green"
                        />
                      </div>

                      <div className="text-right">
                        <label className="text-[10px] font-bold text-slate-500 uppercase block">
                          Pemahaman (1-50)
                        </label>
                        <input
                          type="number"
                          min="0"
                          max="50"
                          value={pemahamanVal}
                          onChange={(e) => handleScoreChange(student.id, 'pemahaman', e.target.value)}
                          className="w-16 px-2 py-1 text-center rounded-lg border border-slate-300 text-xs font-bold focus:outline-none focus:ring-1 focus:ring-instiper-green"
                        />
                      </div>

                      <div className="text-center px-2 py-1 rounded-lg bg-emerald-50 border border-emerald-200">
                        <span className="text-[9px] font-bold text-slate-400 block uppercase">Total</span>
                        <span className="text-xs font-black text-emerald-800 font-mono">{totalScore}</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleSaveEvaluation(student)}
                      disabled={savingStudentId === student.id}
                      className="px-4 py-2 rounded-xl bg-instiper-green hover:bg-instiper-darkgreen text-white font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer shadow-xs"
                    >
                      {savingStudentId === student.id ? (
                        <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <Check className="w-3.5 h-3.5" />
                      )}
                      <span>Simpan</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

    </div>
  );
}
