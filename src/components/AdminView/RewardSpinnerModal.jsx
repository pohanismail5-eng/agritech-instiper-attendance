import React, { useState, useEffect, useRef } from 'react';
import { 
  Award, 
  X, 
  Sparkles, 
  Trophy, 
  Check, 
  RotateCw,
  Gift,
  AlertCircle
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { playNotificationSound } from '../../config/constants';

const SLICE_COLORS = [
  '#006400', // Instiper dark green
  '#DAA520', // Gold
  '#059669', // Emerald
  '#2563EB', // Blue
  '#DC2626', // Red
  '#7C3AED', // Purple
  '#D97706', // Amber
  '#0891B2'  // Cyan
];

export default function RewardSpinnerModal({ 
  isOpen, 
  onClose, 
  candidates = [], 
  rankTitle = "Juara 1",
  onWinnerSelected 
}) {
  const canvasRef = useRef(null);
  const [spinning, setSpinning] = useState(false);
  const [winner, setWinner] = useState(null);
  const [rotationAngle, setRotationAngle] = useState(0);

  const numSlices = candidates.length;

  useEffect(() => {
    if (!isOpen || numSlices === 0) return;
    drawWheel(rotationAngle);
  }, [isOpen, candidates, rotationAngle]);

  const drawWheel = (angle) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;
    const radius = width / 2 - 15;
    const centerX = width / 2;
    const centerY = height / 2;

    ctx.clearRect(0, 0, width, height);

    if (numSlices === 0) return;

    const sliceAngle = (2 * Math.PI) / numSlices;

    // Outer Glow Shadow
    ctx.save();
    ctx.shadowColor = 'rgba(0, 100, 0, 0.3)';
    ctx.shadowBlur = 15;
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.restore();

    // Draw Slices
    for (let i = 0; i < numSlices; i++) {
      const startAngle = angle + i * sliceAngle;
      const endAngle = startAngle + sliceAngle;

      ctx.beginPath();
      ctx.moveTo(centerX, centerY);
      ctx.arc(centerX, centerY, radius, startAngle, endAngle);
      ctx.closePath();

      ctx.fillStyle = SLICE_COLORS[i % SLICE_COLORS.length];
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#FFFFFF';
      ctx.stroke();

      // Draw Candidate Text
      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.rotate(startAngle + sliceAngle / 2);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 12px sans-serif';
      ctx.shadowColor = 'rgba(0,0,0,0.6)';
      ctx.shadowBlur = 4;
      
      const candidateName = candidates[i]?.nama || `Kandidat ${i + 1}`;
      const shortName = candidateName.length > 14 ? candidateName.substring(0, 12) + '...' : candidateName;
      ctx.fillText(shortName, radius - 20, 5);
      ctx.restore();
    }

    // Center Hub
    ctx.beginPath();
    ctx.arc(centerX, centerY, 32, 0, 2 * Math.PI);
    ctx.fillStyle = '#FFFFFF';
    ctx.shadowColor = 'rgba(0,0,0,0.2)';
    ctx.shadowBlur = 8;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#006400';
    ctx.stroke();

    ctx.fillStyle = '#006400';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SPIN', centerX, centerY);
  };

  const handleSpin = () => {
    if (spinning || numSlices <= 1) return;

    setSpinning(true);
    setWinner(null);

    // Random winner index
    const winningIndex = Math.floor(Math.random() * numSlices);
    const sliceAngle = (2 * Math.PI) / numSlices;

    // Pointer is at the top (angle = 3 * Math.PI / 2 or -Math.PI / 2)
    // To land on winningIndex, targetAngle = (3 * Math.PI / 2) - (winningIndex * sliceAngle + sliceAngle / 2)
    const extraRounds = 5 + Math.floor(Math.random() * 3); // 5 to 7 full spins
    const targetOffset = (1.5 * Math.PI) - (winningIndex * sliceAngle + sliceAngle / 2);
    const finalAngle = rotationAngle + (extraRounds * 2 * Math.PI) + ((targetOffset - (rotationAngle % (2 * Math.PI)) + 4 * Math.PI) % (2 * Math.PI));

    const duration = 4000; // 4 seconds
    const startAngle = rotationAngle;
    const startTime = performance.now();

    const animate = (currentTime) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      
      // Easing out cubic
      const easeOut = 1 - Math.pow(1 - progress, 3);
      const currentA = startAngle + (finalAngle - startAngle) * easeOut;

      setRotationAngle(currentA);
      drawWheel(currentA);

      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        setSpinning(false);
        const selected = candidates[winningIndex];
        setWinner(selected);
        playNotificationSound('chime');
        confetti({
          particleCount: 100,
          spread: 80,
          origin: { y: 0.6 }
        });
      }
    };

    requestAnimationFrame(animate);
  };

  const handleConfirmWinner = () => {
    if (winner && onWinnerSelected) {
      onWinnerSelected(winner);
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full text-center relative shadow-elevated border border-slate-200 animate-scale-up">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-instiper-gold/20 text-instiper-darkgreen text-xs font-bold mb-2">
          <Trophy className="w-3.5 h-3.5 text-instiper-gold" />
          <span>Fair Tie-Breaker Spinner • {rankTitle}</span>
        </div>

        <h3 className="text-xl sm:text-2xl font-black text-slate-900">
          Undian Pemenang Skor Imbang
        </h3>
        <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
          Terdapat {numSlices} peserta dengan nilai quiz & keaktifan tertinggi yang sama persis. Putar roda undian untuk menentukan peraih <strong>{rankTitle}</strong> secara adil dan transparan.
        </p>

        {/* Spinner Canvas & Arrow Pointer Container */}
        <div className="relative my-6 flex items-center justify-center">
          
          {/* Top Arrow Pointer */}
          <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-2 z-10 filter drop-shadow-md">
            <div className="w-0 h-0 border-l-[14px] border-l-transparent border-r-[14px] border-r-transparent border-t-[24px] border-t-red-600" />
          </div>

          <canvas 
            ref={canvasRef} 
            width={340} 
            height={340} 
            className="rounded-full shadow-md max-w-full"
          />
        </div>

        {/* Candidate List Tags */}
        <div className="flex flex-wrap items-center justify-center gap-2 mb-5">
          {candidates.map((c, i) => (
            <div 
              key={c.id || i}
              className={`px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1.5 border transition-all ${
                winner?.id === c.id 
                  ? 'bg-emerald-600 text-white border-emerald-700 shadow-md scale-105'
                  : 'bg-slate-100 text-slate-700 border-slate-200'
              }`}
            >
              {c.foto ? (
                <img src={c.foto} alt="" className="w-4 h-4 rounded-full object-cover" />
              ) : (
                <span className="w-3.5 h-3.5 rounded-full bg-slate-400 text-[9px] text-white flex items-center justify-center">
                  {c.nama.charAt(0)}
                </span>
              )}
              <span>{c.nama} ({c.quizScore} Poin)</span>
            </div>
          ))}
        </div>

        {/* Result Announcement or Spin Button */}
        {winner ? (
          <div className="p-4 rounded-2xl bg-emerald-50 border-2 border-emerald-500 mb-4 animate-fade-in">
            <div className="text-[11px] font-bold text-emerald-800 uppercase tracking-wider mb-1">
              🎉 Pemenang Terpilih:
            </div>
            <h4 className="text-lg font-black text-slate-900">
              {winner.nama}
            </h4>
            <p className="text-xs text-slate-600 font-mono">
              NIM: {winner.nim} • {winner.prodi}
            </p>
            <div className="mt-3 flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={handleConfirmWinner}
                className="px-6 py-2.5 rounded-xl bg-instiper-green hover:bg-instiper-darkgreen text-white font-black text-xs flex items-center gap-1.5 shadow-md cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>Tetapkan Sebagai {rankTitle}</span>
              </button>
              <button
                type="button"
                onClick={handleSpin}
                className="px-4 py-2.5 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center gap-1 cursor-pointer"
              >
                <RotateCw className="w-3.5 h-3.5" />
                <span>Putar Ulang</span>
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={handleSpin}
            disabled={spinning || numSlices <= 1}
            className="w-full sm:w-auto px-8 py-3.5 rounded-2xl bg-gradient-to-r from-instiper-green to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white font-black text-sm shadow-green-glow transition-all flex items-center justify-center gap-2 mx-auto disabled:opacity-50 cursor-pointer"
          >
            <RotateCw className={`w-4 h-4 ${spinning ? 'animate-spin' : ''}`} />
            <span>{spinning ? 'Roda Sedang Berputar...' : 'Putar Roda Sekarang!'}</span>
          </button>
        )}

      </div>
    </div>
  );
}
