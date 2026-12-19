import React, { useState, useRef } from 'react';
import { UtilityBillRecord } from './types';

interface Props {
  records: UtilityBillRecord[];
  onChange: (updated: UtilityBillRecord[]) => void;
}

const toEnDigits = (s: string) =>
  s
    .replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[۰-۹]/g, d => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)));

const getTodayLocal = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const openDatePicker = (el: HTMLInputElement | null) => {
  if (!el) return;
  try {
    el.focus();
    (el as HTMLInputElement & { showPicker?: () => void }).showPicker?.();
  } catch {
    // Fallback to native input tap
  }
};

export default function UtilitiesSection({ records, onChange }: Props) {
  const [uType, setUType] = useState<'gas' | 'electricity' | 'water'>('electricity');
  const [month, setMonth] = useState(getTodayLocal().slice(0, 7));
  const [amount, setAmount] = useState('');
  const [showDateModal, setShowDateModal] = useState(false);
  const [paidDate, setPaidDate] = useState(getTodayLocal());
  const dateInputRef = useRef<HTMLInputElement>(null);

  const labels = { gas: '🔥 الغاز', electricity: '⚡ الكهرباء', water: '💧 المياه' };
  const filtered = records.filter(r => r.type === uType);

  const openBillCalendar = () => {
    const num = Number(toEnDigits(amount)) || 0;
    if (!month || num <= 0) {
      alert('يُرجى اختيار الشهر وإدخال قيمة الفاتورة أولاً.');
      return;
    }
    setPaidDate(getTodayLocal());
    setShowDateModal(true);
    setTimeout(() => openDatePicker(dateInputRef.current), 60);
  };

  const confirmAddBill = () => {
    const num = Number(toEnDigits(amount)) || 0;
    if (!month || num <= 0 || !paidDate) return;
    const rec: UtilityBillRecord = {
      id: Date.now().toString(),
      type: uType,
      month,
      amount: num,
      paidDate,
    };
    onChange([rec, ...records]);
    setAmount('');
    setShowDateModal(false);
  };

  return (
    <div className="space-y-3 text-xs">
      <div className="flex gap-2">
        {(['electricity', 'gas', 'water'] as const).map(t => (
          <button
            key={t}
            type="button"
            onClick={() => setUType(t)}
            className={
              'flex-1 py-2 rounded-lg font-bold border ' +
              (uType === t
                ? 'bg-amber-500 text-slate-950 border-amber-400'
                : 'bg-slate-950 text-slate-300 border-slate-800')
            }
          >
            {labels[t]}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-2">
        <input
          type="month"
          value={month}
          onChange={e => setMonth(e.target.value)}
          className="p-2 rounded bg-slate-950 border border-slate-700 [color-scheme:dark]"
        />
        <input
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          value={amount}
          onChange={e => setAmount(toEnDigits(e.target.value))}
          placeholder="قيمة الفاتورة (ج.م)"
          className="p-2 rounded bg-slate-950 border border-slate-700"
        />
        <button
          type="button"
          onClick={openBillCalendar}
          className="bg-emerald-600 hover:bg-emerald-500 text-white rounded font-bold"
        >
          + تسجيل سداد
        </button>
      </div>

      {showDateModal && (
        <div className="bg-slate-950 border border-emerald-500/60 rounded-xl p-3 space-y-2.5">
          <div className="font-bold text-emerald-400">
            📅 تحديد تاريخ سداد {labels[uType]} — شهر {month} ({Number(toEnDigits(amount)) || 0} ج.م)
          </div>
          <div className="flex gap-2">
            <input
              ref={dateInputRef}
              type="date"
              value={paidDate}
              onClick={e => openDatePicker(e.currentTarget)}
              onChange={e => setPaidDate(e.target.value)}
              className="flex-1 p-2 rounded bg-slate-900 border border-slate-600 text-slate-100 [color-scheme:dark]"
            />
            <button
              type="button"
              onClick={() => openDatePicker(dateInputRef.current)}
              className="px-3 py-2 rounded bg-slate-800 hover:bg-slate-700 text-amber-300 font-bold"
            >
              📅 التقويم
            </button>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowDateModal(false)}
              className="px-3 py-1.5 rounded bg-slate-800 text-slate-300"
            >
              إلغاء
            </button>
            <button
              type="button"
              onClick={confirmAddBill}
              className="px-4 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-bold"
            >
              ✅ تأكيد السداد
            </button>
          </div>
        </div>
      )}

      <div className="max-h-44 overflow-y-auto space-y-1">
        {filtered.map(r => (
          <div
            key={r.id}
            className="flex justify-between items-center bg-slate-950 p-2 rounded border border-slate-800"
          >
            <span>
              {labels[r.type]} — شهر <b>{r.month}</b>:{' '}
              <b className="text-emerald-400">{r.amount} ج.م</b>
            </span>
            <div className="flex items-center gap-2">
              <span className="text-slate-400">{r.paidDate}</span>
              <button
                type="button"
                onClick={() => onChange(records.filter(x => x.id !== r.id))}
                className="text-red-400 hover:text-red-300"
              >
                ✕
              </button>
            </div>
          </div>
        ))}
        {filtered.length === 0 && (
          <div className="text-center text-slate-500 py-6">
            لا توجد فواتير مسجلة في قسم {labels[uType]}.
          </div>
        )}
      </div>
    </div>
  );
}
