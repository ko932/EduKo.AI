import React, { useMemo } from 'react';
import { AppView, MockAttempt } from '../../types';
import { buildSubjectPerformance } from '../../services/studyDataService';

interface SubjectProgressListProps {
  attempts: MockAttempt[];
  onNavigate: (view: AppView) => void;
}

const getGrade = (score: number) => {
  if (score >= 88) return 'A+';
  if (score >= 78) return 'A';
  if (score >= 68) return 'A-';
  if (score >= 58) return 'B+';
  if (score >= 45) return 'B';
  return 'C';
};

export const SubjectProgressList: React.FC<SubjectProgressListProps> = ({
  attempts,
  onNavigate,
}) => {
  const subjects = useMemo(() => buildSubjectPerformance(attempts), [attempts]);

  return (
    <div className="dash-surface rounded-2xl p-5 sm:p-6 space-y-5 flex flex-col h-full">
      <div>
        <h3 className="text-base font-semibold text-white">Subject Progress</h3>
        <p className="text-xs text-zinc-400 mt-0.5">Grades and accuracy from mock attempts</p>
      </div>

      {subjects.length === 0 ? (
        <div className="flex-1 py-10 px-4 text-center flex flex-col items-center justify-center gap-3">
          <p className="text-xs text-zinc-400 max-w-[220px]">
            Complete a mock exam to unlock subject grades, accuracy bars, and targets.
          </p>
          <button
            type="button"
            onClick={() => onNavigate(AppView.MOCK_EXAMS)}
            className="px-4 py-2 rounded-xl bg-[#00d1ff]/15 border border-[#00d1ff]/35 text-[#00d1ff] hover:bg-[#00d1ff]/25 text-xs font-semibold transition-colors cursor-pointer"
          >
            Start mock exam
          </button>
        </div>
      ) : (
        <div className="divide-y divide-white/[0.06] flex-1">
          {subjects.slice(0, 5).map((sub) => (
            <div key={sub.subject} className="py-3.5 first:pt-0 last:pb-0 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-medium text-white truncate">{sub.subject}</p>
                <div className="flex items-center gap-2.5 shrink-0 text-xs tabular-nums">
                  <span className="font-semibold text-emerald-400">{getGrade(sub.score)}</span>
                  <span className="font-mono font-medium text-[#00d1ff]">{sub.score}%</span>
                </div>
              </div>

              <div className="h-1 bg-white/[0.08] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#00d1ff] rounded-full transition-all duration-500"
                  style={{ width: `${sub.score}%` }}
                />
              </div>

              <div className="flex items-center justify-between text-xs text-zinc-500 tabular-nums">
                <span>
                  {sub.correct} / {sub.total} correct
                </span>
                <span>Target 90%</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
