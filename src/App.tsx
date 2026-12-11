import React, { useState, useEffect } from 'react';
import { TenantUnit, MaintenanceRecord } from './types';
import TenantProfileModal from './TenantProfileModal';
import UnitsGrid from './UnitsGrid';

export default function App() {
  const [units, setUnits] = useState<TenantUnit[]>(() => {
    try { return JSON.parse(localStorage.getItem('aqaraty_v1') || '[]'); } catch { return []; }
  });
  const [bMaint, setBMaint] = useState<MaintenanceRecord[]>(() => {
    try { return JSON.parse(localStorage.getItem('aqaraty_bmaint') || '[]'); } catch { return []; }
  });
  const [sel, setSel] = useState<TenantUnit | null>(null);
  const [prop, setProp] = useState('الكل');
  const [q, setQ] = useState('');
  const [showBM, setShowBM] = useState(false);
  const [bmProp, setBmProp] = useState('العقار الرئيسي');
  const [bmTitle, setBmTitle] = useState('');
  const [bmCost, setBmCost] = useState('');

  useEffect(() => { localStorage.setItem('aqaraty_v1', JSON.stringify(units)); }, [units]);
  useEffect(() => { localStorage.setItem('aqaraty_bmaint', JSON.stringify(bMaint)); }, [bMaint]);

  const now = new Date();
  const curMonth = now.toISOString().slice(0, 7);
  const isRentOverdue = (u: TenantUnit) => u.isOccupied && now.getDate() > 5 && !u.payments.some(p => p.month === curMonth);
  const daysLeft = (end: string) => end ? Math.ceil((new Date(end).getTime() - Date.now()) / 86400000) : 99999;

  const expiring = units.filter(u => u.isOccupied && daysLeft(u.contractEnd) <= 90).sort((a, b) => daysLeft(a.contractEnd) - daysLeft(b.contractEnd));
  const overdueCount = units.filter(isRentOverdue).length;
  const income = units.filter(u => u.isOccupied).reduce((s, u) => s + (u.monthlyRent || 0), 0);
  const totalMaint = units.reduce((s, u) => s + u.maintenances.reduce((a, m) => a + m.cost, 0), 0) + bMaint.reduce((s, m) => s + m.cost, 0);
  const props = ['الكل', ...Array.from(new Set(units.map(u => u.propertyName)))];

  const addUnit = (type: 'apartment' | 'shop') => {
    const pName = prop === 'الكل' ? 'العقار الرئيسي' : prop;
    const u: TenantUnit = { id: Date.now().toString(), propertyName: pName, unitType: type, unitNumber: String(units.length + 1), floor: type === 'shop' ? 'أرضي' : 'الأول', isOccupied: false, tenantName: '', nationalId: '', phone: '', contractStart: '', contractEnd: '', monthlyRent: 0, depositAmount: 0, dueDay: 5, payments: [], maintenances: [] };
    setUnits([u, ...units]); setSel(u);
  };

  const term = q.trim().toLowerCase();
  const visible = units
    .filter(u => (prop === 'الكل' || u.propertyName === prop) && (!term || u.tenantName.toLowerCase().includes(term) || u.unitNumber.toLowerCase().includes(term) || u.propertyName.toLowerCase().includes(term)))
    .sort((a, b) => (a.isOccupied ? daysLeft(a.contractEnd) : 999999) - (b.isOccupied ? daysLeft(b.contractEnd) : 999999));

  const backup = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify({ units, bMaint })], { type: 'application/json' }));
    a.download = 'aqaraty-' + new Date().toISOString().split('T')[0] + '.json';
    a.click();
  };

  const restore = (f?: File) => {
    if (!f) return;
    const r = new FileReader();
    r.onload = () => { try { const d = JSON.parse(r.result as string); if (Array.isArray(d)) setUnits(d); else if (d.units) { setUnits(d.units); setBMaint(d.bMaint || []); } } catch {} };
    r.readAsText(f);
  };

  return (
    <div dir="rtl" className="min-h-screen bg-slate-950 text-slate-100 font-sans pb-10">
      <header className="bg-gradient-to-l from-emerald-950 via-slate-900 to-slate-950 border-b border-amber-500/30 p-4 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto flex flex-wrap justify-between items-center gap-2">
          <div><h1 className="text-lg font-bold text-amber-400">🏢 إدارة عقاراتي — الشقق والمحلات</h1><p className="text-xs text-emerald-300/80">سجل الالتزام الشهري • تنبيهات التأخير بعد يوم 5</p></div>
          <div className="flex flex-wrap gap-1.5">
            <button onClick={() => setShowBM(!showBM)} className="px-3 py-1.5 rounded-lg bg-red-500/20 text-red-300 border border-red-500/30 text-xs font-bold">🛠️ صيانة العقار</button>
            <button onClick={backup} className="px-2.5 py-1.5 rounded-lg bg-slate-800 text-xs">⬇️</button>
            <label className="px-2.5 py-1.5 rounded-lg bg-slate-800 text-xs cursor-pointer">⬆️<input type="file" accept=".json" onChange={e => restore(e.target.files?.[0])} className="hidden" /></label>
            <button onClick={() => addUnit('apartment')} className="px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 font-bold text-xs">+ شقة</button>
            <button onClick={() => addUnit('shop')} className="px-3 py-1.5 rounded-lg bg-emerald-500 text-slate-950 font-bold text-xs">+ محل</button>
          </div>
        </div>
      </header>
      <main className="max-w-6xl mx-auto p-4 space-y-4">
        {showBM && (
          <div className="bg-slate-900 border border-red-500/40 rounded-xl p-4 space-y-3 text-xs">
            <div className="font-bold text-red-400">🛠️ تسجيل صيانة عامة للعقار ككل</div>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
              <input value={bmProp} onChange={e => setBmProp(e.target.value)} placeholder="اسم العقار" className="p-2 rounded bg-slate-950 border border-slate-700" />
              <input value={bmTitle} onChange={e => setBmTitle(e.target.value)} placeholder="بيان الصيانة..." className="p-2 rounded bg-slate-950 border border-slate-700" />
              <input type="text" inputMode="numeric" value={bmCost} onChange={e => setBmCost(e.target.value)} placeholder="التكلفة (ج.م)" className="p-2 rounded bg-slate-950 border border-slate-700" />
              <button onClick={() => { if (!bmTitle || !bmCost) return; setBMaint([{ id: Date.now().toString(), propertyName: bmProp, title: bmTitle, cost: Number(bmCost) || 0, date: new Date().toISOString().split('T')[0] }, ...bMaint]); setBmTitle(''); setBmCost(''); }} className="bg-red-600 text-white rounded font-bold py-2">+ إضافة</button>
            </div>
            <div className="max-h-36 overflow-y-auto space-y-1">{bMaint.map(m => <div key={m.id} className="flex justify-between bg-slate-950 p-2 rounded"><span><b>{m.propertyName}:</b> {m.title} ({m.date})</span><span className="text-red-400 font-bold">{m.cost} ج.م</span></div>)}</div>
          </div>
        )}
        {expiring.length > 0 && (
          <div className="bg-amber-500/15 border border-amber-400 rounded-xl p-3 space-y-2">
            <div className="font-bold text-amber-400 text-xs">🔔 تنبيه متكرر: عقود تنتهي خلال 3 شهور ({expiring.length})</div>
            <div className="flex flex-wrap gap-2">{expiring.map(u => <button key={u.id} onClick={() => setSel(u)} className="px-2.5 py-1 rounded bg-slate-950 border border-amber-500/40 text-xs">{u.propertyName} ({u.unitType === 'shop' ? 'محل' : 'شقة'} {u.unitNumber}) — <b>{u.tenantName}</b> ({daysLeft(u.contractEnd)} يوم)</button>)}</div>
          </div>
        )}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-center">
          <div className="bg-slate-900 p-3 rounded-xl border border-slate-800"><div className="text-xs text-slate-400">الوحدات</div><div className="text-xl font-bold">{units.length}</div></div>
          <div className="bg-slate-900 p-3 rounded-xl border border-slate-800"><div className="text-xs text-slate-400">الإيجار الشهري</div><div className="text-xl font-bold text-emerald-400">{income.toLocaleString()} ج.م</div></div>
          <div className="bg-slate-900 p-3 rounded-xl border border-slate-800"><div className="text-xs text-slate-400">متأخرون بعد يوم 5</div><div className="text-xl font-bold text-red-400">{overdueCount}</div></div>
          <div className="bg-slate-900 p-3 rounded-xl border border-slate-800"><div className="text-xs text-slate-400">إجمالي الصيانة</div><div className="text-xl font-bold text-amber-400">{totalMaint.toLocaleString()} ج.م</div></div>
        </div>
        <div className="flex flex-wrap justify-between gap-2 bg-slate-900 p-2.5 rounded-xl">
          <div className="flex flex-wrap gap-1">{props.map(p => <button key={p} onClick={() => { setProp(p); setBmProp(p === 'الكل' ? 'العقار الرئيسي' : p); }} className={'px-3 py-1 rounded-lg text-xs font-bold ' + (prop === p ? 'bg-emerald-600' : 'bg-slate-950 text-slate-400')}>{p}</button>)}</div>
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="🔍 بحث بالاسم أو الرقم..." className="px-3 py-1 rounded-lg bg-slate-950 border border-slate-700 text-xs w-full sm:w-56" />
        </div>
        {prop !== 'الكل' && visible.filter(u => u.isOccupied).length > 0 && (
          <div className="bg-slate-900 border border-emerald-500/30 rounded-xl p-3 space-y-2">
            <div className="text-xs font-bold text-emerald-400">📋 مستأجرو «{prop}» مرتبون حسب قرب انتهاء العقد:</div>
            <div className="space-y-1">{visible.filter(u => u.isOccupied).map(u => (<div key={u.id} onClick={() => setSel(u)} className={'py-2 px-3 flex justify-between items-center rounded-lg cursor-pointer text-xs border ' + (isRentOverdue(u) ? 'bg-red-950/70 border-red-500 text-red-100' : 'hover:bg-slate-800/60 border-transparent')}><div><span className={'font-bold underline ' + (isRentOverdue(u) ? 'text-white' : 'text-amber-300')}>{u.tenantName || 'بدون اسم'}</span> — {u.unitType === 'shop' ? 'محل' : 'شقة'} {u.unitNumber} {isRentOverdue(u) && <span className="mr-2 px-1.5 py-0.5 rounded bg-red-600 text-[10px] font-bold">متأخر</span>}</div><div className={daysLeft(u.contractEnd) <= 90 ? 'text-amber-300 font-bold' : 'text-slate-300'}>ينتهي: {u.contractEnd || 'غير محدد'} ({daysLeft(u.contractEnd) < 9000 ? daysLeft(u.contractEnd) + ' يوم' : '-'})</div></div>))}</div>
          </div>
        )}
        <UnitsGrid units={visible} daysLeft={daysLeft} isRentOverdue={isRentOverdue} onSelect={u => setSel(u)} />
      </main>
            {sel && <TenantProfileModal unit={sel} onClose={() => setSel(null)} onSave={u => { setUnits(units.map(x => x.id === u.id ? u : x)); setSel(null); }} onDelete={id => { setUnits(units.filter(x => x.id !== id)); setSel(null); }} />}
    </div>
  );
}

