import React, { useState, useEffect } from 'react';
import StepIndicator, { STEPS } from './StepIndicator';
import CheckInStep from './CheckInStep';
import LogbookStep from './LogbookStep';
import QuizStep from './QuizStep';
import CheckOutStep from './CheckOutStep';
import { 
  checkInStudent, 
  updateStudentLogbook, 
  submitStudentQuiz, 
  checkOutStudent 
} from '../../services/attendanceService';
import { DEFAULT_QUIZ_QUESTIONS } from '../../config/constants';

export default function StudentView({ 
  quizQuestions = DEFAULT_QUIZ_QUESTIONS,
  waves,
  activeWave
}) {
  const [student, setStudent] = useState(null);
  const [currentStep, setCurrentStep] = useState(1);
  const [completedSteps, setCompletedSteps] = useState([]);

  // Muat sesi mahasiswa aktif dari localStorage jika ada
  useEffect(() => {
    try {
      const savedSession = localStorage.getItem('instiper_active_student_session');
      if (savedSession) {
        const parsed = JSON.parse(savedSession);
        setStudent(parsed);

        // Tentukan step berdasarkan status yang sudah dicapai
        const comp = [];
        if (parsed.status === 'check_in') {
          comp.push(1);
          setCurrentStep(2);
        } else if (parsed.status === 'logbook_done') {
          comp.push(1, 2);
          setCurrentStep(3);
        } else if (parsed.status === 'quiz_done') {
          comp.push(1, 2, 3);
          setCurrentStep(4);
        } else if (parsed.status === 'checked_out') {
          comp.push(1, 2, 3, 4);
          setCurrentStep(4);
        }
        setCompletedSteps(comp);
      }
    } catch (e) {
      console.warn("Gagal memuat sesi aktif", e);
    }
  }, []);

  // 1. Check-In Handler
  const handleCheckIn = async (studentData) => {
    const record = await checkInStudent(studentData);
    setStudent(record);
    setCompletedSteps([1]);
    setCurrentStep(2);
  };

  // 2. Logbook Handler
  const handleSaveLogbook = async (items) => {
    if (!student) return;
    const updated = await updateStudentLogbook(student.id, items);
    setStudent(updated);
    setCompletedSteps(prev => Array.from(new Set([...prev, 1, 2])));
    setCurrentStep(3);
  };

  // 3. Quiz Handler
  const handleQuizCompleted = async (score, answers, total, moveNext = false) => {
    if (!student) return;
    const updated = await submitStudentQuiz(student.id, score, answers, total);
    setStudent(updated);
    setCompletedSteps(prev => Array.from(new Set([...prev, 1, 2, 3])));
    if (moveNext) {
      setCurrentStep(4);
    }
  };

  // 4. Check-Out Handler
  const handleCheckOut = async () => {
    if (!student) return;
    const updated = await checkOutStudent(student.id);
    setStudent(updated);
    setCompletedSteps([1, 2, 3, 4]);
  };

  // Reset Sesi (untuk pengisian peserta baru)
  const handleResetSession = () => {
    if (window.confirm("Buka formulir untuk mahasiswa baru? Data sebelumnya sudah tersimpan di database sistem.")) {
      localStorage.removeItem('instiper_active_student_session');
      setStudent(null);
      setCurrentStep(1);
      setCompletedSteps([]);
    }
  };

  return (
    <div className="py-6 sm:py-8 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto">
      
      {/* Step Indicator Navigation */}
      <StepIndicator 
        currentStep={currentStep}
        completedSteps={completedSteps}
        onStepClick={(stepId) => setCurrentStep(stepId)}
      />

      {/* Render Step View */}
      {currentStep === 1 && (
        <CheckInStep 
          onCheckInSuccess={handleCheckIn}
          initialData={student}
          waves={waves}
          activeWave={activeWave}
        />
      )}

      {currentStep === 2 && student && (
        <LogbookStep 
          student={student}
          onSaveAndProceed={handleSaveLogbook}
        />
      )}

      {currentStep === 3 && student && (
        <QuizStep 
          student={student}
          onQuizCompleted={handleQuizCompleted}
          quizQuestions={quizQuestions}
        />
      )}

      {currentStep === 4 && student && (
        <CheckOutStep 
          student={student}
          onCheckOut={handleCheckOut}
          onResetSession={handleResetSession}
        />
      )}

    </div>
  );
}
