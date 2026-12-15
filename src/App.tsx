import React, { useEffect, useState } from 'react';
import { GoalSetupModal } from './components/GoalSetupModal';
import { TopNav } from './components/TopNav';
import { useProgress } from './store/useProgress';
import type { NavTab, PhysDataset, PracticeFilterState } from './types';
import { ExamsView } from './views/ExamsView';
import { FormulasView } from './views/FormulasView';
import { PracticeView } from './views/PracticeView';
import { RoadmapView, type OpenPracticeOptions } from './views/RoadmapView';

function tabFromHash(): NavTab {
  const h = window.location.hash.replace(/^#\/?/, '');
  if (h === 'practice' || h === 'exams' || h === 'formulas') return h;
  return 'roadmap';
}

const DEFAULT_FILTERS: PracticeFilterState = {
  chapterId: 'all',
  skillId: 'all',
  examType: 'all',
  examId: 'all',
  recency: 'all',
  sortOrder: 'recent',
  status: 'all',
  repeatsOnly: false,
  blindMode: false,
  openFoundation: false,
};

export default function App() {
  const [dataset, setDataset] = useState<PhysDataset | null>(null);
  const [loadErr, setLoadErr] = useState<string>('');
  const [activeTab, setActiveTab] = useState<NavTab>(tabFromHash);
  const [practiceFilters, setPracticeFilters] = useState<PracticeFilterState>(DEFAULT_FILTERS);
  const [goalModalOpen, setGoalModalOpen] = useState(false);

  const {
    state: progress,
    toggleTheme,
    saveProfile,
    dismissOnboarding,
    recordAnswer,
    setLastQuestionId,
    setDashboardTarget,
    markFoundationRead,
    setSkillStatus,
    setSkillNote,
    toggleBookmark,
    recordExamAttempt,
    exportProgressJson,
    importProgressJson,
    resetProgress,
  } = useProgress();

  const isFirstRun = !progress.profile?.onboarded;

  useEffect(() => {
    const base = import.meta.env.BASE_URL || '/';
    const url = `${base.endsWith('/') ? base : `${base}/`}data/phys103.json`;
    fetch(url)
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((json: PhysDataset) => setDataset(json))
      .catch((err) => setLoadErr(String(err)));
  }, []);

  useEffect(() => {
    const onHash = () => setActiveTab(tabFromHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const navigateTab = (tab: NavTab) => {
    setActiveTab(tab);
    window.location.hash = tab === 'roadmap' ? '' : `#/${tab}`;
  };

  const openPracticeWith = (partial: Partial<PracticeFilterState>, opts?: OpenPracticeOptions) => {
    setPracticeFilters({
      ...DEFAULT_FILTERS,
      ...partial,
      examType: opts?.examType ?? partial.examType ?? 'all',
      recency: opts?.recency ?? partial.recency ?? 'all',
      focusIds: opts?.focusIds ?? partial.focusIds,
      openFoundation: opts?.openFoundation ?? partial.openFoundation ?? false,
    });
    navigateTab('practice');
  };

  return (
    <div dir="rtl" className="min-h-screen bg-[#FAFAF9] dark:bg-[#0B0F14] text-slate-900 dark:text-slate-100">
      <TopNav
        activeTab={activeTab}
        onTabChange={navigateTab}
        learnerName={progress.profile?.name}
        onOpenGoalModal={() => setGoalModalOpen(true)}
        theme={progress.theme}
        onToggleTheme={toggleTheme}
        onExportJson={exportProgressJson}
        onImportJson={importProgressJson}
        onResetProgress={resetProgress}
      />

      <main className="max-w-5xl mx-auto px-3 sm:px-5 py-5">
        {loadErr ? (
          <div className="bg-white dark:bg-[#131920] border border-red-300 dark:border-red-800 rounded-md p-4 text-xs font-bold text-red-700 dark:text-red-400">
            تعذر تحميل البيانات ({loadErr})
          </div>
        ) : !dataset ? (
          <div className="bg-white dark:bg-[#131920] border border-slate-200 dark:border-slate-800 rounded-md p-6 text-xs font-bold text-slate-500">
            جاري التحميل...
          </div>
        ) : activeTab === 'roadmap' ? (
          <RoadmapView
            dataset={dataset}
            progress={progress}
            onOpenGoalModal={() => setGoalModalOpen(true)}
            onSetDashboardTarget={setDashboardTarget}
            onOpenSkill={(skillId, opts) => {
              const sk = dataset.skills.find((s) => s.id === skillId);
              openPracticeWith(
                {
                  chapterId: sk?.chapterId ?? 'all',
                  skillId,
                  examType: 'all',
                  recency: 'all',
                  sortOrder: 'priority',
                },
                opts
              );
            }}
            onOpenChapter={(chapterId, opts) =>
              openPracticeWith({ chapterId }, opts)
            }
            onResumeLast={() => openPracticeWith({})}
            onOpenWrongQueue={() => openPracticeWith({ status: 'wrong' })}
            onOpenBookmarkedQueue={() => openPracticeWith({ status: 'bookmarked' })}
          />
        ) : activeTab === 'practice' ? (
          <PracticeView
            dataset={dataset}
            progress={progress}
            filters={practiceFilters}
            onFiltersChange={setPracticeFilters}
            onRecordAnswer={recordAnswer}
            onSetLastVisited={setLastQuestionId}
            onToggleBookmark={toggleBookmark}
            onMarkFoundationRead={markFoundationRead}
            onSetSkillStatus={setSkillStatus}
            onSetSkillNote={setSkillNote}
            onOpenSettings={() => setGoalModalOpen(true)}
          />
        ) : activeTab === 'exams' ? (
          <ExamsView
            dataset={dataset}
            onRecordAttempt={recordExamAttempt}
            onReviewQuestions={(ids) => openPracticeWith({ focusIds: ids })}
          />
        ) : (
          <FormulasView dataset={dataset} />
        )}
      </main>

      <GoalSetupModal
        open={Boolean(dataset) && (goalModalOpen || isFirstRun)}
        initialProfile={progress.profile}
        recentFinalsCount={progress.recentFinalsCount ?? 8}
        finalExams={dataset ? dataset.exams.filter((e) => e.examType === 'final') : []}
        isFirstRun={isFirstRun && !goalModalOpen}
        onSave={(nextProfile, nextRecentCount) => {
          saveProfile(nextProfile, nextRecentCount);
          setGoalModalOpen(false);
        }}
        onClose={() => {
          if (isFirstRun) {
            dismissOnboarding();
          }
          setGoalModalOpen(false);
        }}
      />
    </div>
  );
}
