import React, { useState, useEffect } from 'react';
import { 
  X, 
  HelpCircle, 
  Plus, 
  Trash2, 
  CheckCircle2, 
  AlertCircle,
  Sparkles,
  BookOpen
} from 'lucide-react';

export default function QuizManagerModal({ isOpen, onClose, questions, onUpdateQuestions }) {
  const [list, setList] = useState(questions || []);
  const [newQuestion, setNewQuestion] = useState('');

  // Sinkronisasi realtime jika ada perubahan soal dari admin lain
  useEffect(() => {
    if (questions && Array.isArray(questions)) {
      setList(questions);
    }
  }, [questions]);
  const [optA, setOptA] = useState('');
  const [optB, setOptB] = useState('');
  const [optC, setOptC] = useState('');
  const [optD, setOptD] = useState('');
  const [correctAnswer, setCorrectAnswer] = useState(0);
  const [explanation, setExplanation] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  if (!isOpen) return null;

  const handleAddQuestion = (e) => {
    e.preventDefault();
    if (!newQuestion.trim() || !optA.trim() || !optB.trim() || !optC.trim() || !optD.trim()) {
      setError('Mohon lengkapi teks pertanyaan dan keempat opsi jawaban (A, B, C, D).');
      return;
    }

    const item = {
      id: `q-${Date.now()}`,
      question: newQuestion.trim(),
      options: [optA.trim(), optB.trim(), optC.trim(), optD.trim()],
      correctAnswer: parseInt(correctAnswer),
      explanation: explanation.trim() || 'Pembahasan materi praktikum teknik pertanian.'
    };

    const updated = [...list, item];
    setList(updated);
    onUpdateQuestions(updated);
    setSuccessMsg('Pertanyaan baru berhasil disimpan dan disinkronkan ke seluruh server & perangkat.');
    setTimeout(() => setSuccessMsg(''), 4000);

    // Reset Form
    setNewQuestion('');
    setOptA('');
    setOptB('');
    setOptC('');
    setOptD('');
    setExplanation('');
    setCorrectAnswer(0);
    setIsAdding(false);
    setError('');
  };

  const handleDeleteQuestion = (id) => {
    if (list.length <= 1) {
      alert("Harap pertahankan minimal 1 soal quiz.");
      return;
    }
    const updated = list.filter(q => q.id !== id);
    setList(updated);
    onUpdateQuestions(updated);
    setSuccessMsg('Soal berhasil dihapus dan disinkronkan ke seluruh server & perangkat.');
    setTimeout(() => setSuccessMsg(''), 4000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-7 border border-slate-200 shadow-2xl relative max-h-[90vh] overflow-y-auto">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-5">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-instiper-green flex items-center justify-center border border-emerald-200">
              <HelpCircle className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-extrabold text-slate-900 text-lg">
                Kelola Bank Soal Quiz Evaluasi
              </h3>
              <p className="text-xs text-slate-500">
                Total {list.length} Pertanyaan Aktif • Sinkronisasi Cloud Otomatis
              </p>
            </div>
          </div>

          <button
            onClick={() => setIsAdding(!isAdding)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-instiper-green hover:bg-instiper-darkgreen text-white text-xs font-bold transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{isAdding ? 'Batal Tambah' : 'Tambah Soal'}</span>
          </button>
        </div>

        {successMsg && (
          <div className="mb-4 p-3 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-bold flex items-center gap-2 animate-fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Add New Question Form */}
        {isAdding && (
          <form onSubmit={handleAddQuestion} className="mb-6 p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
            <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
              Buat Pertanyaan Baru
            </h4>

            {error && (
              <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
                {error}
              </div>
            )}

            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                Teks Pertanyaan:
              </label>
              <textarea
                rows={2}
                value={newQuestion}
                onChange={(e) => setNewQuestion(e.target.value)}
                placeholder="Tuliskan soal pilihan ganda seputar teknologi pertanian..."
                className="w-full p-2.5 text-xs rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-instiper-green"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Opsi A:</label>
                <input
                  type="text"
                  value={optA}
                  onChange={(e) => setOptA(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Opsi B:</label>
                <input
                  type="text"
                  value={optB}
                  onChange={(e) => setOptB(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Opsi C:</label>
                <input
                  type="text"
                  value={optC}
                  onChange={(e) => setOptC(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Opsi D:</label>
                <input
                  type="text"
                  value={optD}
                  onChange={(e) => setOptD(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Kunci Jawaban Benar:</label>
                <select
                  value={correctAnswer}
                  onChange={(e) => setCorrectAnswer(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white font-bold text-instiper-darkgreen"
                >
                  <option value={0}>Opsi A (Pilihan Pertama)</option>
                  <option value={1}>Opsi B (Pilihan Kedua)</option>
                  <option value={2}>Opsi C (Pilihan Ketiga)</option>
                  <option value={3}>Opsi D (Pilihan Keempat)</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Pembahasan Kunci Jawaban:</label>
                <input
                  type="text"
                  value={explanation}
                  onChange={(e) => setExplanation(e.target.value)}
                  placeholder="Penjelasan jawaban benar..."
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white"
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-instiper-green hover:bg-instiper-darkgreen text-white text-xs font-bold transition-colors cursor-pointer"
              >
                Simpan Soal ke Bank Soal
              </button>
            </div>
          </form>
        )}

        {/* Question List */}
        <div className="space-y-3">
          {list.map((q, idx) => (
            <div key={q.id || idx} className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1.5 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded-md bg-instiper-lightgreen text-instiper-darkgreen text-[11px] font-black flex items-center justify-center">
                      {idx + 1}
                    </span>
                    <h5 className="font-bold text-slate-800 text-xs sm:text-sm">
                      {q.question}
                    </h5>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pl-7 text-[11px]">
                    {q.options.map((opt, oIdx) => (
                      <div 
                        key={oIdx} 
                        className={`p-1.5 rounded-lg border ${
                          oIdx === q.correctAnswer 
                            ? 'bg-emerald-100 border-emerald-300 font-bold text-emerald-900' 
                            : 'bg-white border-slate-200 text-slate-600'
                        }`}
                      >
                        {String.fromCharCode(65 + oIdx)}. {opt} {oIdx === q.correctAnswer && '✓ (Kunci)'}
                      </div>
                    ))}
                  </div>

                  {q.explanation && (
                    <p className="text-[10px] text-slate-400 pl-7 italic">
                      Pembahasan: {q.explanation}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => handleDeleteQuestion(q.id)}
                  title="Hapus soal ini"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Modal Footer */}
        <div className="mt-6 pt-4 border-t border-slate-100 flex justify-end">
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
