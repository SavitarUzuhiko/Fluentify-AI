import React from 'react';
import { ChevronDownIcon } from './icons/ChevronDownIcon';

interface CustomSelectProps {
  value: string;
  onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  options: { key: string; value: string }[];
  id?: string;
}

export const CustomSelect: React.FC<CustomSelectProps> = ({ id, value, onChange, options }) => {
  return (
    <div className="relative">
      <select
        id={id}
        value={value}
        onChange={onChange}
        className="w-full p-3 border border-gray-300 rounded-md bg-white text-black focus:ring-2 focus:ring-primary appearance-none pr-10 cursor-pointer"
      >
        {options.map(opt => <option key={opt.key} value={opt.value} className="text-black">{opt.value}</option>)}
      </select>
      <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-gray-700">
        <ChevronDownIcon className="h-5 w-5" />
      </div>
    </div>
  );
};