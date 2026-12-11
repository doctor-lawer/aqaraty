import React from 'react';
import { TenantUnit } from './types';

interface Props {
  units: TenantUnit[];
  daysLeft: (end: string) => number;
  onSelect: (u: TenantUnit) => void;
}

export default function UnitsGrid({ units, daysLeft, onSelect }: Props) {
  if (units.length === 0) {
    return <div className="text-center text-slate-500 py-14 text-sm">لا توجد وحدات مطابقة. اضغط «+ شقة» أو «+ محل» في الأعلى.</div>;
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
      {units.map(u => {
        const d = daysLeft(u.contractEnd);
        const warn = u.isOccupied && d <= 90;
        const cardStyle = !u.isOccupied
          ? 'bg-slate-900/60 border-sky-500/40'
          : warn
          ? 'bg-amber-950/20 border-amber-400'
          : 'bg-slate-900 border-emerald-500/40';
        const badgeStyle = !u.isOccupied
          ? 'bg-sky-500/20 text-sky-300'
          : warn
          ? 'bg-amber-500 text-slate-950'
          : 'bg-emerald-500/20 text-emerald-300';

        return (
          <div key={u.id} onClick={() => onSelect(u)} className={'cursor-pointer p-4 rounded-2xl border transition ' + cardStyle}>
            <div className="flex justify-between items-start">
              <div>
                <div className="text-[11px] text-slate-400">{u.propertyName} • {u.floor}</div>
                <div className="font-bold text-base">{u.unitType === 'shop' ? '🏪 محل' : '🏠 شقة'} {u.unitNumber}</div>
              </div>
              <span className={'px-2 py-0.5 rounded-full text-[11px] font-bold ' + badgeStyle}>
                {!u.isOccupied ? 'شاغرة' : warn ? 'متبقي ' + d + ' يوم' : 'مؤجرة'}
              </span>
            </div>
            {u.isOccupied ? (
              <div className="mt-2 pt-2 border-t border-slate-800 text-xs space-y-1">
                <div>المستأجر: <b className="text-amber-300">{u.tenantName}</b></div>
                <div>الإيجار: <b>{u.monthlyRent} ج.م</b> • التأمين: <b>{u.depositAmount} ج.م</b></div>
                <div>نهاية العقد: <b>{u.contractEnd}</b></div>
              </div>
            ) : (
              <div className="mt-3 text-xs text-slate-500">اضغط لتسكين مستأجر</div>
            )}
          </div>
        );
      })}
    </div>
  );
}
