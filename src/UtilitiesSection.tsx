import React, { useState } from 'react';
import { UtilityBillRecord } from './types';

interface Props {
  records: UtilityBillRecord[];
  onChange: (updated: UtilityBillRecord[]) => void;
}

export default function UtilitiesSection({ records, onChange }: Props) {
  const [uType, setUType] = useState<'gas' | 'electricity' | 'water'>('electricity');
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [amount, setAmount] = useState('');

  const labels = { gas: '🔥 الغاز', electricity: '⚡ الكهرباء', water: '💧 المياه' };
  const filtered = records.filter(r => r.type === uType);

  const addBill = () => {
    if (!month || !amount) return;
    const rec: UtilityBillRecord = {
      id: Date.now().toString(),
      type: uType,
      month,
      amount: Number(amount) || 0,
      paidDate: new Date().toISOString().split('T')[0],
    };
    onChange([rec, ...records]);
    setAmount('');
  };

  return (
    <div className="space-y-3 text-xs">
      <div className="flex gap-2">
        {(['electricity', 'gas', 'water'] as const).map(t => (
          <button
            key={t}
            type="button"
            onClick={() => setUType(t)}
            className={'flex-1 py-2 rounded-lg font-bold border ' + (uType === t ? 'bg-amber-500 text-slate-950 border-amber-400' : 'bg-slate-950 text-slate-300 border-slate-800')}
          >
            {labels[t]}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-3 gap-2">
        <input type="month" value={month} onChange={e => setMonth(e.target.value)} className="p-2 rounded bg-slate-950 border border-slate-700" />
        <input type="text" inputMode="numeric" value={amount} onChange={e => setAmount(e.target.value)} placeholder="قيمة الفاتورة (ج.م)" className="p-2 rounded bg-slate-950 border border-slate-700" />
        <button type="button" onClick={addBill} className="bg-emerald-600 hover:bg-emerald-500 text-white rounded font-bold">+ تسجيل سداد</button>
      </div>
      <div className="max-h-44 overflow-y-auto space-y-1">
        {filtered.map(r => (
          <div key={r.id} className="flex justify-between items-center bg-slate-950 p-2 rounded border border-slate-800">
            <span>{labels[r.type]} — شهر <b>{r.month}</b>: <b className="text-emerald-400">{r.amount} ج.م</b></span>
            <div className="flex items-center gap-2">
              <span className="text-slate-400">{r.paidDate}</span>
              <button type="button" onClick={() => onChange(records.filter(x => x.id !== r.id))} className="text-red-400 hover:text-red-300">✕</button>
            </div>
          </div>
        ))}
        {filtered.length === 0 && <div className="text-center text-slate-500 py-6">لا توجد فواتير مسجلة في قسم {labels[uType]}.</div>}
      </div>
    </div>
  );
}
