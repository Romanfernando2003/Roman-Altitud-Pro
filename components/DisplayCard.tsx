
import React from 'react';

interface DisplayCardProps {
  label: string;
  value: string | number | null;
  unit?: string;
  icon: string;
  color?: string;
}

export const DisplayCard: React.FC<DisplayCardProps> = ({ label, value, unit, icon, color = "text-orange-500" }) => {
  return (
    <div className="glass p-4 rounded-2xl flex flex-col justify-between border-l-4 border-l-orange-500/50">
      <div className="flex items-center gap-2 mb-2">
        <i className={`${icon} ${color} text-sm`}></i>
        <span className="text-[10px] uppercase tracking-widest text-slate-400 font-bold">{label}</span>
      </div>
      <div className="flex items-baseline gap-1">
        <span className="text-2xl font-extrabold mono text-white">
          {value !== null ? value : '--'}
        </span>
        {unit && <span className="text-xs text-slate-500 font-medium">{unit}</span>}
      </div>
    </div>
  );
};
