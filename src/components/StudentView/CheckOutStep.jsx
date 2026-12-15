import React, { useState, useRef, useEffect } from 'react';
import { 
  Award, 
  CheckCircle, 
  Clock, 
  Download, 
  Printer, 
  Sparkles, 
  ShieldCheck, 
  Wrench, 
  RotateCcw,
  UserCheck,
  Users,
  Share2,
  Smartphone,
  Eye,
  Camera,
  Check,
  X,
  ExternalLink,
  FileText,
  FileDown
} from 'lucide-react';
import html2canvas from 'html2canvas';
import QRCode from 'qrcode';
import { EVENT_DETAILS } from '../../config/constants';

export default function CheckOutStep({ student, onCheckOut, onResetSession }) {
  const [checkingOut, setCheckingOut] = useState(false);
  const [downloadingCard, setDownloadingCard] = useState(false);
  const [downloadingStory, setDownloadingStory] = useState(false);
  const [showStoryPreview, setShowStoryPreview] = useState(false);
  const [showBrochureModal, setShowBrochureModal] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [shareFeedback, setShareFeedback] = useState('');

  const cardRef = useRef(null);
  const storyRef = useRef(null);

  const isCheckedOut = student.status === 'checked_out' && student.checkOutTime;

  const BROCHURE_PDF_URL = './Brosur_PMB_Teknik_Pertanian_INSTIPER_2027_2028.pdf';
  const BROCHURE_FILENAME = 'Brosur_PMB_Teknik_Pertanian_INSTIPER_2027_2028.pdf';

  const downloadBrochurePdf = () => {
    try {
      const link = document.createElement('a');
      link.href = BROCHURE_PDF_URL;
      link.download = BROCHURE_FILENAME;
      link.target = '_blank';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setShareFeedback('Brosur Promosi Teknik Pertanian INSTIPER (PDF) berhasil diunduh!');
      setTimeout(() => setShareFeedback(''), 4500);
    } catch (e) {
      console.warn("Gagal trigger unduhan brosur:", e);
      window.open(BROCHURE_PDF_URL, '_blank');
    }
  };

  // Generate QR Code verifikasi dokumen di kartu
  useEffect(() => {
    const payload = JSON.stringify({
      v: "INSTIPER-AKPY-2026",
      nim: student.nim,
      nama: student.nama,
      prodi: student.prodi,
      kelompok: student.kelompok || 'Kelompok 1',
      skor: student.quizScore,
      in: student.checkInTime,
      out: student.checkOutTime || "PROSES"
    });

    QRCode.toDataURL(payload, {
      width: 160,
      margin: 1,
      color: {
        dark: '#006400',
        light: '#FFFFFF'
      }
    }).then(url => {
      setQrDataUrl(url);
    }).catch(err => {
      console.error("QR generation error:", err);
    });
  }, [student]);

  const handlePerformCheckOut = async () => {
    setCheckingOut(true);
    try {
      await onCheckOut();
    } catch (err) {
      console.error("Gagal checkout:", err);
    } finally {
      setCheckingOut(false);
    }
  };

  const handleConfirmCheckOutWithBrochure = async (withDownload = true) => {
    if (withDownload) {
      downloadBrochurePdf();
    }
    setShowBrochureModal(false);
    await handlePerformCheckOut();
  };

  // 1. Download Kartu Bukti Standar (PNG)
  const handleDownloadCard = async () => {
    if (!cardRef.current) return;
    setDownloadingCard(true);

    try {
      const canvas = await html2canvas(cardRef.current, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#FFFFFF',
        logging: false
      });
      const dataUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.download = `Bukti_Kehadiran_${student.nim.replace(/[^a-zA-Z0-9]/g, '_')}_AgriTech_INSTIPER.png`;
      link.href = dataUrl;
      link.click();
      setShareFeedback('Kartu Kehadiran PNG berhasil diunduh!');
      setTimeout(() => setShareFeedback(''), 4000);
    } catch (err) {
      console.error("Gagal mendownload kartu:", err);
      alert("Terjadi kendala saat mengunduh gambar. Anda dapat melakukan tangkapan layar (screenshot).");
    } finally {
      setDownloadingCard(false);
    }
  };

  // 2. Download Format Tiket Story WA / IG (Rasio 9:16)
  const handleDownloadStory = async () => {
    if (!storyRef.current) return;
    setDownloadingStory(true);

    try {
      const canvas = await html2canvas(storyRef.current, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#064e3b',
        logging: false
      });
      const dataUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.download = `Story_AgriTech_2026_${student.nim.replace(/[^a-zA-Z0-9]/g, '_')}.png`;
      link.href = dataUrl;
      link.click();
      setShareFeedback('Tiket Story 9:16 berhasil diunduh! Siap diunggah ke WhatsApp & Instagram Story.');
      setTimeout(() => setShareFeedback(''), 4500);
    } catch (err) {
      console.error("Gagal mendownload story:", err);
      alert("Gagal mengunduh story. Silakan buka Pratinjau Story lalu lakukan tangkapan layar (screenshot).");
    } finally {
      setDownloadingStory(false);
    }
  };

  // 3. Bagikan ke WhatsApp
  const handleShareWhatsApp = () => {
    const textMsg = 
`*BUKTI KEHADIRAN AGRITECH 2026 - INSTIPER YOGYAKARTA* 🌾✨

Halo! Saya telah berhasil menyelesaikan seluruh rangkaian Praktikum Mandiri & Inovasi Teknologi Pertanian:
👤 *Nama:* ${student.nama}
🆔 *NIM:* ${student.nim}
🎓 *Prodi:* ${student.prodi}
👥 *Kelompok:* ${student.kelompok || 'Kelompok 1'} (${student.gelombang || 'Gelombang 1'})
⏱️ *Durasi:* ${student.durationMinutes ? `${student.durationMinutes} Menit` : 'Selesai'}
🏆 *Skor Quiz:* ${student.quizScore !== null ? student.quizScore : '-'}/100

Terima kasih kepada segenap Dosen & Tim Asisten Praktikum Laboratorium Teknik Pertanian INSTIPER Yogyakarta! 🌿🚀
#AgriTech2026 #INSTIPER #SmartFarming`;

    const waUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(textMsg)}`;
    window.open(waUrl, '_blank');
  };

  // 4. Bagikan ke Instagram Story / Web Share API
  const handleShareInstagram = async () => {
    // Coba Web Share API dengan gambar jika didukung
    if (navigator.share && storyRef.current) {
      try {
        const canvas = await html2canvas(storyRef.current, {
          scale: 2,
          useCORS: true,
          backgroundColor: '#064e3b',
          logging: false
        });
        
        canvas.toBlob(async (blob) => {
          if (blob && navigator.canShare && navigator.canShare({ files: [new File([blob], 'story.png', { type: 'image/png' })] })) {
            const file = new File([blob], `Story_AgriTech_${student.nim}.png`, { type: 'image/png' });
            await navigator.share({
              title: 'Tiket Kehadiran AgriTech 2026 INSTIPER',
              text: `Saya telah menyelesaikan praktikum AgriTech 2026 INSTIPER Yogyakarta!`,
              files: [file]
            });
          } else {
            // Fallback unduh & petunjuk
            handleDownloadStory();
            setShowStoryPreview(true);
          }
        });
        return;
      } catch (e) {
        console.log("Share skipped or fallback:", e);
      }
    }

    // Fallback: unduh tiket story dan buka pratinjau dengan petunjuk Instagram
    handleDownloadStory();
    setShowStoryPreview(true);
  };

  const handlePrintCard = () => {
    window.print();
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      
      {/* Toast Feedback */}
      {shareFeedback && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs sm:text-sm font-bold flex items-center gap-2.5 shadow-sm animate-fade-in no-print">
          <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{shareFeedback}</span>
        </div>
      )}

      {/* =====================================================================
          MODAL BROSUR PROMOSI PENERIMAAN TEKNIK PERTANIAN INSTIPER
          (DITAMPILKAN SEBELUM PROSES CHECK-OUT SELESAI)
          ===================================================================== */}
      {showBrochureModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-fade-in no-print">
          <div className="bg-white rounded-3xl max-w-xl w-full border border-emerald-200 shadow-2xl overflow-hidden my-auto flex flex-col max-h-[92vh]">
            
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-emerald-800 via-emerald-700 to-instiper-darkgreen p-5 sm:p-6 text-white relative">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-instiper-gold/25 text-instiper-gold text-[11px] font-black uppercase tracking-wider">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Penerimaan Mahasiswa Baru 2026/2027</span>
                  </div>
                  <h3 className="text-lg sm:text-xl font-black leading-tight text-white">
                    Program Studi Teknik Pertanian
                  </h3>
                  <p className="text-xs text-emerald-100 font-medium">
                    Institut Pertanian STIPER (INSTIPER) Yogyakarta • Akreditasi Unggul
                  </p>
                </div>

                <button
                  onClick={() => setShowBrochureModal(false)}
                  className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer shrink-0"
                  title="Tutup Modal"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Scrollable Body */}
            <div className="p-5 sm:p-6 space-y-4 overflow-y-auto flex-1">
              
              {/* Highlight Intro */}
              <div className="p-3.5 rounded-2xl bg-emerald-50/80 border border-emerald-200 text-xs text-emerald-900 leading-relaxed">
                Sebelum mengakhiri praktikum mandiri dan merekam jam kepulangan (Check-Out), dapatkan brosur promosi resmi <strong>Program Sarjana (S1) Teknik Pertanian INSTIPER</strong> — pusat inovasi mekanisasi presisi, smart farming, dan otomatisasi kelapa sawit terdepan di Indonesia.
              </div>

              {/* Flyer Image Preview & Peminatan Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                
                {/* Flyer Preview */}
                <div className="sm:col-span-5 flex flex-col items-center">
                  <div 
                    onClick={downloadBrochurePdf}
                    className="relative group cursor-pointer w-full max-w-[190px] rounded-2xl overflow-hidden border-2 border-emerald-600 shadow-md transition-transform hover:scale-[1.02]"
                    title="Klik untuk mengunduh brosur PDF resmi"
                  >
                    <img 
                      src="./brosur-preview.jpg" 
                      alt="Brosur Teknik Pertanian INSTIPER" 
                      className="w-full aspect-[1/1.41] object-cover"
                    />
                    <div className="absolute inset-0 bg-emerald-950/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-1.5 text-white p-2 text-center">
                      <Download className="w-6 h-6 text-instiper-gold animate-bounce" />
                      <span className="text-[11px] font-extrabold">Unduh Brosur PDF</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={downloadBrochurePdf}
                    className="mt-2 text-[11px] font-bold text-emerald-700 hover:text-emerald-900 flex items-center gap-1 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download File PDF</span>
                  </button>
                </div>

                {/* 6 Peminatan Unggul */}
                <div className="sm:col-span-7 space-y-2">
                  <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 block">
                    6 Peminatan Sarjana (S1) Unggulan:
                  </span>
                  
                  <div className="space-y-1.5 text-xs">
                    <div className="p-2 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                      <span className="font-bold text-slate-800">Teknik Industri Kelapa Sawit</span>
                      <span className="font-extrabold text-[10px] text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded">STIK</span>
                    </div>
                    <div className="p-2 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                      <span className="font-bold text-slate-800">Mekanisasi Perkebunan Kelapa Sawit</span>
                      <span className="font-extrabold text-[10px] text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded">SMPKS</span>
                    </div>
                    <div className="p-2 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                      <span className="font-bold text-slate-800">Teknologi Informatika Pertanian</span>
                      <span className="font-extrabold text-[10px] text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded">STIP</span>
                    </div>
                    <div className="p-2 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                      <span className="font-bold text-slate-800">Mekatronika & Otomasi Pertanian</span>
                      <span className="font-extrabold text-[10px] text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded">SMOP</span>
                    </div>
                    <div className="p-2 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                      <span className="font-bold text-slate-800">Agromeka Teknologi</span>
                      <span className="font-extrabold text-[10px] text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded">SAMT</span>
                    </div>
                    <div className="p-2 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                      <span className="font-bold text-slate-800">Hortismart Teknologi</span>
                      <span className="font-extrabold text-[10px] text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded">SHST</span>
                    </div>
                  </div>
                </div>

              </div>

              {/* Kontak & Media Informasi */}
              <div className="pt-2 border-t border-slate-100 grid grid-cols-3 gap-2 text-center text-[10px] text-slate-600 font-semibold">
                <div className="p-2 rounded-xl bg-slate-50">
                  <span className="block text-slate-400 font-normal">Telepon</span>
                  <strong className="text-slate-800 font-bold">0274-885478</strong>
                </div>
                <div className="p-2 rounded-xl bg-slate-50">
                  <span className="block text-slate-400 font-normal">Instagram</span>
                  <strong className="text-emerald-700 font-bold">@teknik.instiper</strong>
                </div>
                <div className="p-2 rounded-xl bg-slate-50">
                  <span className="block text-slate-400 font-normal">Email</span>
                  <strong className="text-slate-800 font-bold truncate block">instiper@instiperjogja.ac.id</strong>
                </div>
              </div>

            </div>

            {/* Modal Actions Footer */}
            <div className="p-4 sm:p-5 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => handleConfirmCheckOutWithBrochure(false)}
                className="text-xs font-semibold text-slate-500 hover:text-slate-800 hover:underline cursor-pointer order-3 sm:order-1"
              >
                Lewati & Selesaikan Check-Out Saja
              </button>

              <div className="flex items-center gap-2 w-full sm:w-auto order-1 sm:order-2 justify-end">
                <button
                  type="button"
                  onClick={downloadBrochurePdf}
                  className="px-3.5 py-2.5 rounded-xl border border-emerald-300 bg-white hover:bg-emerald-50 text-emerald-800 font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <FileText className="w-4 h-4 text-emerald-600" />
                  <span>Download Brosur</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleConfirmCheckOutWithBrochure(true)}
                  disabled={checkingOut}
                  className="px-4 sm:px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-700 to-instiper-darkgreen hover:from-emerald-800 hover:to-emerald-950 text-white font-extrabold text-xs flex items-center gap-2 shadow-sm transition-all cursor-pointer active:scale-95"
                >
                  {checkingOut ? (
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <CheckCircle className="w-4 h-4 text-instiper-gold" />
                  )}
                  <span>Unduh Brosur & Check-Out</span>
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* Check-Out Trigger Banner if not yet checked out */}
      {!isCheckedOut ? (
        <div className="bg-gradient-to-r from-emerald-800 via-emerald-700 to-instiper-darkgreen rounded-3xl p-6 sm:p-8 text-white shadow-elevated text-center relative overflow-hidden">
          <div className="relative z-10 max-w-xl mx-auto">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-instiper-gold/20 text-instiper-gold text-xs font-bold mb-3">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Tahap Terakhir: Presensi Kepulangan</span>
            </div>
            
            <h2 className="text-xl sm:text-2xl font-black">
              Siap Mengakhiri Praktikum?
            </h2>
            <p className="text-emerald-100 text-xs sm:text-sm mt-2 leading-relaxed">
              Anda telah berhasil menyelesaikan rotasi stasiun, mencatat logbook alat praktikum, dan menyelesaikan quiz evaluasi akhir. Klik tombol di bawah ini untuk mencatat jam kepulangan dan menerbitkan Kartu Bukti Kehadiran resmi.
            </p>

            <div className="mt-6">
              <button
                type="button"
                onClick={() => setShowBrochureModal(true)}
                disabled={checkingOut}
                className="w-full sm:w-auto px-10 py-4 rounded-2xl bg-white hover:bg-emerald-50 text-instiper-darkgreen font-extrabold text-base shadow-gold-glow hover:shadow-elevated transition-all flex items-center justify-center gap-2.5 mx-auto cursor-pointer active:scale-95"
              >
                {checkingOut ? (
                  <>
                    <div className="w-5 h-5 border-2 border-instiper-darkgreen border-t-transparent rounded-full animate-spin" />
                    <span>Merekam Waktu Pulang...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle className="w-5 h-5 text-emerald-600" />
                    <span>Absen Pulang Sekarang (Check-Out)</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-emerald-50 border border-emerald-300 rounded-3xl p-5 sm:p-6 shadow-sm no-print space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-emerald-200">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                <CheckCircle className="w-7 h-7" />
              </div>
              <div>
                <h4 className="font-black text-emerald-950 text-base sm:text-lg">
                  Check-Out Berhasil Tervalidasi!
                </h4>
                <p className="text-xs text-emerald-800 font-medium">
                  Waktu Pulang: <strong>{student.checkOutTime}</strong> • Total Durasi: <strong>{student.durationMinutes || 0} Menit</strong>
                </p>
              </div>
            </div>

            <span className="px-3 py-1 rounded-full bg-emerald-200/80 text-emerald-900 text-xs font-black uppercase tracking-wider">
              Status: Lengkap & Sah
            </span>
          </div>

          {/* Social Share & Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleShareWhatsApp}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs shadow-xs transition-all cursor-pointer active:scale-95"
              >
                <Share2 className="w-4 h-4 text-emerald-200" />
                <span>Bagikan ke WhatsApp</span>
              </button>

              <button
                type="button"
                onClick={handleShareInstagram}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 via-pink-600 to-rose-500 hover:opacity-95 text-white font-extrabold text-xs shadow-xs transition-all cursor-pointer active:scale-95"
              >
                <Smartphone className="w-4 h-4" />
                <span>Bagikan ke Instagram Story (9:16)</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={downloadBrochurePdf}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-emerald-300 hover:bg-emerald-50 text-emerald-900 font-bold text-xs transition-colors cursor-pointer"
                title="Unduh file brosur penerimaan mahasiswa baru Teknik Pertanian INSTIPER"
              >
                <FileText className="w-3.5 h-3.5 text-emerald-600" />
                <span>Brosur PMB (PDF)</span>
              </button>

              <button
                type="button"
                onClick={() => setShowStoryPreview(!showStoryPreview)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-emerald-300 hover:bg-emerald-100/60 text-emerald-900 font-bold text-xs transition-colors cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>{showStoryPreview ? 'Tutup Pratinjau Story' : 'Pratinjau Story (9:16)'}</span>
              </button>

              <button
                onClick={handleDownloadCard}
                disabled={downloadingCard}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-instiper-green hover:bg-instiper-darkgreen text-white font-bold text-xs shadow-xs transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-instiper-gold" />
                <span>{downloadingCard ? 'Menyiapkan...' : 'Unduh Kartu (PNG)'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          MODAL / SECTION PRATINJAU TIKET STORY ESTETIK RASIO 9:16
          ===================================================================== */}
      {showStoryPreview && (
        <div className="p-6 bg-slate-900/90 backdrop-blur-md rounded-3xl text-white shadow-2xl space-y-4 no-print animate-fade-in border border-slate-700">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <Smartphone className="w-5 h-5 text-emerald-400" />
              <h3 className="font-black text-sm sm:text-base text-white">
                Pratinjau Tiket Estetik Story (Rasio 9:16)
              </h3>
            </div>
            <button
              onClick={() => setShowStoryPreview(false)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="text-xs text-slate-300">
            Tiket ini didesain khusus dengan perbandingan rasio 9:16 yang pas untuk layar penuh Instagram Story dan WhatsApp Status.
          </p>

          <div className="flex justify-center py-4 overflow-x-auto">
            <div className="scale-[0.85] sm:scale-100 origin-top">
              {/* Visible Mirror of Story */}
              <div className="w-[340px] sm:w-[360px] aspect-[9/16] rounded-3xl overflow-hidden shadow-2xl border-4 border-emerald-500/40 relative">
                {/* Embedded Story Card View */}
                <StoryCardContent student={student} qrDataUrl={qrDataUrl} />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={handleDownloadStory}
              disabled={downloadingStory}
              className="px-6 py-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-instiper-green hover:from-emerald-600 hover:to-emerald-800 text-white font-extrabold text-xs shadow-lg flex items-center gap-2 cursor-pointer active:scale-95"
            >
              <Download className="w-4 h-4 text-instiper-gold" />
              <span>{downloadingStory ? 'Membuat File HD...' : 'Unduh Gambar Story (HD 9:16 PNG)'}</span>
            </button>
            <button
              type="button"
              onClick={handleShareWhatsApp}
              className="px-5 py-3 rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs flex items-center gap-2 cursor-pointer"
            >
              <Share2 className="w-4 h-4" />
              <span>Share Teks ke WhatsApp</span>
            </button>
          </div>
        </div>
      )}

      {/* =====================================================================
          OFFSCREEN REF STORY 9:16 FOR HIGH-RES EXPORT VIA HTML2CANVAS
          ===================================================================== */}
      <div className="overflow-hidden h-0 w-0 pointer-events-none opacity-0 select-none">
        <div 
          ref={storyRef}
          style={{ width: '450px', height: '800px' }}
          className="relative bg-gradient-to-b from-emerald-950 via-slate-900 to-instiper-darkgreen text-white flex flex-col justify-between p-7 overflow-hidden font-sans"
        >
          <StoryCardContent student={student} qrDataUrl={qrDataUrl} />
        </div>
      </div>

      {/* =====================================================================
          KARTU BUKTI KEHADIRAN RESMI INSTIPER (E-CERTIFICATE STANDAR)
          ===================================================================== */}
      <div 
        ref={cardRef}
        className="bg-white rounded-3xl p-6 sm:p-8 border-2 border-slate-200 shadow-elevated relative overflow-hidden print-card-wrapper"
      >
        {/* Top Decorative Header Bar */}
        <div className="absolute top-0 left-0 right-0 h-3 bg-gradient-to-r from-instiper-green via-instiper-gold to-instiper-red" />

        {/* Card Header */}
        <div className="flex items-center justify-between pb-6 border-b border-slate-200 relative z-10 gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-white rounded-xl p-1 border border-slate-200 shadow-xs flex items-center justify-center shrink-0 overflow-hidden">
              <img 
                src="./instiper_logo.png" 
                alt="Logo INSTIPER Yogyakarta" 
                className="w-auto h-12 object-contain"
              />
            </div>
            <div>
              <span className="text-[11px] font-black tracking-widest uppercase text-instiper-darkgreen block font-sans">
                INSTITUT PERTANIAN STIPER (INSTIPER) YOGYAKARTA
              </span>
              <h2 className="text-base sm:text-xl font-extrabold text-slate-900 tracking-tight leading-tight">
                BUKTI KEHADIRAN & EKSPLORASI PRAKTIKUM
              </h2>
              <p className="text-xs text-slate-500 font-medium">
                {EVENT_DETAILS.name} • {EVENT_DETAILS.faculty}
              </p>
            </div>
          </div>

          {/* QR Verification Seal */}
          <div className="hidden sm:flex flex-col items-center shrink-0">
            {qrDataUrl && (
              <img src={qrDataUrl} alt="QR Validasi" className="w-20 h-20 rounded-lg border border-slate-200 p-0.5" />
            )}
            <span className="text-[9px] font-mono text-slate-400 mt-1 uppercase">TERVERIFIKASI</span>
          </div>
        </div>

        {/* Student Biodata & Live Selfie Photo Section */}
        <div className="my-6 p-4 sm:p-5 rounded-2xl bg-emerald-50/50 border border-emerald-200/80 relative z-10">
          <div className="flex flex-col sm:flex-row items-center gap-5">
            {/* Live Selfie Photo */}
            <div className="shrink-0 text-center">
              {student.foto ? (
                <div className="relative">
                  <img 
                    src={student.foto} 
                    alt={`Foto ${student.nama}`} 
                    className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl object-cover border-2 border-emerald-600 shadow-md mx-auto"
                  />
                  <div className="absolute -bottom-2 inset-x-0 mx-auto w-max px-2 py-0.5 rounded-full bg-emerald-700 text-white text-[9px] font-bold shadow-xs">
                    Foto Terverifikasi
                  </div>
                </div>
              ) : (
                <div className="w-24 h-24 rounded-2xl bg-instiper-lightgreen text-instiper-darkgreen flex items-center justify-center font-extrabold text-3xl shadow-inner mx-auto">
                  {student.nama.charAt(0)}
                </div>
              )}
            </div>

            {/* Biodata Fields */}
            <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Nama Lengkap Mahasiswa
                </span>
                <p className="text-sm sm:text-base font-black text-slate-900 leading-tight">
                  {student.nama}
                </p>
              </div>

              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Nomor Induk Mahasiswa (NIM)
                </span>
                <p className="text-sm sm:text-base font-black text-instiper-darkgreen font-mono">
                  {student.nim}
                </p>
              </div>

              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Program Studi
                </span>
                <p className="text-xs sm:text-sm font-bold text-slate-800">
                  {student.prodi}
                </p>
              </div>

              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Kelompok & Sesi Gelombang
                </span>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-instiper-green text-white shadow-xs">
                    {student.kelompok || 'Kelompok 1'}
                  </span>
                  <span className="text-xs font-semibold text-slate-600">
                    {student.gelombang || 'Gelombang 1'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 my-6 relative z-10">
          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-center">
            <span className="text-[10px] font-bold text-slate-500 uppercase block">Jam Datang</span>
            <span className="text-xs sm:text-sm font-extrabold text-slate-800 font-mono block mt-1">
              {student.checkInTime || '-'}
            </span>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-center">
            <span className="text-[10px] font-bold text-slate-500 uppercase block">Jam Pulang</span>
            <span className="text-xs sm:text-sm font-extrabold text-slate-800 font-mono block mt-1">
              {student.checkOutTime || 'Belum Check-Out'}
            </span>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-center">
            <span className="text-[10px] font-bold text-slate-500 uppercase block">Total Durasi</span>
            <span className="text-xs sm:text-sm font-extrabold text-instiper-darkgreen font-mono block mt-1">
              {student.durationMinutes ? `${student.durationMinutes} Menit` : '-'}
            </span>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-center">
            <span className="text-[10px] font-bold text-slate-500 uppercase block">Skor Evaluasi Quiz</span>
            <span className="text-xs sm:text-sm font-extrabold text-instiper-golddark font-mono block mt-1">
              {student.quizScore !== null ? `${student.quizScore} / 100` : '-'}
            </span>
          </div>
        </div>

        {/* Logbook Items Summary in Card */}
        <div className="my-6 relative z-10">
          <div className="flex items-center gap-2 mb-2.5">
            <Wrench className="w-4 h-4 text-instiper-green" />
            <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
              Daftar Stasiun Alat Praktikum Yang Dieksplorasi ({student.logbook ? student.logbook.length : 0} Stasiun):
            </h4>
          </div>

          {student.logbook && student.logbook.length > 0 ? (
            <div className="space-y-2">
              {student.logbook.map((tool, idx) => (
                <div key={idx} className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                  <div className="flex items-center justify-between font-bold text-slate-800">
                    <span>{idx + 1}. {tool.namaAlat}</span>
                    <span className="text-[11px] text-emerald-700 font-semibold flex items-center gap-1">
                      <UserCheck className="w-3 h-3 text-emerald-600" />
                      <span>Fasilitator: {tool.fasilitator || tool.coass || '-'}</span>
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-400 italic">Belum ada stasiun alat terdaftar.</p>
          )}
        </div>

        {/* Signatures & Seal */}
        <div className="mt-8 pt-6 border-t border-slate-200 grid grid-cols-2 gap-6 relative z-10 text-xs">
          <div>
            <span className="text-slate-400 block text-[11px]">Mahasiswa Praktikan,</span>
            <div className="h-14 flex items-end">
              <span className="font-bold text-slate-800 underline">{student.nama}</span>
            </div>
            <span className="text-[10px] text-slate-400">NIM: {student.nim}</span>
          </div>

          <div className="text-right">
            <span className="text-slate-400 block text-[11px]">Yogyakarta, {new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
            <span className="text-slate-400 block text-[11px]">Koordinator Asisten Praktikum</span>
            <div className="h-14 flex items-end justify-end">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-100 text-emerald-800 font-bold text-[11px] border border-emerald-200">
                <ShieldCheck className="w-3.5 h-3.5 text-instiper-green" />
                <span>TERVALIDASI DIGITAL</span>
              </div>
            </div>
            <span className="text-[10px] text-slate-400">Laboratorium Teknik Pertanian INSTIPER</span>
          </div>
        </div>

      </div>

      {/* Footer Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4 pt-4 no-print">
        <button
          type="button"
          onClick={onResetSession}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-600 font-bold text-xs transition-colors cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Buka Form Mahasiswa Baru</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadStory}
            disabled={downloadingStory}
            className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-instiper-green hover:from-emerald-700 hover:to-instiper-darkgreen text-white font-bold text-xs shadow-xs transition-all cursor-pointer"
          >
            <Smartphone className="w-4 h-4 text-instiper-gold" />
            <span>{downloadingStory ? 'Menyiapkan Story...' : 'Unduh Format Story (9:16 PNG)'}</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadCard}
            disabled={downloadingCard}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-instiper-green hover:bg-instiper-darkgreen text-white font-bold text-xs shadow-green-glow transition-all cursor-pointer"
          >
            <Download className="w-4 h-4 text-instiper-gold" />
            <span>{downloadingCard ? 'Mengunduh...' : 'Unduh Kartu Kehadiran (PNG)'}</span>
          </button>
        </div>
      </div>

    </div>
  );
}

// =========================================================================
// SUBCOMPONENT: STORY CARD CONTENT (ELEGANT 9:16 VERTICAL BADGE LAYOUT)
// =========================================================================
function StoryCardContent({ student, qrDataUrl }) {
  return (
    <div className="w-full h-full flex flex-col justify-between p-6 bg-gradient-to-b from-emerald-950 via-slate-900 to-emerald-950 text-white relative overflow-hidden font-sans border-2 border-emerald-500/30">
      
      {/* Background Aesthetic Glow Orbs */}
      <div className="absolute -top-20 -right-20 w-56 h-56 bg-emerald-500/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-20 -left-20 w-56 h-56 bg-amber-500/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-emerald-600/10 rounded-full blur-2xl pointer-events-none" />

      {/* 1. Header: Logo INSTIPER & Badge */}
      <div className="relative z-10 text-center pt-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-instiper-gold text-[10px] font-black uppercase tracking-widest mb-3 backdrop-blur-xs">
          <Sparkles className="w-3.5 h-3.5" />
          <span>AGRITECH 2026 • OFFICIAL PASS</span>
        </div>

        <div className="flex items-center justify-center gap-2.5">
          <img 
            src="./instiper_logo.png" 
            alt="INSTIPER Logo" 
            className="w-8 h-8 object-contain"
          />
          <div className="text-left">
            <h4 className="text-[11px] font-black tracking-wider uppercase text-emerald-200 leading-none">
              INSTIPER YOGYAKARTA
            </h4>
            <p className="text-[9px] text-slate-400 font-medium">
              Fakultas Teknologi Pertanian
            </p>
          </div>
        </div>
      </div>

      {/* 2. Center: Student Photo & Verified Badge Card */}
      <div className="relative z-10 my-auto text-center px-2 py-4">
        {/* Frame Foto Mahasiswa */}
        <div className="relative inline-block mb-3">
          <div className="p-1 rounded-3xl bg-gradient-to-tr from-instiper-gold via-emerald-400 to-white shadow-xl">
            {student.foto ? (
              <img 
                src={student.foto} 
                alt={student.nama} 
                className="w-28 h-28 sm:w-32 sm:h-32 rounded-2xl object-cover shadow-inner mx-auto"
              />
            ) : (
              <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-2xl bg-emerald-800 text-white font-black text-4xl flex items-center justify-center">
                {student.nama.charAt(0)}
              </div>
            )}
          </div>
          <div className="absolute -bottom-2 inset-x-0 mx-auto w-max px-2.5 py-0.5 rounded-full bg-emerald-600 text-white text-[9px] font-extrabold flex items-center gap-1 shadow-md border border-emerald-400">
            <CheckCircle className="w-3 h-3 text-white" />
            <span>VERIFIED ATTENDEE</span>
          </div>
        </div>

        {/* Student Name & NIM */}
        <h2 className="text-lg sm:text-xl font-black text-white tracking-tight leading-tight px-1">
          {student.nama}
        </h2>
        <p className="text-xs font-mono font-bold text-instiper-gold mt-0.5">
          {student.nim}
        </p>

        <p className="text-[11px] text-emerald-200 font-semibold mt-1">
          {student.prodi}
        </p>

        {/* Kelompok & Gelombang Pill */}
        <div className="inline-flex items-center gap-1.5 mt-2.5 px-3 py-1 rounded-xl bg-white/10 border border-white/20 text-xs font-bold text-white">
          <Users className="w-3.5 h-3.5 text-emerald-300" />
          <span>{student.kelompok || 'Kelompok 1'}</span>
          <span className="text-slate-400">•</span>
          <span className="text-emerald-300">{student.gelombang || 'Gelombang 1'}</span>
        </div>

        {/* Highlight Stats Grid */}
        <div className="grid grid-cols-3 gap-2 mt-5 text-center">
          <div className="p-2 rounded-xl bg-white/5 border border-white/10 backdrop-blur-xs">
            <span className="text-[8px] uppercase tracking-wider text-slate-400 block font-bold">Stasiun</span>
            <span className="text-xs font-black text-emerald-300">
              {student.logbook ? `${student.logbook.length}/6` : '6/6'} Selesai
            </span>
          </div>

          <div className="p-2 rounded-xl bg-white/5 border border-white/10 backdrop-blur-xs">
            <span className="text-[8px] uppercase tracking-wider text-slate-400 block font-bold">Durasi</span>
            <span className="text-xs font-black text-white font-mono">
              {student.durationMinutes ? `${student.durationMinutes}m` : '120m'}
            </span>
          </div>

          <div className="p-2 rounded-xl bg-white/5 border border-white/10 backdrop-blur-xs">
            <span className="text-[8px] uppercase tracking-wider text-slate-400 block font-bold">Quiz Score</span>
            <span className="text-xs font-black text-instiper-gold font-mono">
              {student.quizScore !== null ? `${student.quizScore}/100` : '-'}
            </span>
          </div>
        </div>
      </div>

      {/* 3. Footer: Digital Seal, QR Code, and Hashtag */}
      <div className="relative z-10 pt-3 border-t border-white/10 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {qrDataUrl && (
            <img 
              src={qrDataUrl} 
              alt="QR Seal" 
              className="w-12 h-12 rounded-lg bg-white p-0.5 shadow-sm"
            />
          )}
          <div className="text-left">
            <span className="text-[9px] font-black uppercase text-emerald-300 tracking-wider block">
              VALID DIGITAL CERT
            </span>
            <p className="text-[8px] text-slate-400 font-mono">
              Yogyakarta, {new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
            </p>
          </div>
        </div>

        <div className="text-right">
          <span className="text-[9px] font-mono font-bold text-instiper-gold block">
            #AgriTech2026
          </span>
          <span className="text-[8px] text-slate-400 block">
            #INSTIPER #SmartFarming
          </span>
        </div>
      </div>

    </div>
  );
}
