import React, { useState, useEffect, useRef } from 'react';
import { 
  QrCode as QrIcon, 
  Download, 
  Copy, 
  Check, 
  ExternalLink, 
  X, 
  Sparkles, 
  Printer,
  Globe
} from 'lucide-react';
import QRCode from 'qrcode';
import { EVENT_DETAILS } from '../../config/constants';

export default function QRGeneratorModal({ isOpen, onClose }) {
  const [targetUrl, setTargetUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const canvasRef = useRef(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      // Default to current URL without admin query or hash
      const defaultUrl = window.location.origin + window.location.pathname;
      setTargetUrl(defaultUrl);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!targetUrl) return;

    setIsGenerating(true);
    QRCode.toDataURL(targetUrl, {
      width: 600,
      margin: 2,
      color: {
        dark: '#006400',
        light: '#FFFFFF'
      },
      errorCorrectionLevel: 'H'
    }).then(url => {
      setQrDataUrl(url);
      setIsGenerating(false);
    }).catch(err => {
      console.error("Gagal generate QR Code:", err);
      setIsGenerating(false);
    });
  }, [targetUrl]);

  if (!isOpen) return null;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(targetUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadPNG = () => {
    if (!qrDataUrl) return;

    // Create a high-res poster canvas with INSTIPER branding
    const posterCanvas = document.createElement('canvas');
    posterCanvas.width = 1000;
    posterCanvas.height = 1200;
    const ctx = posterCanvas.getContext('2d');

    // Background
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, 1000, 1200);

    // Header Green bar
    ctx.fillStyle = '#006400';
    ctx.fillRect(0, 0, 1000, 160);

    // Gold accent line
    ctx.fillStyle = '#FFD700';
    ctx.fillRect(0, 160, 1000, 12);

    // Title Text
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 36px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('INSTITUT PERTANIAN STIPER (INSTIPER)', 500, 70);

    ctx.fillStyle = '#FFD700';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('AGRICULTURAL ENGINEERING OPEN TECHNOLOGY INNOVATION', 500, 120);

    // Instructions
    ctx.fillStyle = '#1E293B';
    ctx.font = 'bold 32px sans-serif';
    ctx.fillText('SCAN BARCODE UNTUK ABSENSI & LOGBOOK', 500, 240);

    ctx.fillStyle = '#64748B';
    ctx.font = '22px sans-serif';
    ctx.fillText('Buka kamera HP atau aplikasi scanner untuk mengakses sistem praktikum', 500, 280);

    // Draw QR Code
    const qrImg = new Image();
    qrImg.onload = () => {
      ctx.drawImage(qrImg, 150, 320, 700, 700);

      // Footer
      ctx.fillStyle = '#008B45';
      ctx.font = 'bold 22px sans-serif';
      ctx.fillText(targetUrl, 500, 1070);

      ctx.fillStyle = '#94A3B8';
      ctx.font = '18px sans-serif';
      ctx.fillText('Laboratorium & Lapangan Praktikum Teknik Pertanian INSTIPER Yogyakarta', 500, 1120);

      // Trigger download
      const pngUrl = posterCanvas.toDataURL('image/png');
      const downloadLink = document.createElement('a');
      downloadLink.download = 'Barcode_Absensi_AgriTech_INSTIPER.png';
      downloadLink.href = pngUrl;
      downloadLink.click();
    };
    qrImg.src = qrDataUrl;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-7 border border-slate-200 shadow-2xl relative">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 mb-5">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 text-instiper-green flex items-center justify-center">
            <QrIcon className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-extrabold text-slate-900 text-lg">
              QR Code (Barcode) Presensi Mahasiswa
            </h3>
            <p className="text-xs text-slate-500">
              Dapat dicetak atau ditampilkan di layar proyektor / TV kegiatan
            </p>
          </div>
        </div>

        {/* QR Code Canvas Preview */}
        <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200 flex flex-col items-center justify-center text-center">
          <div className="p-3 bg-white rounded-2xl shadow-card border border-slate-200">
            {qrDataUrl ? (
              <img 
                src={qrDataUrl} 
                alt="Barcode Presensi" 
                className="w-56 h-56 sm:w-64 sm:h-64 object-contain"
              />
            ) : (
              <div className="w-56 h-56 flex items-center justify-center text-slate-400 text-xs">
                Membuat Barcode...
              </div>
            )}
          </div>

          <div className="mt-3 flex items-center gap-1.5 text-xs text-instiper-darkgreen font-bold">
            <Sparkles className="w-3.5 h-3.5 text-instiper-gold" />
            <span>Aktif 24/7 Siap Discan dari HP Mahasiswa</span>
          </div>
        </div>

        {/* Target URL Input */}
        <div className="mt-5 space-y-2">
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
            Tautan / URL Publik Aplikasi:
          </label>
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <input
                type="text"
                value={targetUrl}
                onChange={(e) => setTargetUrl(e.target.value)}
                placeholder="https://..."
                className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-instiper-green text-slate-700 bg-white"
              />
            </div>
            
            <button
              onClick={handleCopyLink}
              title="Salin Tautan"
              className="px-3 py-2 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? 'Tersalin!' : 'Salin'}</span>
            </button>
          </div>
          <p className="text-[11px] text-slate-400">
            *URL ini otomatis terisi sesuai alamat website saat ini. Anda dapat mengubahnya jika sudah memiliki domain kustom.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 text-xs font-bold transition-colors cursor-pointer"
          >
            Tutup
          </button>
          
          <button
            onClick={handleDownloadPNG}
            className="px-5 py-2.5 rounded-xl bg-instiper-green hover:bg-instiper-darkgreen text-white text-xs font-bold shadow-green-glow transition-all flex items-center gap-2 cursor-pointer"
          >
            <Download className="w-4 h-4 text-instiper-gold" />
            <span>Unduh QR Code Poster (PNG)</span>
          </button>
        </div>

      </div>
    </div>
  );
}
