import React, { useState, useEffect, useMemo, useCallback } from 'react';

import { CustomSelect } from './components/CustomSelect';
import { TaskCard } from './components/TaskCard';
import { ProgressChart } from './components/ProgressChart';
import { Spinner } from './components/Spinner';
import { DashboardIcon } from './components/icons/DashboardIcon';
import { RoadmapIcon } from './components/icons/RoadmapIcon';
import { DictionaryIcon } from './components/icons/DictionaryIcon';
import { SettingsIcon } from './components/icons/SettingsIcon';
import { CheckIcon } from './components/icons/CheckIcon';
import {
  generateRoadmap,
  translateRoadmap,
  generateTasks,
  generateVocabulary,
} from './services/geminiService';
import {
  Language,
  RoadmapStep,
  Task,
  VocabularyWord,
  UserProgress,
} from './types';
import { languageOptions, TASK_COUNT_OPTIONS } from './constants';
import { useLocalization } from './hooks/useLocalization';

type View = 'dashboard' | 'roadmap' | 'dictionary' | 'settings';

const App: React.FC = () => {
  const [userLanguage, setUserLanguage] = useState<Language>(Language.EN);
  const [targetLanguage, setTargetLanguage] = useState<Language>(Language.DE);
  const [taskCount, setTaskCount] = useState<number>(10);
  const [isStarted, setIsStarted] = useState(false);

  const [activeView, setActiveView] = useState<View>('dashboard');

  const [roadmap, setRoadmap] = useState<RoadmapStep[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [vocabulary, setVocabulary] = useState<VocabularyWord[]>([]);
  const [selectedRoadmapStepIndex, setSelectedRoadmapStepIndex] = useState<number | null>(null);

  const [loading, setLoading] = useState({
    roadmap: false,
    tasks: false,
    dictionary: false,
  });
  const [error, setError] = useState<string | null>(null);

  const { t } = useLocalization(userLanguage);

  const progress = useMemo<UserProgress>(() => {
    const tasksCompleted = tasks.filter(
      (task) => task.status === 'correct' || task.status === 'incorrect'
    ).length;
    const correctAnswers = tasks.filter(
      (task) => task.status === 'correct'
    ).length;
    const completedRoadmapSteps = roadmap.filter((step) => step.isCompleted).length;
    return {
      tasksCompleted,
      correctAnswers,
      vocabularyLearned: vocabulary.length,
      roadmapProgress: (completedRoadmapSteps / (roadmap.length || 1)) * 100,
    };
  }, [tasks, vocabulary, roadmap]);

  const fetchRoadmapAndVocab = useCallback(async (
    targetLang: Language,
    userLang: Language,
    count: number
  ) => {
    setLoading({ roadmap: true, tasks: false, dictionary: true });
    setError(null);
    setRoadmap([]);
    setTasks([]);
    setVocabulary([]);
    setSelectedRoadmapStepIndex(null);

    try {
      // Fetch both in parallel
      const [basicRoadmap, newVocab] = await Promise.all([
        generateRoadmap(targetLang, userLang),
        generateVocabulary(targetLang, userLang, count),
      ]);
      
      const translatedParts = await translateRoadmap(basicRoadmap, userLang);

      const fullRoadmap = basicRoadmap.map((step, index) => ({
        ...step,
        ...translatedParts[index],
        isCompleted: false,
      }));
      
      setRoadmap(fullRoadmap);
      setVocabulary(newVocab);
    } catch (e) {
      console.error(e);
      setError(t('error.api'));
    } finally {
      setLoading({ roadmap: false, tasks: false, dictionary: false });
    }
  }, [t]);

  const handleStartLearning = () => {
    fetchRoadmapAndVocab(targetLanguage, userLanguage, taskCount);
    setIsStarted(true);
    setActiveView('dashboard');
  };

  const handleGenerateTasks = useCallback(
    async (stepIndex: number) => {
      if (roadmap[stepIndex]) {
        setSelectedRoadmapStepIndex(stepIndex);
        setLoading((prev) => ({ ...prev, tasks: true }));
        setError(null);
        setTasks([]);
        setActiveView('dashboard'); // Navigate immediately
        try {
          const newTasks = await generateTasks(
            targetLanguage,
            userLanguage,
            taskCount,
            roadmap[stepIndex]
          );
          setTasks(
            newTasks.map((task) => ({
              ...task,
              id: crypto.randomUUID(),
              userAnswer: '',
              status: 'pending',
              feedback: '',
            }))
          );
        } catch (e) {
          console.error(e);
          setError(t('error.api'));
        } finally {
          setLoading((prev) => ({ ...prev, tasks: false }));
        }
      }
    },
    [roadmap, targetLanguage, userLanguage, taskCount, t]
  );
  
  const handleTaskUpdate = (updatedTask: Task) => {
    setTasks((prevTasks) =>
      prevTasks.map((t) => (t.id === updatedTask.id ? updatedTask : t))
    );
  };

  useEffect(() => {
      const allTasksDone = tasks.length > 0 && tasks.every(t => t.status === 'correct' || t.status === 'incorrect');
      if (allTasksDone && selectedRoadmapStepIndex !== null) {
          const correctCount = tasks.filter(t => t.status === 'correct').length;
          // Mark step as complete if >50% correct
          if ((correctCount / tasks.length) > 0.5) {
              setRoadmap(prev => prev.map((step, index) => index === selectedRoadmapStepIndex ? {...step, isCompleted: true} : step));
          }
      }
  }, [tasks, selectedRoadmapStepIndex]);


  const renderView = () => {
    if (loading.roadmap) {
        return <div className="flex flex-col items-center justify-center h-full gap-4"><Spinner size="lg" /><p className="text-lg text-secondary">{t('loading.roadmap')}</p></div>;
    }

    if (error) {
        return <div className="text-center text-danger p-4 bg-red-100 rounded-md">{error}</div>;
    }
    
    switch (activeView) {
      case 'dashboard':
        return (
          <div>
            <h2 className="text-2xl font-bold text-dark mb-6">{t('dashboard')}</h2>
            <ProgressChart progress={progress} userLanguage={userLanguage} />
            <div className="mt-8">
              <h3 className="text-xl font-bold text-dark mb-4">{t('daily.tasks')}</h3>
              {loading.tasks ? (
                  <div className="flex flex-col items-center justify-center h-48 gap-4"><Spinner /><p className="text-secondary">{t('loading.tasks')}</p></div>
              ) : tasks.length > 0 ? (
                <div className="space-y-4">
                  {tasks.map((task) => (
                    <TaskCard
                      key={task.id}
                      task={task}
                      onTaskUpdate={handleTaskUpdate}
                      targetLanguage={targetLanguage}
                      userLanguage={userLanguage}
                    />
                  ))}
                </div>
              ) : (
                <div className="text-center p-8 bg-gray-50 rounded-lg border">
                    <p className="text-secondary">{t('no.tasks')}</p>
                </div>
              )}
            </div>
          </div>
        );
      case 'roadmap':
        return (
          <div>
            <h2 className="text-2xl font-bold text-dark mb-6">{t('learning.roadmap')}</h2>
            <div className="space-y-4">
              {roadmap.map((step, index) => (
                <div key={index} className={`p-4 rounded-lg border ${selectedRoadmapStepIndex === index ? 'border-primary bg-blue-50' : 'bg-white'}`}>
                    <div className="flex justify-between items-center">
                        <div>
                            <h3 className="text-lg font-semibold text-dark flex items-center gap-2">
                                {step.isCompleted && <CheckIcon className="h-5 w-5 text-green-500" />}
                                {t('step')} {index + 1}: {step.translatedTitle}
                            </h3>
                            <p className="text-secondary">{step.translatedDescription}</p>
                        </div>
                        <button
                            onClick={() => handleGenerateTasks(index)}
                            className="bg-primary text-white font-semibold px-4 py-2 rounded-md hover:bg-blue-600 transition-colors text-sm"
                            disabled={loading.tasks}
                        >
                            {t('test.your.knowledge')}
                        </button>
                    </div>
                </div>
              ))}
            </div>
          </div>
        );
      case 'dictionary':
          return (
              <div>
                  <h2 className="text-2xl font-bold text-dark mb-6">{t('daily.vocabulary')}</h2>
                  {loading.dictionary ? (
                      <div className="flex flex-col items-center justify-center h-48 gap-4"><Spinner /><p className="text-secondary">{t('loading.dictionary')}</p></div>
                  ) : (
                    <div className="bg-white p-4 rounded-lg shadow-md border border-gray-200">
                        <table className="w-full text-left">
                            <thead>
                                <tr className="border-b">
                                    <th className="p-3 font-semibold text-dark">{t('word')} ({targetLanguage})</th>
                                    <th className="p-3 font-semibold text-dark">{t('translation')} ({userLanguage})</th>
                                    <th className="p-3 font-semibold text-dark">{t('pronunciation')}</th>
                                </tr>
                            </thead>
                            <tbody>
                                {vocabulary.map((v, i) => (
                                    <tr key={i} className="border-b last:border-0 hover:bg-gray-50">
                                        <td className="p-3">{v.word}</td>
                                        <td className="p-3">{v.translation}</td>
                                        <td className="p-3 text-secondary italic">{v.pronunciation}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                  )}
              </div>
          )
      case 'settings':
          return (
            <div>
              <h2 className="text-2xl font-bold text-dark mb-6">{t('settings')}</h2>
              <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200 space-y-4">
                <div>
                  <label htmlFor="user-lang" className="block text-sm font-medium text-secondary mb-1">{t('user.language')}</label>
                  <CustomSelect
                      id="user-lang"
                      value={userLanguage}
                      onChange={(e) => setUserLanguage(e.target.value as Language)}
                      options={languageOptions}
                  />
                </div>
                <div>
                  <label htmlFor="target-lang" className="block text-sm font-medium text-secondary mb-1">{t('target.language')}</label>
                  <CustomSelect
                      id="target-lang"
                      value={targetLanguage}
                      onChange={(e) => setTargetLanguage(e.target.value as Language)}
                      options={languageOptions}
                  />
                </div>
                <div>
                  <label htmlFor="task-count" className="block text-sm font-medium text-secondary mb-1">{t('tasks.count')}</label>
                  <CustomSelect
                      id="task-count"
                      value={String(taskCount)}
                      onChange={(e) => setTaskCount(Number(e.target.value))}
                      options={TASK_COUNT_OPTIONS.map(n => ({key: String(n), value: String(n)}))}
                  />
                </div>
                <button
                    onClick={handleStartLearning}
                    className="w-full bg-primary text-white font-bold py-3 px-4 rounded-md hover:bg-blue-600 transition-colors"
                >
                    {t('save.settings')}
                </button>
              </div>
            </div>
          )
      default:
        return null;
    }
  };
  
  const NavItem: React.FC<{ view: View; label: string; icon: React.ReactNode; currentView: View; setView: (view: View) => void }> = ({ view, label, icon, currentView, setView }) => (
      <button onClick={() => setView(view)} className={`flex items-center space-x-3 p-3 rounded-lg w-full text-left transition-colors ${currentView === view ? 'bg-primary text-white' : 'hover:bg-gray-200 text-dark'}`}>
          {icon}
          <span>{label}</span>
      </button>
  );

  if (!isStarted) {
      return (
          <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
              <div className="w-full max-w-md mx-auto bg-white p-8 rounded-xl shadow-lg">
                  <h1 className="text-3xl font-bold text-dark text-center">{t('app.title')}</h1>
                  <p className="text-secondary text-center mb-8">{t('app.tagline')}</p>
                  <div className="space-y-4">
                      <div>
                          <label htmlFor="user-lang" className="block text-sm font-medium text-secondary mb-1">{t('user.language')}</label>
                          <CustomSelect
                              id="user-lang"
                              value={userLanguage}
                              onChange={(e) => setUserLanguage(e.target.value as Language)}
                              options={languageOptions}
                          />
                      </div>
                      <div>
                          <label htmlFor="target-lang" className="block text-sm font-medium text-secondary mb-1">{t('target.language')}</label>
                          <CustomSelect
                              id="target-lang"
                              value={targetLanguage}
                              onChange={(e) => setTargetLanguage(e.target.value as Language)}
                              options={languageOptions}
                          />
                      </div>
                      <div>
                          <label htmlFor="task-count" className="block text-sm font-medium text-secondary mb-1">{t('tasks.count')}</label>
                          <CustomSelect
                              id="task-count"
                              value={String(taskCount)}
                              onChange={(e) => setTaskCount(Number(e.target.value))}
                              options={TASK_COUNT_OPTIONS.map(n => ({key: String(n), value: String(n)}))}
                          />
                      </div>
                  </div>
                  <button
                      onClick={handleStartLearning}
                      className="w-full mt-8 bg-primary text-white font-bold py-3 px-4 rounded-md hover:bg-blue-600 transition-colors disabled:bg-gray-400"
                      disabled={loading.roadmap || loading.dictionary}
                  >
                      {loading.roadmap || loading.dictionary ? <Spinner size="sm"/> : t('start.learning')}
                  </button>
              </div>
          </div>
      )
  }

  return (
    <div className="flex h-screen bg-gray-100 font-sans">
        <aside className="w-64 bg-white p-4 border-r border-gray-200 flex flex-col">
            <div className="text-2xl font-bold text-primary mb-8">{t('app.title')}</div>
            <nav className="flex flex-col space-y-2">
                <NavItem view="dashboard" label={t('dashboard')} icon={<DashboardIcon className="h-5 w-5" />} currentView={activeView} setView={setActiveView} />
                <NavItem view="roadmap" label={t('roadmap')} icon={<RoadmapIcon className="h-5 w-5" />} currentView={activeView} setView={setActiveView} />
                <NavItem view="dictionary" label={t('dictionary')} icon={<DictionaryIcon className="h-5 w-5" />} currentView={activeView} setView={setActiveView} />
            </nav>
            <div className="mt-auto">
                <NavItem view="settings" label={t('settings')} icon={<SettingsIcon className="h-5 w-5" />} currentView={activeView} setView={setActiveView} />
            </div>
        </aside>

        <main className="flex-1 p-8 overflow-y-auto">
            {renderView()}
        </main>
    </div>
  );
};

export default App;