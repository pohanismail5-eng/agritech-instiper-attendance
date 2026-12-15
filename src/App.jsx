import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import StudentView from './components/StudentView';
import CoassDashboard from './components/CoassView/CoassDashboard';
import CoassLogin from './components/CoassView/CoassLogin';
import AdminDashboard from './components/AdminView/AdminDashboard';
import AdminLogin from './components/AdminView/AdminLogin';
import DatabaseConfigModal from './components/AdminView/DatabaseConfigModal';
import { 
  subscribeAttendanceRecords, 
  getLocalQuizQuestions, 
  saveQuizQuestions,
  getAvailableWaves,
  getActiveWave,
  updateWavesConfig
} from './services/attendanceService';
import { DEFAULT_QUIZ_QUESTIONS, DEFAULT_WAVES, EVENT_DETAILS } from './config/constants';

export default function App() {
  const [activeView, setActiveView] = useState('student'); // 'student' | 'coass' | 'admin'
  const [adminUser, setAdminUser] = useState(null);
  const [coassUser, setCoassUser] = useState(null);
  const [attendances, setAttendances] = useState([]);
  const [isDbModalOpen, setIsDbModalOpen] = useState(false);
  const [quizQuestions, setQuizQuestions] = useState(() => getLocalQuizQuestions());
  const [waves, setWaves] = useState(() => getAvailableWaves());
  const [activeWave, setActiveWave] = useState(() => getActiveWave());

  // Cek sesi login admin & coass yang tersimpan
  useEffect(() => {
    try {
      const savedAdmin = localStorage.getItem('instiper_active_admin');
      if (savedAdmin) {
        setAdminUser(JSON.parse(savedAdmin));
      }
      const savedCoass = localStorage.getItem('instiper_active_coass');
      if (savedCoass) {
        setCoassUser(JSON.parse(savedCoass));
      }
    } catch (e) {
      console.warn("Gagal membaca session", e);
    }
  }, []);

  // Berlangganan data absensi, kuis, dan gelombang real-time terpusat (Multi-Device)
  useEffect(() => {
    const unsubscribe = subscribeAttendanceRecords(
      (updatedRecords) => {
        setAttendances(updatedRecords);
      },
      (updatedQuiz) => {
        if (updatedQuiz && Array.isArray(updatedQuiz) && updatedQuiz.length > 0) {
          setQuizQuestions(updatedQuiz);
        }
      },
      (updatedWaves) => {
        if (updatedWaves && Array.isArray(updatedWaves) && updatedWaves.length > 0) {
          setWaves(updatedWaves);
        }
      },
      (updatedActiveWave) => {
        if (updatedActiveWave) {
          setActiveWave(updatedActiveWave);
        }
      }
    );
    return () => {
      if (typeof unsubscribe === 'function') {
        unsubscribe();
      }
    };
  }, []);

  const handleUpdateQuizQuestions = async (newQuestions) => {
    setQuizQuestions(newQuestions);
    await saveQuizQuestions(newQuestions);
  };

  const handleUpdateWaves = async (newWaves, newActiveWave) => {
    setWaves(newWaves);
    if (newActiveWave) setActiveWave(newActiveWave);
    await updateWavesConfig(newWaves, newActiveWave);
  };

  const handleAdminLogout = () => {
    localStorage.removeItem('instiper_active_admin');
    setAdminUser(null);
  };

  const handleCoassLogout = () => {
    localStorage.removeItem('instiper_active_coass');
    setCoassUser(null);
  };

  return (
    <div className="min-h-screen flex flex-col bg-instiper-bg text-slate-800">
      
      {/* Navigation Bar [Peserta] [Coass] [Admin] */}
      <Navbar 
        activeView={activeView}
        setActiveView={setActiveView}
        adminUser={adminUser}
        coassUser={coassUser}
        onAdminLogout={handleAdminLogout}
        onOpenDbModal={() => setIsDbModalOpen(true)}
      />

      {/* Main Content Area */}
      <main className="flex-1">
        {/* View 1: Portal Peserta Mahasiswa */}
        {activeView === 'student' && (
          <StudentView 
            quizQuestions={quizQuestions}
            waves={waves}
            activeWave={activeWave}
          />
        )}

        {/* View 2: Portal Coass / Fasilitator Lapangan (Terproteksi Role Guard) */}
        {activeView === 'coass' && (
          <div className="py-6 sm:py-8 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
            {coassUser ? (
              <CoassDashboard 
                attendances={attendances}
                activeWave={activeWave}
                coassUser={coassUser}
                onLogout={handleCoassLogout}
              />
            ) : (
              <CoassLogin 
                onLoginSuccess={(user) => setCoassUser(user)}
              />
            )}
          </div>
        )}

        {/* View 3: Portal Admin & Koordinator */}
        {activeView === 'admin' && (
          adminUser ? (
            <AdminDashboard 
              adminUser={adminUser}
              onLogout={handleAdminLogout}
              attendances={attendances}
              onOpenDbModal={() => setIsDbModalOpen(true)}
              quizQuestions={quizQuestions}
              onUpdateQuestions={handleUpdateQuizQuestions}
              waves={waves}
              activeWave={activeWave}
              onUpdateWaves={handleUpdateWaves}
            />
          ) : (
            <AdminLogin 
              onLoginSuccess={(user) => setAdminUser(user)}
            />
          )
        )}
      </main>

      {/* Database Configuration Modal (Firebase / Local) */}
      <DatabaseConfigModal 
        isOpen={isDbModalOpen}
        onClose={() => setIsDbModalOpen(false)}
      />

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200/90 py-6 text-center text-xs text-slate-500 no-print">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <img src="./instiper_logo.png" alt="INSTIPER" className="w-5 h-5 object-contain" />
            <span className="font-extrabold text-slate-700">
              {EVENT_DETAILS.institution}
            </span>
          </div>

          <div>
            &copy; {new Date().getFullYear()} {EVENT_DETAILS.name} • {EVENT_DETAILS.faculty}
          </div>

          <div className="text-[11px] text-slate-400">
            Smart Farming & AgriTech Innovation Lab
          </div>
        </div>
      </footer>

    </div>
  );
}
