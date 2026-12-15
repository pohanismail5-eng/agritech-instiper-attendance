import React, { useState, useEffect, useRef } from 'react';
import { 
  User, 
  IdCard, 
  GraduationCap, 
  Clock, 
  ArrowRight, 
  CheckCircle, 
  AlertCircle,
  Sparkles,
  Layers,
  Users,
  Camera,
  RefreshCw,
  X,
  Check,
  ShieldCheck
} from 'lucide-react';
import { 
  STUDY_PROGRAMS, 
  EVENT_DETAILS, 
  DEFAULT_WAVES, 
  PRACTICUM_GROUPS, 
  GROUP_MAX_CAPACITY 
} from '../../config/constants';
import { 
  formatTimeIndo, 
  isStudentNameDuplicate, 
  isStudentNimDuplicate,
  getActiveWave,
  getAvailableWaves,
  getGroupRemainingSeats,
  getLocalAttendances
} from '../../services/attendanceService';

export default function CheckInStep({ 
  onCheckInSuccess, 
  initialData, 
  waves = getAvailableWaves(), 
  activeWave = getActiveWave() 
}) {
  const [nama, setNama] = useState('');
  const [nim, setNim] = useState('');
  const [prodi, setProdi] = useState(STUDY_PROGRAMS[0]);
  const [gelombang, setGelombang] = useState(activeWave || waves[0] || 'Gelombang 1 (07.30 – 09.30 WIB)');
  const [kelompok, setKelompok] = useState(PRACTICUM_GROUPS[0]);
  const [photoData, setPhotoData] = useState(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraLoading, setCameraLoading] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [currentTime, setCurrentTime] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const fileInputRef = useRef(null);

  // Update default gelombang jika activeWave berubah dari admin
  useEffect(() => {
    if (activeWave) {
      setGelombang(activeWave);
    }
  }, [activeWave]);

  // Jam Realtime
  useEffect(() => {
    const updateClock = () => {
      setCurrentTime(formatTimeIndo(new Date()));
    };
    updateClock();
    const interval = setInterval(updateClock, 1000);
    return () => clearInterval(interval);
  }, []);

  // Update kelompok otomatis jika kelompok saat ini sudah penuh
  useEffect(() => {
    const quota = getGroupRemainingSeats(gelombang, kelompok);
    if (quota.isFull) {
      const available = PRACTICUM_GROUPS.find(k => getGroupRemainingSeats(gelombang, k).remaining > 0);
      if (available) {
        setKelompok(available);
      }
    }
  }, [gelombang]);

  // Cleanup camera stream on unmount
  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const startCamera = async () => {
    setCameraError('');
    setCameraLoading(true);
    setCameraActive(true);
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Browser tidak mendukung akses kamera langsung. Silakan gunakan tombol upload foto selfie.');
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 640 },
          height: { ideal: 480 }
        },
        audio: false
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraLoading(false);
    } catch (err) {
      console.error('Camera access error:', err);
      setCameraLoading(false);
      setCameraActive(false);
      setCameraError(err.message || 'Izin akses kamera ditolak. Silakan izinkan akses kamera atau gunakan tombol ambil dari kamera bawaan HP.');
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
    setCameraLoading(false);
  };

  const capturePhoto = () => {
    if (!videoRef.current || !canvasRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    
    // Crop center square
    const minDim = Math.min(video.videoWidth, video.videoHeight);
    const startX = (video.videoWidth - minDim) / 2;
    const startY = (video.videoHeight - minDim) / 2;

    ctx.drawImage(video, startX, startY, minDim, minDim, 0, 0, 64, 64);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.35);
    setPhotoData(dataUrl);
    stopCamera();
  };

  // Fallback upload file / capture via mobile camera
  const handleFileChange = (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = 64;
        canvas.height = 64;
        const ctx = canvas.getContext('2d');
        const minDim = Math.min(img.width, img.height);
        const startX = (img.width - minDim) / 2;
        const startY = (img.height - minDim) / 2;
        ctx.drawImage(img, startX, startY, minDim, minDim, 0, 0, 64, 64);
        setPhotoData(canvas.toDataURL('image/jpeg', 0.35));
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanNama = nama.trim();
    const cleanNim = nim.trim();

    if (!cleanNama) {
      setError('Mohon masukkan Nama Lengkap Anda.');
      return;
    }
    if (!cleanNim) {
      setError('Mohon masukkan Nomor Induk Mahasiswa (NIM).');
      return;
    }

    // Wajib Foto Selfie Langsung
    if (!photoData) {
      setError('Wajib mengambil foto selfie wajah langsung melalui kamera sebelum melakukan Check-In.');
      return;
    }

    // Cek Kuota Kelompok
    const quota = getGroupRemainingSeats(gelombang, kelompok);
    if (quota.isFull) {
      setError(`Kuota ${kelompok} untuk ${gelombang} sudah penuh (Maksimal 11 peserta). Silakan pilih kelompok lain.`);
      return;
    }

    // Validasi Anti-Duplikasi Nama & NIM (Case-insensitive & Trim spasi)
    if (isStudentNameDuplicate(cleanNama)) {
      setError('Nama peserta sudah terdaftar dan tidak dapat digunakan untuk masuk kembali.');
      return;
    }
    if (isStudentNimDuplicate(cleanNim)) {
      setError('Nomor Induk Mahasiswa (NIM) sudah terdaftar dalam sistem.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      await onCheckInSuccess({
        nama: cleanNama,
        nim: cleanNim,
        prodi: prodi,
        gelombang: gelombang,
        kelompok: kelompok,
        foto: photoData
      });
    } catch (err) {
      setError(err.message || 'Terjadi kendala saat mencatat absensi. Silakan coba lagi.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      
      {/* Hidden Canvas for capture */}
      <canvas ref={canvasRef} style={{ display: 'none' }} />

      {/* Welcome Banner */}
      <div className="bg-gradient-to-br from-instiper-darkgreen via-instiper-green to-emerald-800 rounded-3xl p-6 sm:p-8 text-white shadow-elevated mb-6 relative overflow-hidden">
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 bg-white/10 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-instiper-gold/20 border border-instiper-gold/40 text-instiper-gold text-xs font-bold mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Tahap 1: Absensi Kehadiran & Foto Wajah</span>
          </div>
          
          <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
            Selamat Datang di Praktikum Mandiri
          </h2>
          <p className="text-emerald-100/90 text-xs sm:text-sm mt-1 leading-relaxed">
            {EVENT_DETAILS.name} — Silakan isi biodata, pilih kelompok praktikum, dan ambil foto wajah langsung untuk tiket kehadiran.
          </p>

          <div className="mt-4 pt-4 border-t border-white/15 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2 text-emerald-200">
              <Clock className="w-4 h-4 text-instiper-gold" />
              <span>Waktu Saat Ini: <strong className="text-white font-mono">{currentTime || '...'}</strong></span>
            </div>
            <div className="text-instiper-gold font-bold">
              Kapasitas: 11 Orang/Kelompok
            </div>
          </div>
        </div>
      </div>

      {/* Form Card */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/90 shadow-card">
        {error && (
          <div className="mb-6 p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 flex items-start gap-3 text-sm">
            <AlertCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          
          {/* Nama Lengkap */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              Nama Lengkap Mahasiswa <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <User className="w-5 h-5" />
              </div>
              <input
                type="text"
                required
                value={nama}
                onChange={(e) => setNama(e.target.value)}
                placeholder="Masukkan nama lengkap Anda..."
                className="w-full pl-11 pr-4 py-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-instiper-green focus:border-instiper-green text-sm text-slate-800 placeholder-slate-400 font-medium transition-all"
              />
            </div>
          </div>

          {/* NIM */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              Nomor Induk Mahasiswa (NIM) <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <IdCard className="w-5 h-5" />
              </div>
              <input
                type="text"
                required
                value={nim}
                onChange={(e) => setNim(e.target.value)}
                placeholder="Contoh: 23/04882/AKPY..."
                className="w-full pl-11 pr-4 py-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-instiper-green focus:border-instiper-green text-sm text-slate-800 placeholder-slate-400 font-medium transition-all"
              />
            </div>
          </div>

          {/* Program Studi (5 Pilihan Resmi D1 & D2 AKPY STIPER) */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              Program Studi <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <GraduationCap className="w-5 h-5 text-emerald-600" />
              </div>
              <select
                value={prodi}
                onChange={(e) => setProdi(e.target.value)}
                className="w-full pl-11 pr-4 py-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-instiper-green focus:border-instiper-green text-sm text-slate-800 font-bold bg-white transition-all cursor-pointer"
              >
                {STUDY_PROGRAMS.map((p, idx) => (
                  <option key={idx} value={p}>{p}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Gelombang / Sesi Praktikum (2 Gelombang Tetap) */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              Gelombang / Sesi Praktikum <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <Layers className="w-5 h-5 text-emerald-600" />
              </div>
              <select
                value={gelombang}
                onChange={(e) => setGelombang(e.target.value)}
                className="w-full pl-11 pr-4 py-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-instiper-green focus:border-instiper-green text-sm text-slate-800 font-bold bg-white transition-all cursor-pointer"
              >
                {DEFAULT_WAVES.map((w, idx) => (
                  <option key={idx} value={w}>
                    {w} {w.includes(activeWave) ? '(Sesi Aktif)' : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Pemilihan Kelompok (Siapa Cepat Dia Dapat - Maks 11 per kelompok) */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                Kelompok Praktikum (Maks 11 Orang) <span className="text-red-500">*</span>
              </label>
              <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                Siapa Cepat Dia Dapat
              </span>
            </div>
            
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <Users className="w-5 h-5 text-emerald-600" />
              </div>
              <select
                value={kelompok}
                onChange={(e) => setKelompok(e.target.value)}
                className="w-full pl-11 pr-4 py-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-instiper-green focus:border-instiper-green text-sm text-slate-800 font-bold bg-white transition-all cursor-pointer"
              >
                {PRACTICUM_GROUPS.map((k) => {
                  const quota = getGroupRemainingSeats(gelombang, k);
                  const remainingSeats = (typeof quota === 'object' && quota.remaining !== undefined) ? quota.remaining : Number(quota);
                  const isFull = remainingSeats <= 0;
                  return (
                    <option key={k} value={k} disabled={isFull}>
                      {k} — {isFull ? '🔴 PENUH (0/11)' : `🟢 Tersisa ${remainingSeats}/${GROUP_MAX_CAPACITY} kursi`}
                    </option>
                  );
                })}
              </select>
            </div>
            <p className="text-[11px] text-slate-500 mt-1.5 flex items-center gap-1.5">
              <span>Sisa kuota diperbarui otomatis secara realtime saat peserta mendaftar.</span>
            </p>
          </div>

          {/* Pengambilan Foto Selfie Wajah (Live Camera) */}
          <div className="pt-2">
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              Foto Wajah Peserta (Live Selfie) <span className="text-red-500">*</span>
            </label>

            {/* Hidden fallback file input */}
            <input 
              type="file" 
              ref={fileInputRef} 
              accept="image/*" 
              capture="user" 
              onChange={handleFileChange} 
              className="hidden" 
            />

            {/* State 1: Belum ada foto & kamera belum aktif */}
            {!photoData && !cameraActive && (
              <div className="border-2 border-dashed border-slate-300 rounded-2xl p-6 text-center hover:border-instiper-green transition-all bg-slate-50/50">
                <div className="w-14 h-14 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center mx-auto mb-3 shadow-sm">
                  <Camera className="w-7 h-7" />
                </div>
                <h4 className="text-sm font-bold text-slate-800 mb-1">Ambil Foto Wajah Anda</h4>
                <p className="text-xs text-slate-500 mb-4 max-w-sm mx-auto">
                  Wajib mengambil foto selfie wajah langsung melalui kamera perangkat untuk verifikasi kartu kehadiran dan Coass stasiun.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={startCamera}
                    className="px-5 py-2.5 rounded-xl bg-instiper-green hover:bg-emerald-800 text-white font-bold text-xs flex items-center gap-2 shadow-sm transition-all cursor-pointer"
                  >
                    <Camera className="w-4 h-4" />
                    <span>Buka Kamera Langsung</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current && fileInputRef.current.click()}
                    className="px-4 py-2.5 rounded-xl bg-white border border-slate-300 hover:border-slate-400 text-slate-700 font-semibold text-xs flex items-center gap-1.5 transition-all cursor-pointer"
                  >
                    <span>Kamera HP / Upload</span>
                  </button>
                </div>
                {cameraError && (
                  <p className="text-xs text-red-600 mt-3 font-medium">{cameraError}</p>
                )}
              </div>
            )}

            {/* State 2: Kamera Aktif (Streaming) */}
            {cameraActive && (
              <div className="border border-slate-300 rounded-2xl p-4 bg-slate-900 text-white">
                <div className="relative aspect-square max-w-[320px] mx-auto rounded-xl overflow-hidden bg-black shadow-inner">
                  <video 
                    ref={videoRef} 
                    autoPlay 
                    playsInline 
                    muted 
                    className="w-full h-full object-cover transform -scale-x-100" 
                  />
                  {/* Face Guide Overlay */}
                  <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                    <div className="w-48 h-56 border-2 border-dashed border-emerald-400/80 rounded-full" />
                  </div>
                  {cameraLoading && (
                    <div className="absolute inset-0 bg-black/60 flex items-center justify-center text-xs">
                      <span>Memuat kamera...</span>
                    </div>
                  )}
                </div>
                <div className="flex items-center justify-center gap-3 mt-4">
                  <button
                    type="button"
                    onClick={capturePhoto}
                    className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-instiper-green to-emerald-600 hover:from-emerald-700 hover:to-emerald-800 text-white font-bold text-xs flex items-center gap-2 shadow-md cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    <span>Jepret Foto Sekarang</span>
                  </button>
                  <button
                    type="button"
                    onClick={stopCamera}
                    className="px-4 py-2.5 rounded-xl bg-white/20 hover:bg-white/30 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                    <span>Batal</span>
                  </button>
                </div>
              </div>
            )}

            {/* State 3: Foto Sudah Diambil */}
            {photoData && !cameraActive && (
              <div className="flex items-center gap-4 p-4 rounded-2xl bg-emerald-50 border border-emerald-200">
                <img 
                  src={photoData} 
                  alt="Foto Mahasiswa" 
                  className="w-20 h-20 rounded-xl object-cover border-2 border-emerald-500 shadow-sm"
                />
                <div className="flex-1">
                  <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-bold mb-1">
                    <ShieldCheck className="w-3 h-3" />
                    <span>Foto Wajah Terverifikasi</span>
                  </div>
                  <p className="text-xs text-slate-600 font-medium">
                    Foto live siap disematkan pada Kartu Bukti Kehadiran & Verifikasi Coass.
                  </p>
                  <div className="flex items-center gap-2 mt-2">
                    <button
                      type="button"
                      onClick={startCamera}
                      className="text-xs font-bold text-emerald-800 hover:text-emerald-950 flex items-center gap-1 cursor-pointer underline"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Ambil Ulang Foto</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Submit Button */}
          <div className="pt-4">
            <button
              type="submit"
              disabled={loading || !photoData}
              className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-instiper-green to-instiper-darkgreen hover:from-emerald-700 hover:to-emerald-900 text-white font-bold text-base shadow-green-glow hover:shadow-elevated transition-all duration-200 flex items-center justify-center gap-3 disabled:opacity-50 cursor-pointer active:scale-[0.99]"
            >
              {loading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Merekam Kehadiran ke Cloud...</span>
                </>
              ) : (
                <>
                  <CheckCircle className="w-5 h-5 text-instiper-gold" />
                  <span>Absen Datang (Check-In)</span>
                  <ArrowRight className="w-5 h-5" />
                </>
              )}
            </button>
            <p className="text-center text-xs text-slate-500 mt-3">
              Setelah Absen Datang, sistem akan secara otomatis membuka <strong>Tahap 2: Logbook & Rotasi Stasiun</strong>.
            </p>
          </div>

        </form>
      </div>

    </div>
  );
}
