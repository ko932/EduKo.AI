import React, { useState, useEffect, useMemo } from 'react';
import { ChevronLeft, ChevronRight, CheckCircle2 } from 'lucide-react';
import {
  getExamConfig,
  getPapersForAcademy,
  getSubjectsForAcademy,
  normalizeExamId,
} from '../../constants/examRegistry';

interface TopicItem {
  id: string;
  title: string;
  subject: string;
  progress: number;
  stage: 'TO_LEARN' | 'IN_PROGRESS' | 'REVISION' | 'MASTERED';
}

interface LearningPipelineProps {
  selectedExam?: string;
  selectedAcademy?: string;
}

const DEFAULT_STAGE_CYCLE: { stage: TopicItem['stage']; progress: number }[] = [
  { stage: 'IN_PROGRESS', progress: 55 },
  { stage: 'TO_LEARN', progress: 20 },
  { stage: 'IN_PROGRESS', progress: 42 },
  { stage: 'REVISION', progress: 85 },
  { stage: 'MASTERED', progress: 100 },
  { stage: 'REVISION', progress: 78 },
  { stage: 'TO_LEARN', progress: 15 },
  { stage: 'MASTERED', progress: 100 },
];

function buildExamTopics(selectedExam: string, selectedAcademy?: string): TopicItem[] {
  const isAll = (selectedExam || '').trim().toLowerCase() === 'all exams';
  const config = getExamConfig(isAll ? 'JEE Main' : selectedExam);
  const papers = getPapersForAcademy(config, selectedAcademy);
  const subjects = getSubjectsForAcademy(config, selectedAcademy);

  const items: { title: string; subject: string }[] = [];
  const seen = new Set<string>();

  for (const paper of papers) {
    const label = (paper.shortLabel || paper.label || 'Core').toUpperCase();
    for (const topic of paper.topics || []) {
      const key = `${label}::${topic.toLowerCase()}`;
      if (!seen.has(key) && items.length < 8) {
        seen.add(key);
        items.push({ title: topic, subject: label });
      }
    }
  }

  // Fill remaining slots from subject list if needed (never leaks unrelated exams)
  if (items.length < 4) {
    for (const sub of subjects) {
      const label = sub.label.toUpperCase();
      if (!items.some((i) => i.subject === label) && items.length < 6) {
        items.push({ title: `${sub.label} Core Concepts`, subject: label });
      }
    }
  }

  // Safe fallback grounded in the exam name itself
  if (items.length === 0) {
    const label = (config.shortName || config.name || 'STUDY').toUpperCase();
    items.push(
      { title: `${config.name} Fundamentals`, subject: label },
      { title: `${config.name} Key Concepts`, subject: label },
      { title: `${config.name} Practice Drill`, subject: label },
      { title: `${config.name} Full Revision`, subject: label }
    );
  }

  return items.slice(0, 8).map((entry, idx) => {
    const preset = DEFAULT_STAGE_CYCLE[idx % DEFAULT_STAGE_CYCLE.length];
    return {
      id: `${config.id}_${idx}_${entry.title.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
      title: entry.title,
      subject: entry.subject,
      progress: preset.progress,
      stage: preset.stage,
    };
  });
}

export const LearningPipeline: React.FC<LearningPipelineProps> = ({
  selectedExam = 'JEE Main',
  selectedAcademy,
}) => {
  const examConfig = useMemo(
    () =>
      getExamConfig(
        (selectedExam || '').trim().toLowerCase() === 'all exams' ? 'JEE Main' : selectedExam
      ),
    [selectedExam]
  );

  const storageKey = useMemo(() => {
    const examId = normalizeExamId(selectedExam);
    const academyPart = (selectedAcademy || 'default').toLowerCase().replace(/[^a-z0-9]+/g, '_');
    return `eduko_pipeline_${examId}_${academyPart}`;
  }, [selectedExam, selectedAcademy]);

  const [topics, setTopics] = useState<TopicItem[]>(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
    return buildExamTopics(selectedExam, selectedAcademy);
  });

  // Reload exam-specific modules whenever selected exam or academy changes
  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setTopics(parsed);
          return;
        }
      }
    } catch {}
    setTopics(buildExamTopics(selectedExam, selectedAcademy));
  }, [storageKey, selectedExam, selectedAcademy]);

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(topics));
    } catch {}
  }, [storageKey, topics]);

  const stages: { key: TopicItem['stage']; label: string; color: string }[] = [
    { key: 'TO_LEARN', label: 'To Learn', color: 'text-zinc-400' },
    { key: 'IN_PROGRESS', label: 'In Progress', color: 'text-[#00d1ff]' },
    { key: 'REVISION', label: 'Revision', color: 'text-amber-300' },
    { key: 'MASTERED', label: 'Mastered', color: 'text-emerald-400' },
  ];

  const moveStage = (id: string, direction: 'left' | 'right') => {
    const stageOrder: TopicItem['stage'][] = ['TO_LEARN', 'IN_PROGRESS', 'REVISION', 'MASTERED'];
    const stageProgressMap: Record<TopicItem['stage'], number> = {
      TO_LEARN: 20,
      IN_PROGRESS: 55,
      REVISION: 85,
      MASTERED: 100,
    };
    setTopics((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t;
        const currentIndex = stageOrder.indexOf(t.stage);
        const nextIndex = direction === 'right' ? currentIndex + 1 : currentIndex - 1;
        if (nextIndex >= 0 && nextIndex < stageOrder.length) {
          const nextStage = stageOrder[nextIndex];
          return { ...t, stage: nextStage, progress: stageProgressMap[nextStage] };
        }
        return t;
      })
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-3 border-b border-white/[0.08]">
        <div>
          <h2 className="text-lg sm:text-xl font-bold tracking-tight text-white">
            Learning Pipeline
          </h2>
          <p className="text-xs sm:text-sm text-zinc-400 mt-0.5">
            Track active {examConfig.shortName}
            {selectedAcademy ? ` (${selectedAcademy})` : ''} chapters from first read to exam mastery
          </p>
        </div>

        <span className="text-xs text-zinc-500 tabular-nums">
          {topics.length} active modules
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {stages.map((stg) => {
          const colTopics = topics.filter((t) => t.stage === stg.key);
          return (
            <div key={stg.key} className="space-y-3">
              <div className="flex items-center justify-between px-1">
                <span className={`text-xs font-semibold ${stg.color}`}>{stg.label}</span>
                <span className="text-xs font-mono text-zinc-500 tabular-nums">
                  {colTopics.length}
                </span>
              </div>

              <div className="space-y-2.5 min-h-[160px]">
                {colTopics.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-white/[0.08] py-8 text-center">
                    <p className="text-xs text-zinc-600">No modules here</p>
                  </div>
                ) : (
                  colTopics.map((item) => (
                    <div
                      key={item.id}
                      className="dash-surface dash-surface-hover rounded-2xl p-4 space-y-3"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="text-[#00d1ff] font-medium truncate">{item.subject}</span>
                          <span className="font-mono text-zinc-400 tabular-nums shrink-0">
                            {item.progress}%
                          </span>
                        </div>
                        <h5 className="text-sm font-medium text-white leading-snug">{item.title}</h5>
                      </div>

                      <div className="h-1 bg-white/[0.08] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#00d1ff] rounded-full transition-all duration-300"
                          style={{ width: `${item.progress}%` }}
                        />
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-white/[0.06] text-zinc-500">
                        {stg.key !== 'TO_LEARN' ? (
                          <button
                            type="button"
                            onClick={() => moveStage(item.id, 'left')}
                            className="p-0.5 hover:text-white transition-colors cursor-pointer"
                            title="Move back"
                            aria-label="Move module back"
                          >
                            <ChevronLeft size={14} />
                          </button>
                        ) : (
                          <div />
                        )}

                        {stg.key !== 'MASTERED' ? (
                          <button
                            type="button"
                            onClick={() => moveStage(item.id, 'right')}
                            className="hover:text-[#00d1ff] transition-colors inline-flex items-center gap-0.5 text-xs font-medium cursor-pointer"
                            title="Advance stage"
                          >
                            <span>Advance</span>
                            <ChevronRight size={13} />
                          </button>
                        ) : (
                          <span className="text-xs font-medium text-emerald-400 inline-flex items-center gap-1">
                            <CheckCircle2 size={12} /> Complete
                          </span>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
