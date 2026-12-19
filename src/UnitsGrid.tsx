import React from 'react';
import { TenantUnit } from './types';

interface Props {
  units: TenantUnit[];
  daysLeft: (end: string) => number;
  isRentOverdue: (u: TenantUnit) => boolean;
  onSelect: (u: TenantUnit) => void;
}

export default function UnitsGrid({ units, daysLeft, isRentOverdue, onSelect }: Props) {
  if (units.length === 0) {
    return (
      <div className="text-center text-slate-500 py-14 text-sm">
        لا توجد وحدات مطابقة. اضغط «+ شقة» أو «+ محل» في الأعلى.
      </div>
    );
  }

  const openWa = (e: React.MouseEvent, u: TenantUnit, raw: string) => {
    e.stopPropagation();
    let digits = raw
      .replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
      .replace(/[۰-۹]/g, d => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
      .replace(/\D/g, '');
    if (digits.startsWith('01')) digits = '2' + digits;
    else if (digits.startsWith('00')) digits = digits.slice(2);
    const msg =
      'السلام عليكم أستاذ/ ' +
      (u.tenantName || 'الفاضل') +
      '، تذكير من إدارة العقارات بخصوص ' +
      u.propertyName +
      ' (' +
      (u.unitType === 'shop' ? 'محل' : 'شقة') +
      ' ' +
      u.unitNumber +
      ') — الإيجار: ' +
      u.monthlyRent +
      ' ج.م.';
    window.open(
      'https://wa.me/' + digits + '?text=' + encodeURIComponent(msg),
      '_blank',
      'noopener,noreferrer'
    );
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
      {units.map(u => {
        const d = daysLeft(u.contractEnd);
        const warn = u.isOccupied && d <= 90;
        const overdue = isRentOverdue(u);
        const mainPhone = (u.phones && u.phones[0]) || u.phone || '';
        const cardStyle = !u.isOccupied
          ? 'bg-slate-900/60 border-sky-500/40'
          : overdue
            ? 'bg-red-950/60 border-red-500 shadow-red-950/40'
            : warn
              ? 'bg-amber-950/25 border-amber-400'
              : 'bg-slate-900 border-emerald-500/40';
        const badgeStyle = !u.isOccupied
          ? 'bg-sky-500/20 text-sky-300'
          : overdue
            ? 'bg-red-600 text-white'
            : warn
              ? 'bg-amber-500 text-slate-950'
              : 'bg-emerald-500/20 text-emerald-300';

        return (
          <div
            key={u.id}
            onClick={() => onSelect(u)}
            className={'cursor-pointer p-4 rounded-2xl border transition shadow-md ' + cardStyle}
          >
            <div className="flex justify-between items-start">
              <div>
                <div className="text-[11px] text-slate-300">
                  {u.propertyName} • {u.floor}
                </div>
                <div className="font-bold text-base text-white">
                  {u.unitType === 'shop' ? '🏪 محل' : '🏠 شقة'} {u.unitNumber}
                </div>
              </div>
              <span className={'px-2 py-0.5 rounded-full text-[11px] font-bold ' + badgeStyle}>
                {!u.isOccupied
                  ? 'شاغرة'
                  : overdue
                    ? 'متأخر في السداد'
                    : warn
                      ? 'متبقي ' + d + ' يوم'
                      : 'ملتزم بالسداد'}
              </span>
            </div>
            {u.isOccupied ? (
              <div className="mt-2 pt-2 border-t border-slate-700/60 text-xs space-y-1 text-slate-100">
                <div>
                  المستأجر:{' '}
                  <b className={overdue ? 'text-red-200' : 'text-amber-300'}>
                    {u.tenantName}
                  </b>
                </div>
                <div>
                  الإيجار: <b>{u.monthlyRent} ج.م</b> • التأمين:{' '}
                  <b>{u.depositAmount} ج.م</b>
                </div>
                <div>
                  نهاية العقد: <b>{u.contractEnd}</b>
                </div>
                {mainPhone && (
                  <div
                    className="flex items-center justify-between pt-2 mt-1 border-t border-slate-800/80"
                    onClick={e => e.stopPropagation()}
                  >
                    <span className="text-[11px] text-slate-300" dir="ltr">
                      {mainPhone}{' '}
                      {(u.phones?.length || 0) > 1
                        ? '(+' + (u.phones!.length - 1) + ')'
                        : ''}
                    </span>
                    <div className="flex gap-1.5">
                      <a
                        href={'tel:' + mainPhone.replace(/\s+/g, '')}
                        className="px-2 py-0.5 rounded bg-sky-600 text-white text-[11px] font-bold"
                      >
                        📞 اتصال
                      </a>
                      <button
                        type="button"
                        onClick={e => openWa(e, u, mainPhone)}
                        className="px-2 py-0.5 rounded bg-emerald-600 text-white text-[11px] font-bold"
                      >
                        💬 واتساب
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="mt-3 text-xs text-slate-400">اضغط لتسكين مستأجر</div>
            )}
          </div>
        );
      })}
    </div>
  );
}
