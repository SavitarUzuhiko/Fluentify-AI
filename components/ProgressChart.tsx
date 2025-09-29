
import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { UserProgress } from '../types';
import { useLocalization } from '../hooks/useLocalization';
import { Language } from '../types';

interface ProgressChartProps {
  progress: UserProgress;
  userLanguage: Language;
}

export const ProgressChart: React.FC<ProgressChartProps> = ({ progress, userLanguage }) => {
    const {t} = useLocalization(userLanguage);

  const data = [
    { name: t('tasks.completed'), value: progress.tasksCompleted },
    { name: t('correct.answers'), value: progress.correctAnswers },
    { name: t('vocab.learned'), value: progress.vocabularyLearned },
  ];

  return (
    <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
        <h3 className="text-xl font-bold text-dark mb-4">{t('your.progress')}</h3>
        <div style={{ width: '100%', height: 300 }}>
            <ResponsiveContainer>
                <BarChart data={data} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis allowDecimals={false}/>
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="value" fill="#007BFF" name="Total"/>
                </BarChart>
            </ResponsiveContainer>
        </div>
    </div>
  );
};
