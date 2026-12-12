import React, { useState } from 'react';
import { TenantUnit } from './types';
import UtilitiesSection from './UtilitiesSection';
import PhoneListSection from './PhoneListSection';

interface Props { unit: TenantUnit; onClose: () => void; onSave: (u: TenantUnit) => void; onDelete: (id: string) => void; }

export default function TenantProfileModal({ unit, onClose, onSave, onDelete }: Props) {
  const initPhones = unit.phones && unit.phones.length > 0 ? unit.phones : unit.phone ? [unit.phone] : [];
  const [f, setF] = useState<TenantUnit>({ ...unit, unitType: unit.unitType || 'apartment', phones: initPhones, utilities: unit.utilities || [] });
  const [isLocked, setIsLocked] = useState<boolean>(Boolean(unit.tenantName || unit.monthlyRent > 0));
  const [rentStr, setRentStr] = useState(unit.monthlyRent ? String(unit.monthlyRent) : '');
  const [depStr, setDepStr] = useState(unit.depositAmount ? String(unit.depositAmount) : '');
  const [tab, setTab] = useState<'info' | 'docs' | 'pay' | 'utils' | 'maint'>('info');
  const [pm, setPm] = useState(new Date().toISOString().slice(0, 7));
  const [pa, setPa] = useState(unit.monthlyRent ? String(unit.monthlyRent) : '');
  const [mt, setMt] = useState('');
  const [mc, setMc] = useState('');

  const upImg = (k: 'idCardImage' | 'contractImage', file?: File) => {
    if (!file || isLocked) return;
    const r = new FileReader();
    r.onload = () => setF(p => ({ ...p, [k]: r.result as string }));
    r.readAsDataURL(file);
  };

  const handleSave = () => {
    const pList = f.phones || [];
    const updated: TenantUnit = { ...f, phone: pList[0] || '', phones: pList, monthlyRent: Number(rentStr) || 0, depositAmount: Number(depStr) || 0 };
    setF(updated); setIsLocked(true); onSave(updated);
  };

  const unitLabel = f.propertyName + ' — ' + (f.unitType === 'shop' ? 'محل' : 'شقة') + ' ' + f.unitNumber;

  return (
    <div dir="rtl" className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-3 overflow-y-auto">
      <div className="bg-slate-900 border border-amber-500/40 rounded-2xl max-w-2xl w-full p-4 space-y-3 my-auto">
        <div className="flex justify-between items-center border-b border-slate-800 pb-2">
          <div className="flex items-center gap-2"><h2 className="font-bold text-amber-400">{unitLabel}</h2>{isLocked && <span className="px-2 py-0.5 rounded bg-slate-800 text-[10px] text-amber-300">🔒 مجمّد</span>}</div>
          <button onClick={onClose} className="px-2.5 py-1 rounded bg-slate-800 text-xs">✕ إغلاق</button>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {([['info', '👤 البيانات'], ['docs', '🪪 المستندات'], ['pay', '💰 الإيجار'], ['utils', '⚡ المرافق'], ['maint', '🛠️ الصيانة']] as const).map(([id, lbl]) => (
            <button key={id} onClick={() => setTab(id)} className={'px-3 py-1.5 rounded-lg text-xs font-bold ' + (tab === id ? 'bg-amber-500 text-slate-950' : 'bg-slate-950 text-slate-300')}>{lbl}</button>
          ))}
        </div>
        {tab === 'info' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            <div><label className="text-slate-400">اسم العقار</label><input disabled={isLocked} value={f.propertyName} onChange={e => setF({ ...f, propertyName: e.target.value })} className="w-full p-2 rounded bg-slate-950 border border-slate-700 disabled:opacity-65" /></div>
            <div className="grid grid-cols-3 gap-1.5">
              <div><label className="text-slate-400">النوع</label><select disabled={isLocked} value={f.unitType} onChange={e => setF({ ...f, unitType: e.target.value as any })} className="w-full p-2 rounded bg-slate-950 border border-slate-700 disabled:opacity-65"><option value="apartment">شقة</option><option value="shop">محل</option></select></div>
              <div><label className="text-slate-400">الرقم</label><input disabled={isLocked} value={f.unitNumber} onChange={e => setF({ ...f, unitNumber: e.target.value })} className="w-full p-2 rounded bg-slate-950 border border-slate-700 disabled:opacity-65" /></div>
              <div><label className="text-slate-400">الدور</label><input disabled={isLocked} value={f.floor} onChange={e => setF({ ...f, floor: e.target.value })} className="w-full p-2 rounded bg-slate-950 border border-slate-700 disabled:opacity-65" /></div>
            </div>
            <label className="sm:col-span-2 flex items-center gap-2 bg-slate-950 p-2 rounded border border-slate-800 font-bold text-emerald-400"><input disabled={isLocked} type="checkbox" checked={f.isOccupied} onChange={e => setF({ ...f, isOccupied: e.target.checked })} /> الوحدة مؤجرة حالياً</label>
            <div><label className="text-slate-400">اسم المستأجر</label><input disabled={isLocked} value={f.tenantName} onChange={e => setF({ ...f, tenantName: e.target.value })} className="w-full p-2 rounded bg-slate-950 border border-slate-700 disabled:opacity-65" /></div>
            <div><label className="text-slate-400">الرقم القومي</label><input disabled={isLocked} value={f.nationalId} onChange={e => setF({ ...f, nationalId: e.target.value })} className="w-full p-2 rounded bg-slate-950 border border-slate-700 disabled:opacity-65" /></div>
            <PhoneListSection phones={f.phones || []} isLocked={isLocked} tenantName={f.tenantName} unitLabel={unitLabel} monthlyRent={Number(rentStr) || 0} onChange={phones => setF({ ...f, phones })} />
            <div><label className="text-slate-400">يوم السداد</label><input disabled={isLocked} type="number" value={f.dueDay} onChange={e => setF({ ...f, dueDay: Number(e.target.value) })} className="w-full p-2 rounded bg-slate-950 border border-slate-700 disabled:opacity-65" /></div>
            <div><label className="text-slate-400">بداية العقد</label><input disabled={isLocked} type="date" value={f.contractStart} onChange={e => setF({ ...f, contractStart: e.target.value })} className="w-full p-2 rounded bg-slate-950 border border-slate-700 disabled:opacity-65" /></div>
            <div><label className="text-amber-400 font-bold">نهاية العقد (تنبيه 3 شهور)</label><input disabled={isLocked} type="date" value={f.contractEnd} onChange={e => setF({ ...f, contractEnd: e.target.value })} className="w-full p-2 rounded bg-slate-950 border border-amber-500/50 disabled:opacity-65" /></div>
            <div><label className="text-slate-400">الإيجار الشهري</label><input disabled={isLocked} type="text" inputMode="numeric" value={rentStr} onChange={e => { setRentStr(e.target.value); setPa(e.target.value); }} className="w-full p-2 rounded bg-slate-950 border border-slate-700 disabled:opacity-65" /></div>
            <div className="sm:col-span-2"><label className="text-slate-400">مبلغ التأمين</label><input disabled={isLocked} type="text" inputMode="numeric" value={depStr} onChange={e => setDepStr(e.target.value)} className="w-full p-2 rounded bg-slate-950 border border-slate-700 disabled:opacity-65" /></div>
          </div>
        )}
        {tab === 'docs' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="bg-slate-950 p-3 rounded-xl space-y-2"><div className="font-bold text-amber-400">🪪 البطاقة</div>{!isLocked && <input type="file" accept="image/*" onChange={e => upImg('idCardImage', e.target.files?.[0])} />}{f.idCardImage ? <img src={f.idCardImage} alt="ID" className="h-40 w-full object-contain rounded" /> : <div className="text-slate-500 py-8 text-center">لا توجد صورة</div>}</div>
            <div className="bg-slate-950 p-3 rounded-xl space-y-2"><div className="font-bold text-amber-400">📄 العقد</div>{!isLocked && <input type="file" accept="image/*" onChange={e => upImg('contractImage', e.target.files?.[0])} />}{f.contractImage ? <img src={f.contractImage} alt="Contract" className="h-40 w-full object-contain rounded" /> : <div className="text-slate-500 py-8 text-center">لا توجد صورة</div>}</div>
          </div>
        )}
        {tab === 'pay' && (
          <div className="space-y-2 text-xs">
            <div className="grid grid-cols-3 gap-2"><input type="month" value={pm} onChange={e => setPm(e.target.value)} className="p-2 rounded bg-slate-950 border border-slate-700" /><input type="text" inputMode="numeric" value={pa} onChange={e => setPa(e.target.value)} placeholder="المبلغ" className="p-2 rounded bg-slate-950 border border-slate-700" /><button onClick={() => setF({ ...f, payments: [{ id: Date.now().toString(), month: pm, amount: Number(pa) || 0, paidDate: new Date().toISOString().split('T')[0] }, ...f.payments] })} className="bg-emerald-600 rounded font-bold">+ سداد</button></div>
            <div className="max-h-40 overflow-y-auto space-y-1">{f.payments.map(p => <div key={p.id} className="flex justify-between bg-slate-950 p-2 rounded"><span>شهر {p.month}: <b>{p.amount} ج.م</b></span><div className="flex gap-2"><span className="text-slate-400">{p.paidDate}</span><button onClick={() => setF({ ...f, payments: f.payments.filter(x => x.id !== p.id) })} className="text-red-400">✕</button></div></div>)}</div>
          </div>
        )}
        {tab === 'utils' && <UtilitiesSection records={f.utilities || []} onChange={u => setF({ ...f, utilities: u })} />}
        {tab === 'maint' && (
          <div className="space-y-2 text-xs">
            <div className="grid grid-cols-3 gap-2"><input value={mt} onChange={e => setMt(e.target.value)} placeholder="بيان الصيانة..." className="p-2 rounded bg-slate-950 border border-slate-700" /><input type="text" inputMode="numeric" value={mc} onChange={e => setMc(e.target.value)} placeholder="التكلفة" className="p-2 rounded bg-slate-950 border border-slate-700" /><button onClick={() => { if (!mt || !mc) return; setF({ ...f, maintenances: [{ id: Date.now().toString(), title: mt, cost: Number(mc) || 0, date: new Date().toISOString().split('T')[0] }, ...f.maintenances] }); setMt(''); setMc(''); }} className="bg-amber-500 text-slate-950 rounded font-bold">+ صيانة</button></div>

                        <div className="max-h-40 overflow-y-auto space-y-1">{f.maintenances.map(m => <div key={m.id} className="flex justify-between bg-slate-950 p-2 rounded"><span>{m.title} ({m.date})</span><span className="text-red-400">{m.cost} ج.م</span></div>)}</div>
          </div>
        )}
        <div className="flex justify-between pt-2 border-t border-slate-800">
          <button onClick={() => confirm('حذف الوحدة؟') && onDelete(f.id)} className="px-3 py-1.5 rounded bg-red-500/20 text-red-400 text-xs">🗑️ حذف</button>
          {isLocked ? <button onClick={() => setIsLocked(false)} className="px-4 py-1.5 rounded bg-sky-500 text-slate-950 font-bold text-xs">✏️ تعديل البيانات</button> : <button onClick={handleSave} className="px-5 py-1.5 rounded bg-amber-500 text-slate-950 font-bold text-xs">💾 حفظ وتجميد الملف</button>}
        </div>
      </div>
    </div>
  );
}
