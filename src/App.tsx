import React, { useState, useEffect } from 'react';
import { TenantUnit } from './types';
import TenantProfileModal from './TenantProfileModal';

export default function App() {
  const [units, setUnits] = useState<TenantUnit[]>(() => {
    try { return JSON.parse(localStorage.getItem('aqaraty_v1') || '[]'); } catch { return []; }
  });
  const [sel, setSel] = useState<TenantUnit | null>(null);
  const [prop, setProp] = useState('الكل');
  const [q, setQ] = useState('');

  useEffect(() => { localStorage.setItem('aqaraty_v1', JSON.stringify(units)); }, [units]);

  const daysLeft = (end: string) => end ? Math.ceil((new Date(end).getTime() - Date.now()) / 86400000) : 999;
  const expiring = units.filter(u => u.isOccupied && daysLeft(u.contractEnd) <= 90);
  const income = units.filter(u => u.isOccupied).reduce((s, u) => s + (u.monthlyRent || 0), 0);
  const maint = units.reduce((s, u) => s + u.maintenances.reduce((a, m) => a + m.cost, 0), 0);
  const props = ['الكل', ...Array.from(new Set(units.map(u => u.propertyName)))];

  const addUnit = () => {
    const u: TenantUnit = { id: Date.now().toString(), propertyName: 'العقار الرئيسي', unitNumber: String(units.length + 101), floor: 'الأول', isOccupied: false, tenantName: '', nationalId: '', phone: '', contractStart: '', contractEnd: '', monthlyRent: 0, depositAmount: 0, dueDay: 1, payments: [], maintenances: [] };
    setUnits([u, ...units]); setSel(u);
  };

  const backup = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(units)], { type: 'application/json' }));
    a.download = `aqaraty-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
  };

  const restore = (f?: File) => {
    if (!f) return;
    const r = new FileReader();
    r.onload = () => { try { const d = JSON.parse(r.result as string); if (Array.isArray(d)) setUnits(d); } catch {} };
    r.readAsText(f);
  };

  const visible = units.filter(u => (prop === 'الكل' || u.propertyName === prop) && (u.tenantName.includes(q) || u.unitNumber.includes(q)));

  return (
    <div dir="rtl" className="min-h-screen bg-slate-950 text-slate-100 font-sans pb-10">
      <header className="bg-gradient-to-l from-emerald-950 via-slate-900 to-slate-950 border-b border-amber-500/30 p-4 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto flex flex-wrap justify-between items-center gap-2">
          <div>
            <h1 className="text-lg font-bold text-amber-400">🏢 إدارة عقاراتي — نظام الوحدات الفندقية</h1>
            <p className="text-xs text-emerald-300/80">إدارة المستأجرين • العقود • التنبيهات • الصيانة</p>
          </div>
          <div className="flex gap-2">
            <button onClick={backup} className="px-3 py-1.5 rounded-lg bg-slate-800 text-xs">⬇️ نسخ احتياطي</button>
            <label className="px-3 py-1.5 rounded-lg bg-slate-800 text-xs cursor-pointer">⬆️ استعادة<input type="file" accept=".json" onChange={e => restore(e.target.files?.[0])} className="hidden" /></label>
            <button onClick={addUnit} className="px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 font-bold text-xs">+ إضافة شقة</button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto p-4 space-y-4">
        {expiring.length > 0 && (
          <div className="bg-amber-500/15 border border-amber-400 rounded-xl p-3 space-y-2">
            <div className="font-bold text-amber-400 text-xs">🔔 تنبيه متكرر: عقود تنتهي خلال 3 شهور أو أقل ({expiring.length})</div>
            <div className="flex flex-wrap gap-2">
              {expiring.map(u => <button key={u.id} onClick={() => setSel(u)} className="px-2.5 py-1 rounded bg-slate-950 border border-amber-500/40 text-xs">{u.propertyName} شقة {u.unitNumber} ({u.tenantName}) — متبقي {daysLeft(u.contractEnd)} يوم</button>)}
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-center">
          <div className="bg-slate-900 p-3 rounded-xl border border-slate-800"><div className="text-xs text-slate-400">الوحدات</div><div className="text-xl font-bold">{units.length}</div></div>
          <div className="bg-slate-900 p-3 rounded-xl border border-slate-800"><div className="text-xs text-slate-400">الإيجار الشهري</div><div className="text-xl font-bold text-emerald-400">{income.toLocaleString()} ج.م</div></div>
          <div className="bg-slate-900 p-3 rounded-xl border border-slate-800"><div className="text-xs text-slate-400">الصيانة</div><div className="text-xl font-bold text-red-400">{maint.toLocaleString()} ج.م</div></div>
          <div className="bg-slate-900 p-3 rounded-xl border border-slate-800"><div className="text-xs text-slate-400">تنتهي قريباً</div><div className="text-xl font-bold text-amber-400">{expiring.length}</div></div>
        </div>

        <div className="flex flex-wrap justify-between gap-2 bg-slate-900 p-2.5 rounded-xl">
          <div className="flex flex-wrap gap-1">{props.map(p => <button key={p} onClick={() => setProp(p)} className={`px-3 py-1 rounded-lg text-xs font-bold ${prop === p ? 'bg-emerald-600' : 'bg-slate-950 text-slate-400'}`}>{p}</button>)}</div>
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="🔍 بحث..." className="px-3 py-1 rounded-lg bg-slate-950 border border-slate-700 text-xs" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {visible.map(u => {
            const d = daysLeft(u.contractEnd);
            const warn = u.isOccupied && d <= 90;
            return (
              <div key={u.id} onClick={() => setSel(u)} className={`cursor-pointer p-4 rounded-2xl border transition ${!u.isOccupied ? 'bg-slate-900/60 border-sky-500/40' : warn ? 'bg-amber-950/20 border-amber-400' : 'bg-slate-900 border-emerald-500/40'}`}>
                <div className="flex justify-between items-start">
                  <div><div className="text-[11px] text-slate-400">{u.propertyName} • دور {u.floor}</div><div className="font-bold text-base">شقة {u.unitNumber}</div></div>
                  <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${!u.isOccupied ? 'bg-sky-500/20 text-sky-300' : warn ? 'bg-amber-500 text-slate-950' : 'bg-emerald-500/20 text-emerald-300'}`}>{!u.isOccupied ? 'شاغرة' : warn ? `متبقي ${d} يوم` : 'مؤجرة'}</span>
                </div>
                {u.isOccupied ? <div className="mt-2 pt-2 border-t border-slate-800 text-xs space-y-1"><div>المستأجر: <b className="text-amber-300">{u.tenantName}</b></div><div>الإيجار: <b>{u.monthlyRent} ج.م</b> (يوم {u.dueDay})</div><div>نهاية العقد: <b>{u.contractEnd}</b></div></div> : <div className="mt-3 text-xs text-slate-500">اضغط لتسكين مستأجر</div>}
              </div>
            );
          })}
        </div>
        {units.length === 0 && <div className="text-center text-slate-500 py-16 text-sm">اضغط «+ إضافة شقة» في الأعلى للبدء في إضافة عقاراتك ووحداتك.</div>}
      </main>

      {sel && <TenantProfileModal unit={sel} onClose={() => setSel(null)} onSave={u => { setUnits(units.map(x => x.id === u.id ? u : x)); setSel(null); }} onDelete={id => { setUnits(units.filter(x => x.id !== id)); setSel(null); }} />}
    </div>
  );
}
