import React from 'react';
import { 
  UserCheck, 
  Wrench, 
  HelpCircle, 
  Award, 
  CheckCircle2, 
  Lock 
} from 'lucide-react';

export const STEPS = [
  { id: 1, name: 'Check-In', label: 'Absen Datang', icon: UserCheck, desc: 'Identitas & Waktu Datang' },
  { id: 2, name: 'Logbook Alat', label: 'Eksplorasi Alat', icon: Wrench, desc: 'Catat Temuan Alat AgriTech' },
  { id: 3, name: 'Evaluasi Quiz', label: 'Quiz Interaktif', icon: HelpCircle, desc: 'Uji Pemahaman Materi' },
  { id: 4, name: 'Check-Out', label: 'Absen Pulang', icon: Award, desc: 'Kartu Bukti Kehadiran' },
];

export default function StepIndicator({ currentStep, completedSteps, onStepClick }) {
  return (
    <div className="w-full bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/90 shadow-card mb-6">
      <div className="flex items-center justify-between relative">
        
        {/* Connecting Progress Bar */}
        <div className="absolute left-6 right-6 top-5 -translate-y-1/2 h-1 bg-slate-200 z-0">
          <div 
            className="h-full bg-gradient-to-r from-instiper-green via-emerald-500 to-instiper-gold transition-all duration-500 rounded-full"
            style={{ width: `${((currentStep - 1) / (STEPS.length - 1)) * 100}%` }}
          />
        </div>

        {STEPS.map((step) => {
          const Icon = step.icon;
          const isCurrent = currentStep === step.id;
          const isCompleted = completedSteps.includes(step.id);
          const isLocked = !isCompleted && !isCurrent && step.id > currentStep;

          return (
            <div 
              key={step.id} 
              className="flex flex-col items-center relative z-10 group"
              onClick={() => {
                if (isCompleted || isCurrent) {
                  onStepClick(step.id);
                }
              }}
            >
              <div 
                className={`w-10 h-10 sm:w-12 sm:h-12 rounded-2xl flex items-center justify-center font-bold text-sm transition-all duration-300 ${
                  isCompleted 
                    ? 'bg-instiper-green text-white shadow-green-glow cursor-pointer'
                    : isCurrent 
                    ? 'bg-instiper-gold text-instiper-darkgreen ring-4 ring-emerald-100 shadow-gold-glow scale-110 font-extrabold cursor-default'
                    : 'bg-white border-2 border-slate-300 text-slate-400 cursor-not-allowed'
                }`}
              >
                {isCompleted ? (
                  <CheckCircle2 className="w-5 h-5 sm:w-6 sm:h-6" />
                ) : isLocked ? (
                  <Lock className="w-4 h-4 sm:w-5 sm:h-5 text-slate-400" />
                ) : (
                  <Icon className="w-5 h-5 sm:w-6 sm:h-6" />
                )}
              </div>

              {/* Step Labels */}
              <div className="text-center mt-2.5">
                <span className={`block text-xs sm:text-sm font-bold tracking-tight ${
                  isCurrent 
                    ? 'text-instiper-darkgreen' 
                    : isCompleted 
                    ? 'text-emerald-700' 
                    : 'text-slate-400'
                }`}>
                  {step.name}
                </span>
                <span className="hidden md:block text-[11px] text-slate-500 font-medium">
                  {step.desc}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
