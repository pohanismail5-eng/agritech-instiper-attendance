import React from 'react';
import { 
  X, 
  Wrench, 
  CheckCircle2, 
  UserCheck,
  AlertTriangle,
  Award,
  Layers,
  Calendar,
  Clock,
  Camera
} from 'lucide-react';

export default function StudentDetailModal({ student, isOpen, onClose }) {
  if (!isOpen || !student) return null;

  const violationCount = student.violations?.length || student.tabSwitchCount || 0;
  const objectiveScores = student.objectiveScores ? Object.entries(student.objectiveScores) : [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-7 border border-slate-200 shadow-2xl relative max-h-[90vh] overflow-y-auto">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header with Student Photo & Biodata */}
        <div className="flex items-start sm:items-center gap-4 mb-5 pb-5 border-b border-slate-100">
          {student.foto ? (
            <div className="relative shrink-0">
              <img 
                src={student.foto} 
                alt={student.nama} 
                className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border-2 border-emerald-500 shadow-md"
              />
              <div className="absolute -bottom-1.5 -right-1.5 p-1 bg-emerald-600 rounded-full text-white shadow-xs">
                <Camera className="w-3 h-3" />
              </div>
            </div>
          ) : (
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-emerald-100 text-emerald-800 font-black text-2xl flex items-center justify-center shrink-0 border border-emerald-200">
              {student.nama.charAt(0)}
            </div>
          )}

          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-extrabold text-slate-900 text-lg sm:text-xl truncate">
                {student.nama}
              </h3>
              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                student.status === 'checked_out' 
                  ? 'bg-emerald-100 text-emerald-800' 
                  : student.status === 'quiz_done'
                  ? 'bg-blue-100 text-blue-800'
                  : student.status === 'logbook_done'
                  ? 'bg-amber-100 text-amber-800'
                  : 'bg-slate-100 text-slate-700'
              }`}>
                {student.status.replace('_', ' ')}
              </span>
            </div>

            <p className="text-xs text-slate-500 font-mono mt-1">
              NIM: <strong className="text-slate-800">{student.nim}</strong>
            </p>
            <p className="text-xs text-slate-700 font-semibold mt-0.5">
              {student.prodi}
            </p>

            <div className="flex flex-wrap items-center gap-2 mt-2">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-600 text-white shadow-xs">
                {student.kelompok || 'Kelompok 1'}
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
                {student.gelombang || 'Gelombang 1'}
              </span>
            </div>
          </div>
        </div>

        {/* Timestamps & Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 text-center">
            <span className="text-[10px] font-bold text-slate-400 uppercase block">Check-In</span>
            <span className="text-xs font-bold text-slate-800 font-mono mt-0.5 block">
              {student.checkInTime || '-'}
            </span>
          </div>

          <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 text-center">
            <span className="text-[10px] font-bold text-slate-400 uppercase block">Check-Out</span>
            <span className="text-xs font-bold text-slate-800 font-mono mt-0.5 block">
              {student.checkOutTime || 'Belum Pulang'}
            </span>
          </div>

          <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 text-center">
            <span className="text-[10px] font-bold text-slate-400 uppercase block">Durasi</span>
            <span className="text-xs font-bold text-instiper-darkgreen font-mono mt-0.5 block">
              {student.durationMinutes ? `${student.durationMinutes} mnt` : '-'}
            </span>
          </div>

          <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 text-center">
            <span className="text-[10px] font-bold text-slate-400 uppercase block">Skor Quiz</span>
            <span className="text-xs font-black text-amber-700 font-mono mt-0.5 block">
              {student.quizScore !== null ? `${student.quizScore}/100` : '-'}
            </span>
          </div>
        </div>

        {/* Anti-Cheating & Integrity Status */}
        {violationCount > 0 && (
          <div className="mb-6 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-xs">
            <div className="flex items-center gap-2 font-bold text-rose-800 mb-1">
              <AlertTriangle className="w-4 h-4 text-rose-600" />
              <span>Status Integritas Quiz ({violationCount} Indikasi Pelanggaran Pindah Tab/Layar)</span>
            </div>
            <p className="text-rose-700 leading-relaxed text-[11px]">
              Peserta terdeteksi berpindah jendela aplikasi atau meminimalkan browser sebanyak <strong>{violationCount} kali</strong> saat pengerjaan quiz.
            </p>
          </div>
        )}

        {/* Penilaian Objektif dari Coass */}
        {objectiveScores.length > 0 && (
          <div className="mb-6">
            <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5 mb-3">
              <Award className="w-4 h-4 text-instiper-green" />
              <span>Evaluasi Nilai Coass Stasiun ({objectiveScores.length} Stasiun Dinilai)</span>
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {objectiveScores.map(([code, evalData]) => (
                <div key={code} className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs flex items-center justify-between">
                  <div>
                    <span className="font-bold text-slate-800">Stasiun {code}: {evalData.stationName}</span>
                    <p className="text-[10px] text-slate-500">Coass: {evalData.coassName || '-'}</p>
                  </div>
                  <div className="text-right">
                    <span className="font-mono font-black text-emerald-800 text-sm">{evalData.total}/100</span>
                    <p className="text-[9px] text-slate-400">Keaktifan: {evalData.keaktifan} | Paham: {evalData.pemahaman}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Recorded Tools Detail */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
              <Wrench className="w-4 h-4 text-instiper-green" />
              <span>Logbook Stasiun Alat ({student.logbook ? student.logbook.length : 0} Stasiun)</span>
            </h4>
          </div>

          {student.logbook && student.logbook.length > 0 ? (
            <div className="space-y-3">
              {student.logbook.map((tool, idx) => (
                <div key={idx} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-slate-800">
                      {idx + 1}. {tool.namaAlat}
                    </span>
                    <span className="text-[11px] font-semibold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-md border border-emerald-200 flex items-center gap-1">
                      <UserCheck className="w-3 h-3 text-emerald-600" />
                      <span>Fasilitator: {tool.fasilitator || tool.coass || '-'}</span>
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-400 mt-2 font-mono text-right">
                    Waktu input: {tool.waktuInput}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-400 italic p-4 text-center bg-slate-50 rounded-2xl border border-slate-200">
              Mahasiswa belum menginput alat pada tahap logbook.
            </p>
          )}
        </div>

        {/* Footer */}
        <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
          <span className="text-[11px] text-slate-400 font-mono">
            ID: {student.id}
          </span>
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
          >
            Tutup
          </button>
        </div>

      </div>
    </div>
  );
}
