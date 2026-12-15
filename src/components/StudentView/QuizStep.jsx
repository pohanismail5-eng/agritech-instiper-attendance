import React, { useState, useEffect, useRef } from 'react';
import { 
  HelpCircle, 
  CheckCircle2, 
  XCircle, 
  Award, 
  ArrowRight, 
  AlertCircle, 
  Sparkles, 
  Clock, 
  ShieldAlert, 
  Camera, 
  MapPin, 
  AlertTriangle,
  Lock,
  RefreshCw,
  Eye,
  Check
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { DEFAULT_QUIZ_QUESTIONS, playNotificationSound } from '../../config/constants';
import { 
  getWaveQuizSyncStatus, 
  recordQuizViolation 
} from '../../services/attendanceService';

export default function QuizStep({ 
  student, 
  onQuizCompleted, 
  quizQuestions = DEFAULT_QUIZ_QUESTIONS 
}) {
  // Status sinkronisasi gelombang (mulai serentak)
  const [isUnlocked, setIsUnlocked] = useState(
    getWaveQuizSyncStatus(student.gelombang)
  );

  // Verifikasi Perangkat (Kamera & GPS)
  const [deviceVerified, setDeviceVerified] = useState(false);
  const [verifyingDevice, setVerifyingDevice] = useState(false);
  const [gpsStatus, setGpsStatus] = useState('');
  const [cameraStream, setCameraStream] = useState(null);

  // Status Pengerjaan Soal (Satu per satu / Paginated)
  const [currentIndex, setCurrentIndex] = useState(0);
  const [questionSeconds, setQuestionSeconds] = useState(30);
  const [answers, setAnswers] = useState(
    student.quizAnswers && student.quizAnswers.length > 0 
      ? student.quizAnswers 
      : Array(quizQuestions.length).fill(null)
  );
  const [submitted, setSubmitted] = useState(student.quizScore !== null);
  const [score, setScore] = useState(student.quizScore || 0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Anti-Cheating (Tab switch / blur detector)
  const [violations, setViolations] = useState(student.quizViolations || 0);
  const [showWarningModal, setShowWarningModal] = useState(false);
  const [isDisqualified, setIsDisqualified] = useState(Boolean(student.quizDisqualified));

  const proctorVideoRef = useRef(null);

  // 1. Polling & Listen Sinkronisasi Quiz Serentak per Gelombang
  useEffect(() => {
    const checkSync = () => {
      const unlocked = getWaveQuizSyncStatus(student.gelombang);
      setIsUnlocked(unlocked);
    };

    checkSync();
    const interval = setInterval(checkSync, 2000);
    return () => clearInterval(interval);
  }, [student.gelombang]);

  // 2. Attach Camera Stream to Mini Proctoring Preview
  useEffect(() => {
    if (cameraStream && proctorVideoRef.current) {
      proctorVideoRef.current.srcObject = cameraStream;
      proctorVideoRef.current.play().catch(console.error);
    }
  }, [cameraStream, deviceVerified]);

  // 3. Cleanup Camera on Unmount
  useEffect(() => {
    return () => {
      if (cameraStream) {
        cameraStream.getTracks().forEach(t => t.stop());
      }
    };
  }, [cameraStream]);

  // 4. Timer 30 Detik per Soal (Auto-lock & Auto-advance)
  useEffect(() => {
    if (!isUnlocked || !deviceVerified || submitted || isDisqualified) return;

    const timer = setInterval(() => {
      setQuestionSeconds(prev => {
        if (prev <= 1) {
          // Waktu habis untuk soal ini -> otomatis pindah soal berikutnya
          handleAutoAdvance();
          return 30;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [currentIndex, isUnlocked, deviceVerified, submitted, isDisqualified, answers]);

  const handleAutoAdvance = () => {
    if (currentIndex < quizQuestions.length - 1) {
      setCurrentIndex(prev => prev + 1);
      setQuestionSeconds(30);
      playNotificationSound('tick');
    } else {
      // Soal terakhir habis waktu -> submit otomatis
      finishQuizSubmission(answers);
    }
  };

  // 5. Anti-Cheating Event Listeners (visibilitychange & blur)
  useEffect(() => {
    if (!deviceVerified || submitted || isDisqualified) return;

    const triggerCheatingAlert = () => {
      if (submitted || isDisqualified) return;

      playNotificationSound('alarm');
      setShowWarningModal(true);

      setViolations(prev => {
        const nextCount = prev + 1;
        const disqualifiedNow = nextCount >= 3;

        recordQuizViolation(student.id, nextCount, disqualifiedNow);

        if (disqualifiedNow) {
          setIsDisqualified(true);
          handleDisqualification();
        }
        return nextCount;
      });
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        triggerCheatingAlert();
      }
    };

    const handleWindowBlur = () => {
      triggerCheatingAlert();
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleWindowBlur);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
    };
  }, [deviceVerified, submitted, isDisqualified, student.id]);

  // Handle Diskualifikasi
  const handleDisqualification = async () => {
    setScore(0);
    setSubmitted(true);
    try {
      await onQuizCompleted(0, answers, quizQuestions.length, true);
    } catch (e) {
      console.error(e);
    }
  };

  // Verifikasi Perangkat (Kamera & GPS)
  const handleVerifyDevice = async () => {
    setVerifyingDevice(true);
    setError('');
    try {
      // 1. Minta Izin Kamera
      let stream = null;
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user', width: 320, height: 240 },
          audio: false
        });
        setCameraStream(stream);
      }

      // 2. Minta Izin GPS Lokasi
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            setGpsStatus(`Lat: ${pos.coords.latitude.toFixed(4)}, Lon: ${pos.coords.longitude.toFixed(4)}`);
          },
          (err) => {
            console.warn("GPS error:", err);
            setGpsStatus('GPS Aktif (Akurasi Standar)');
          },
          { timeout: 8000 }
        );
      } else {
        setGpsStatus('GPS Browser Aktif');
      }

      setDeviceVerified(true);
      setQuestionSeconds(30);
      playNotificationSound('chime');
    } catch (err) {
      console.error('Device verification error:', err);
      setError('Wajib mengizinkan akses kamera pengawas sebelum dapat memulai pengerjaan quiz.');
    } finally {
      setVerifyingDevice(false);
    }
  };

  // Pilih Jawaban
  const handleSelectOption = (optionIndex) => {
    if (submitted || isDisqualified) return;
    const updated = [...answers];
    updated[currentIndex] = optionIndex;
    setAnswers(updated);
    setError('');
    playNotificationSound('tick');
  };

  // Tombol Manual Lanjut Soal Berikutnya
  const handleNextQuestion = () => {
    if (answers[currentIndex] === null) {
      setError('Harap pilih salah satu jawaban terlebih dahulu.');
      return;
    }
    setError('');
    if (currentIndex < quizQuestions.length - 1) {
      setCurrentIndex(prev => prev + 1);
      setQuestionSeconds(30);
      playNotificationSound('tick');
    } else {
      finishQuizSubmission(answers);
    }
  };

  // Hitung Skor & Submit
  const finishQuizSubmission = async (finalAnswers) => {
    setSubmitting(true);
    let correct = 0;
    quizQuestions.forEach((q, idx) => {
      if (finalAnswers[idx] === q.correctAnswer) {
        correct++;
      }
    });
    const finalScore = Math.round((correct / quizQuestions.length) * 100);
    setScore(finalScore);
    setSubmitted(true);

    try {
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 }
      });
    } catch (e) {}

    try {
      await onQuizCompleted(finalScore, finalAnswers, quizQuestions.length, true);
    } catch (err) {
      console.error("Gagal submit quiz:", err);
      setError("Terjadi kendala saat menyimpan skor ke server.");
    } finally {
      setSubmitting(false);
    }
  };

  // Current Question Data
  const currentQ = quizQuestions[currentIndex];

  return (
    <div className="max-w-3xl mx-auto space-y-6 relative">
      
      {/* Mini Live Camera Proctoring Preview (Floating Top Right / Corner) */}
      {deviceVerified && !submitted && !isDisqualified && (
        <div className="fixed bottom-4 right-4 z-40 bg-slate-900 border-2 border-emerald-500 rounded-2xl p-2 shadow-elevated w-36 sm:w-44 text-white">
          <div className="relative aspect-video rounded-lg overflow-hidden bg-black mb-1.5">
            <video 
              ref={proctorVideoRef} 
              autoPlay 
              playsInline 
              muted 
              className="w-full h-full object-cover transform -scale-x-100" 
            />
            <div className="absolute top-1 left-1 flex items-center gap-1 bg-red-600/90 text-[9px] font-bold px-1.5 py-0.5 rounded-full text-white animate-pulse">
              <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
              <span>LIVE</span>
            </div>
          </div>
          <div className="text-[10px] font-bold text-center text-emerald-400 flex items-center justify-center gap-1">
            <Camera className="w-3 h-3" />
            <span>Kamera Pengawas</span>
          </div>
          {violations > 0 && (
            <div className="text-[10px] text-red-400 text-center font-bold mt-0.5">
              ⚠️ Peringatan: {violations}/3
            </div>
          )}
        </div>
      )}

      {/* Modal Peringatan Pelanggaran Pindah Tab */}
      {showWarningModal && !isDisqualified && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-7 max-w-md w-full text-center border-4 border-red-500 shadow-elevated animate-bounce">
            <div className="w-16 h-16 rounded-full bg-red-100 text-red-600 mx-auto flex items-center justify-center mb-4">
              <AlertTriangle className="w-9 h-9" />
            </div>
            <h3 className="text-xl font-black text-red-600 mb-2">
              PERINGATAN INTEGRITAS!
            </h3>
            <p className="text-sm font-bold text-slate-800 mb-2">
              Dilarang berpindah tab browser, membuka aplikasi lain, atau minimize layar selama evaluasi berlangsung!
            </p>
            <div className="bg-red-50 border border-red-200 rounded-xl p-3 mb-4 text-xs font-bold text-red-700">
              Pelanggaran Terdeteksi: <span className="text-base text-red-900">{violations}</span> dari 3 Toleransi Maksimal.
              <br />
              <span className="text-[11px] font-normal text-slate-600 mt-1 block">
                Jika mencapai 3 kali pelanggaran, Anda akan didiskualifikasi secara otomatis dengan nilai 0.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowWarningModal(false)}
              className="w-full py-3 rounded-xl bg-red-600 hover:bg-red-700 text-white font-black text-sm cursor-pointer shadow-md"
            >
              Saya Mengerti & Kembali ke Soal
            </button>
          </div>
        </div>
      )}

      {/* Kondisi 1: Ujian Terkunci oleh Admin (Menunggu Mulai Serentak) */}
      {!isUnlocked && (
        <div className="bg-white rounded-3xl p-8 sm:p-12 border border-slate-200 shadow-card text-center space-y-5">
          <div className="w-20 h-20 rounded-3xl bg-amber-100 text-amber-700 mx-auto flex items-center justify-center">
            <Lock className="w-10 h-10 text-amber-600 animate-pulse" />
          </div>
          <div>
            <span className="bg-amber-100 text-amber-800 text-xs font-bold px-3 py-1 rounded-full border border-amber-300">
              Menunggu Mulai Serentak
            </span>
            <h3 className="text-2xl font-black text-slate-800 mt-3">
              Quiz {student.gelombang || 'Gelombang 1'} Belum Dibuka
            </h3>
            <p className="text-sm text-slate-500 max-w-lg mx-auto mt-2 leading-relaxed">
              Ujian evaluasi dilaksanakan serentak untuk seluruh peserta di gelombang Anda. Halaman ini akan terbuka secara otomatis begitu Admin / Koordinator Praktikum mengaktifkan tombol mulai.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 max-w-md mx-auto text-xs text-slate-600 flex items-center justify-center gap-2">
            <RefreshCw className="w-4 h-4 text-emerald-600 animate-spin" />
            <span>Menghubungkan ke sinkronisasi cloud realtime...</span>
          </div>
        </div>
      )}

      {/* Kondisi 2: Terbuka Tapi Belum Verifikasi Kamera & GPS */}
      {isUnlocked && !deviceVerified && !submitted && (
        <div className="bg-white rounded-3xl p-8 sm:p-10 border border-slate-200 shadow-card text-center space-y-6">
          <div className="w-20 h-20 rounded-3xl bg-emerald-100 text-emerald-800 mx-auto flex items-center justify-center">
            <ShieldAlert className="w-10 h-10 text-emerald-700" />
          </div>
          <div>
            <span className="bg-emerald-100 text-emerald-800 text-xs font-bold px-3 py-1 rounded-full border border-emerald-300">
              Protokol Integritas Ujian
            </span>
            <h3 className="text-2xl font-black text-slate-800 mt-3">
              Verifikasi Perangkat & Pengawasan
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 max-w-lg mx-auto mt-2 leading-relaxed">
              Sebelum soal pertama dibuka, sistem mewajibkan izin akses kamera depan untuk pengawasan live dan GPS lokasi praktikum.
            </p>
          </div>

          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-xs text-amber-800 text-left max-w-md mx-auto space-y-2">
            <div className="font-bold text-amber-900 flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              <span>Ketentuan Ujian Ketat:</span>
            </div>
            <ul className="list-disc list-inside space-y-1 text-slate-700">
              <li>Pengerjaan 1 soal per layar dengan batas waktu <strong>30 detik per soal</strong>.</li>
              <li>Jawaban terkunci otomatis jika waktu 30 detik habis.</li>
              <li>Dilarang berpindah tab / keluar layar (sanksi diskualifikasi).</li>
            </ul>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
              {error}
            </div>
          )}

          <button
            type="button"
            onClick={handleVerifyDevice}
            disabled={verifyingDevice}
            className="px-8 py-4 rounded-2xl bg-gradient-to-r from-instiper-green to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white font-extrabold text-sm shadow-green-glow transition-all flex items-center justify-center gap-2 mx-auto cursor-pointer"
          >
            {verifyingDevice ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Meminta Izin Kamera & GPS...</span>
              </>
            ) : (
              <>
                <Camera className="w-5 h-5 text-instiper-gold" />
                <span>Aktifkan Pengawas & Mulai Soal 1</span>
                <ArrowRight className="w-5 h-5" />
              </>
            )}
          </button>
        </div>
      )}

      {/* Kondisi 3: Peserta Didiskualifikasi */}
      {isDisqualified && (
        <div className="bg-red-50 rounded-3xl p-8 border-2 border-red-500 shadow-elevated text-center space-y-4 animate-fade-in">
          <div className="w-16 h-16 rounded-full bg-red-600 text-white mx-auto flex items-center justify-center">
            <XCircle className="w-10 h-10" />
          </div>
          <h3 className="text-2xl font-black text-red-700">
            ANDA TELAH DIDISKUALIFIKASI
          </h3>
          <p className="text-xs sm:text-sm text-red-900 max-w-lg mx-auto">
            Sistem mendeteksi perpindahan tab atau aplikasi melebihi batas toleransi pengawasan (3 kali). Nilai evaluasi Anda ditetapkan <strong>0</strong> secara permanen.
          </p>
          <div className="inline-block px-5 py-2 rounded-xl bg-red-200 text-red-950 font-mono font-bold text-lg">
            Skor: 0 / 100 (Diskualifikasi)
          </div>
        </div>
      )}

      {/* Kondisi 4: Hasil Evaluasi jika Selesai Normal */}
      {submitted && !isDisqualified && (
        <div className="bg-white rounded-3xl p-8 border border-emerald-300 shadow-elevated text-center relative overflow-hidden animate-fade-in">
          <div className="w-16 h-16 rounded-3xl bg-emerald-100 text-emerald-700 mx-auto flex items-center justify-center mb-3">
            <Award className="w-8 h-8 text-instiper-gold" />
          </div>
          <h3 className="text-2xl font-extrabold text-slate-800">
            Hasil Evaluasi Praktikum Anda
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Skor Anda telah otomatis direkam ke sistem database praktikum INSTIPER.
          </p>

          <div className="my-4 inline-block px-6 py-3 rounded-2xl bg-gradient-to-r from-emerald-50 to-green-50 border border-emerald-200">
            <span className="text-4xl font-black text-instiper-darkgreen tracking-tight font-mono">
              {score}
            </span>
            <span className="text-sm font-bold text-slate-500 ml-1">/ 100</span>
          </div>

          <div className="text-xs font-semibold text-emerald-800">
            {score >= 80 
              ? '🌟 Luar Biasa! Pemahaman materi smart agritech Anda sangat komprehensif.' 
              : score >= 60 
              ? '👍 Bagus! Anda telah memahami konsep dasar alat praktikum dengan baik.' 
              : '📖 Tetap semangat! Terus perdalam eksplorasi inovasi alat teknologi pertanian.'}
          </div>

          <p className="text-xs text-slate-400 mt-4">
            Tahap 4 (Check-Out) kini telah <strong>terbuka</strong>. Silakan lanjut ke tahap akhir untuk mengunduh Kartu Bukti Kehadiran.
          </p>
        </div>
      )}

      {/* Kondisi 5: Sedang Mengerjakan Soal Satu per Satu (Paginated + 30 Detik) */}
      {isUnlocked && deviceVerified && !submitted && !isDisqualified && currentQ && (
        <div className="space-y-6">
          
          {/* Header Card: Soal X of N & 30s Countdown */}
          <div className="bg-gradient-to-r from-slate-900 to-emerald-950 text-white rounded-3xl p-6 shadow-elevated border border-emerald-800/40 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold mb-2">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Soal {currentIndex + 1} dari {quizQuestions.length}</span>
              </div>
              <h3 className="text-base sm:text-lg font-bold text-slate-200">
                Pengerjaan Terjadwal (1 Soal per Layar)
              </h3>
            </div>

            {/* 30-Second Countdown Timer */}
            <div className={`px-4 py-2.5 rounded-2xl flex items-center gap-2.5 transition-all ${
              questionSeconds <= 5 
                ? 'bg-red-600 text-white animate-pulse' 
                : 'bg-white/10 border border-white/20 text-emerald-300'
            }`}>
              <Clock className="w-5 h-5 shrink-0" />
              <div>
                <div className="text-[9px] uppercase font-bold tracking-wider">
                  Sisa Waktu Soal
                </div>
                <div className="text-xl font-black font-mono tracking-wider">
                  {questionSeconds} Detik
                </div>
              </div>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="w-full bg-slate-200 h-2.5 rounded-full overflow-hidden">
            <div 
              className="bg-instiper-green h-full transition-all duration-300"
              style={{ width: `${((currentIndex + 1) / quizQuestions.length) * 100}%` }}
            />
          </div>

          {/* Single Question Box */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-card">
            {error && (
              <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2 font-medium">
                <AlertCircle className="w-4 h-4 shrink-0 text-red-500" />
                <span>{error}</span>
              </div>
            )}

            <div className="mb-6">
              <span className="text-xs font-bold text-emerald-700 uppercase tracking-wider block mb-2">
                Pertanyaan #{currentIndex + 1}
              </span>
              <h4 className="text-base sm:text-lg font-black text-slate-800 leading-snug">
                {currentQ.question}
              </h4>
            </div>

            {/* Options */}
            <div className="space-y-3">
              {currentQ.options.map((option, optIdx) => {
                const isSelected = answers[currentIndex] === optIdx;
                return (
                  <button
                    key={optIdx}
                    type="button"
                    onClick={() => handleSelectOption(optIdx)}
                    className={`w-full p-4 rounded-2xl border text-left text-xs sm:text-sm font-semibold transition-all flex items-center gap-3.5 cursor-pointer ${
                      isSelected
                        ? 'border-instiper-green bg-emerald-50 text-emerald-950 ring-2 ring-emerald-500 shadow-sm'
                        : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <span className={`w-7 h-7 rounded-xl text-xs font-bold flex items-center justify-center shrink-0 transition-colors ${
                      isSelected 
                        ? 'bg-instiper-green text-white' 
                        : 'bg-slate-100 text-slate-600'
                    }`}>
                      {String.fromCharCode(65 + optIdx)}
                    </span>
                    <span className="flex-1">{option}</span>
                    {isSelected && (
                      <Check className="w-5 h-5 text-instiper-green shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Next / Submit Button */}
            <div className="pt-6 mt-6 border-t border-slate-100 flex items-center justify-between">
              <div className="text-xs text-slate-400">
                Waktu 30 detik akan otomatis memindahkan ke soal berikutnya.
              </div>

              <button
                type="button"
                onClick={handleNextQuestion}
                disabled={submitting}
                className="px-6 py-3 rounded-xl bg-instiper-green hover:bg-instiper-darkgreen text-white font-bold text-xs sm:text-sm flex items-center gap-2 shadow-sm transition-all cursor-pointer"
              >
                <span>{currentIndex < quizQuestions.length - 1 ? 'Soal Berikutnya' : 'Selesai & Kumpulkan'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

        </div>
      )}

    </div>
  );
}
