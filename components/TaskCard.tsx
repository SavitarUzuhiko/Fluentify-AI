import React, { useState } from 'react';
import { Task, Language } from '../types';
import { checkTask } from '../services/geminiService';
import { useLocalization } from '../hooks/useLocalization';
import { Spinner } from './Spinner';
import { CheckIcon } from './icons/CheckIcon';
import { XIcon } from './icons/XIcon';

interface TaskCardProps {
  task: Task;
  onTaskUpdate: (updatedTask: Task) => void;
  targetLanguage: Language;
  userLanguage: Language;
}

export const TaskCard: React.FC<TaskCardProps> = ({ task, onTaskUpdate, targetLanguage, userLanguage }) => {
  const [userAnswer, setUserAnswer] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showFeedback, setShowFeedback] = useState(false);
  const { t } = useLocalization(userLanguage);

  const handleSubmit = async () => {
    if (!userAnswer.trim()) return;
    setIsLoading(true);
    try {
      const result = await checkTask(task, userAnswer, targetLanguage, userLanguage);
      const updatedTask: Task = {
        ...task,
        userAnswer,
        status: result.isCorrect ? 'correct' : 'incorrect',
        feedback: result.feedback,
      };
      onTaskUpdate(updatedTask);
      setShowFeedback(true);
    } catch (error) {
      console.error("Error checking task:", error);
      alert(t('error.api'));
    } finally {
      setIsLoading(false);
    }
  };

  const isCompleted = task.status === 'correct' || task.status === 'incorrect';

  const statusIndicator = {
    pending: <div className="h-4 w-4 rounded-full bg-gray-400"></div>,
    correct: <CheckIcon className="h-6 w-6 text-success" />,
    incorrect: <XIcon className="h-6 w-6 text-danger" />,
    completed: <div className="h-4 w-4 rounded-full bg-blue-400"></div>,
  }[task.status];


  return (
    <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200 transition-all hover:shadow-lg">
      <div className="flex justify-between items-start mb-4">
        <div>
          <h3 className="text-xl font-bold text-dark">{task.title}</h3>
          <p className="text-secondary">{task.description}</p>
        </div>
        <div className="flex items-center space-x-2">
            {isCompleted && task.status !== 'pending' && statusIndicator}
        </div>
      </div>

      <p className="text-lg text-dark mb-4">{task.question.replace('___', '______')}</p>
      
      {!isCompleted ? (
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={userAnswer}
            onChange={(e) => setUserAnswer(e.target.value)}
            className="flex-grow p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-primary focus:border-transparent transition-shadow"
            placeholder={t('your.answer')}
            disabled={isLoading}
          />
          <button
            onClick={handleSubmit}
            className="bg-primary text-white font-semibold px-6 py-2 rounded-md hover:bg-blue-600 transition-colors disabled:bg-gray-400 flex items-center justify-center"
            disabled={isLoading || !userAnswer.trim()}
          >
            {isLoading ? <Spinner size="sm" /> : t('submit')}
          </button>
        </div>
      ) : (
        <div className="p-4 rounded-md bg-opacity-10" style={{backgroundColor: task.status === 'correct' ? '#28a74520' : '#dc354520'}}>
            <p className="font-semibold" style={{color: task.status === 'correct' ? 'green' : 'red'}}>Your answer: <span className="font-normal">{task.userAnswer}</span></p>
            {task.status === 'incorrect' && <p className="font-semibold">Correct answer: <span className="font-normal">{task.correctAnswer}</span></p>}
        </div>
      )}

      {isCompleted && task.feedback && (
        <div className="mt-4">
          <button onClick={() => setShowFeedback(!showFeedback)} className="text-primary font-semibold">
            {showFeedback ? t('hide.feedback') : t('view.feedback')}
          </button>
          {showFeedback && (
            <div className="mt-2 p-4 bg-gray-100 rounded-md border border-gray-200">
              <p>{task.feedback}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};