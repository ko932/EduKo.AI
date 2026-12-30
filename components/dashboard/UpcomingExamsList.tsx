import React from 'react';
import { getExamConfig, getSubjectsForAcademy } from '../../constants/examRegistry';

interface UpcomingExamsListProps {
  readinessScore?: number;
  selectedExam?: string;
  selectedAcademy?: string;
}

interface ExamItem {
  id: string;
  subject: string;
  examName: string;
  date: string;
  daysRemaining: number;
  prep: number;
}

const getUpcomingExamDate = (monthIndex: number, day: number) => {
  const now = new Date();
  let year = now.getFullYear();
  let target = new Date(year, monthIndex, day, 9, 0, 0);
  if (target.getTime() <= now.getTime() + 86400000) {
    year += 1;
    target = new Date(year, monthIndex, day, 9, 0, 0);
  }
  const daysRemaining = Math.max(
    1,
    Math.ceil((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
  );
  const formatted = target.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  return { formatted, daysRemaining };
};

export const UpcomingExamsList: React.FC<UpcomingExamsListProps> = ({
  readinessScore = 0,
  selectedExam = 'JEE Main',
  selectedAcademy,
}) => {
  const base = Math.max(0, Math.min(100, readinessScore));
  const isAll = (selectedExam || '').trim().toLowerCase() === 'all exams';
  const activeConfig = getExamConfig(selectedExam);
  const activeSubjects = getSubjectsForAcademy(activeConfig, selectedAcademy)
    .slice(0, 3)
    .map((s) => s.label)
    .join(', ');

  const jee = getUpcomingExamDate(0, 24);
  const cds1 = getUpcomingExamDate(3, 13);
  const cds2 = getUpcomingExamDate(8, 14);
  const neet = getUpcomingExamDate(4, 4);
  const upsc = getUpcomingExamDate(4, 25);
  const gate = getUpcomingExamDate(1, 15);

  const exams: ExamItem[] = isAll
    ? [
        {
          id: 'jee',
          examName: `JEE Main ${jee.formatted.split(', ')[1]} Session 1`,
          subject: 'Physics, Chemistry & Mathematics',
          date: jee.formatted,
          daysRemaining: jee.daysRemaining,
          prep: base,
        },
        {
          id: 'cds',
          examName: `CDS ${cds1.formatted.split(', ')[1]}`,
          subject: 'English, General Knowledge & Maths',
          date: cds1.formatted,
          daysRemaining: cds1.daysRemaining,
          prep: base > 0 ? Math.max(0, base - 6) : 0,
        },
        {
          id: 'neet',
          examName: 'NEET UG',
          subject: 'Biology, Physics & Chemistry',
          date: neet.formatted,
          daysRemaining: neet.daysRemaining,
          prep: base > 0 ? Math.max(0, base - 10) : 0,
        },
        {
          id: 'upsc',
          examName: `UPSC CSE Prelims ${upsc.formatted.split(', ')[1]}`,
          subject: 'General Studies I & CSAT',
          date: upsc.formatted,
          daysRemaining: upsc.daysRemaining,
          prep: base > 0 ? Math.max(0, base - 14) : 0,
        },
      ]
    : activeConfig.id === 'cds'
    ? [
        {
          id: 'cds_1',
          examName: `CDS I (${selectedAcademy || 'IMA/INA/AFA'})`,
          subject: activeSubjects || 'English & General Knowledge',
          date: cds1.formatted,
          daysRemaining: cds1.daysRemaining,
          prep: base,
        },
        {
          id: 'cds_2',
          examName: `CDS II (${selectedAcademy || 'IMA/INA/AFA'})`,
          subject: activeSubjects || 'English & General Knowledge',
          date: cds2.formatted,
          daysRemaining: cds2.daysRemaining,
          prep: base > 0 ? Math.max(0, base - 8) : 0,
        },
        {
          id: 'cds_ssb',
          examName: 'SSB Interview Prep Cycle',
          subject: 'OIR, PPDT, Psychology & Interview',
          date: getUpcomingExamDate(6, 20).formatted,
          daysRemaining: getUpcomingExamDate(6, 20).daysRemaining,
          prep: base > 0 ? Math.max(0, base - 16) : 0,
        },
      ]
    : [
        {
          id: activeConfig.id,
          examName: `${activeConfig.name} ${
            activeConfig.id === 'gate'
              ? gate.formatted.split(', ')[1]
              : jee.formatted.split(', ')[1]
          }`,
          subject: activeSubjects || activeConfig.stageLabel || 'Core Syllabus Papers',
          date: (activeConfig.id === 'gate' ? gate : activeConfig.id === 'neet' ? neet : activeConfig.id === 'upsc' ? upsc : jee).formatted,
          daysRemaining: (activeConfig.id === 'gate' ? gate : activeConfig.id === 'neet' ? neet : activeConfig.id === 'upsc' ? upsc : jee).daysRemaining,
          prep: base,
        },
        ...activeConfig.papers.slice(0, 3).map((paper, idx) => {
          const d = getUpcomingExamDate((2 + idx * 2) % 12, 12 + idx * 4);
          return {
            id: paper.id,
            examName: `${activeConfig.shortName} · ${paper.shortLabel || paper.label}`,
            subject: (paper.topics || []).slice(0, 3).join(', ') || paper.label,
            date: d.formatted,
            daysRemaining: d.daysRemaining,
            prep: base > 0 ? Math.max(0, base - (idx + 1) * 5) : 0,
          };
        }),
      ];

  return (
    <div className="dash-surface rounded-2xl p-5 sm:p-6 space-y-5 flex flex-col h-full">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-white">Upcoming Exams</h3>
          <p className="text-xs text-zinc-400 mt-0.5">
            {isAll
              ? `${exams.length} scheduled · Readiness tracked automatically`
              : `${activeConfig.shortName} schedule · Readiness tracked automatically`}
          </p>
        </div>
      </div>

      <div className="divide-y divide-white/[0.06] flex-1">
        {exams.map((exam) => (
          <div key={exam.id} className="py-3.5 first:pt-0 last:pb-0 space-y-2">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-medium text-white truncate">{exam.examName}</p>
                <p className="text-xs text-zinc-500 truncate mt-0.5">
                  {exam.subject} · {exam.date}
                </p>
              </div>
              <span className="text-xs font-mono font-medium text-[#00d1ff] tabular-nums shrink-0">
                {exam.daysRemaining}d
              </span>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex-1 h-1 bg-white/[0.08] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#00d1ff] rounded-full transition-all duration-500"
                  style={{ width: `${exam.prep}%` }}
                />
              </div>
              <span className="text-[11px] font-mono text-zinc-400 tabular-nums w-8 text-right">
                {exam.prep}%
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
