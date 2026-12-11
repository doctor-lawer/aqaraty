import React, { useState } from 'react';

interface Props {
  phones: string[];
  isLocked: boolean;
  tenantName: string;
  unitLabel: string;
  monthlyRent: number;
  onChange: (phones: string[]) => void;
}

export default function PhoneListSection({ phones, isLocked, tenantName, unitLabel, monthlyRent, onChange }: Props) {
  const [newPhone, setNewPhone] = useState('');

  const addPhone = () => {
    const clean = newPhone.trim();
    if (!clean) return;
    onChange([...phones, clean]);
    setNewPhone('');
  };

  const formatWhatsAppUrl = (raw: string) => {
    let digits = raw.replace(/\D/g, '');
    if (digits.startsWith('01')) digits = '2' + digits; // تحويل الرقم المصري للصيغة الدولية +20
    const msg = `السلام عليكم أستاذ/ ${tenantName || 'الفاضل'}، تحية طيبة من إدارة العقارات بخصوص ${unitLabel} (القيمة الإيجارية: ${monthlyRent} ج.م).`;
    return `https://wa.me{digits}?text=${encodeURIComponent(msg)}`;
  };

  return (
    <div className="sm:col-span-2 bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-2 text-xs">
      <div className="font-bold text-amber-400">📱 أرقام هواتف المستأجر (اتصال مباشر / واتساب)</div>

      {!isLocked && (
        <div className="flex gap-2">
          <input
            type="tel"
            value={newPhone}
            onChange={e => setNewPhone(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addPhone())}
            placeholder="أدخل رقم الهاتف (مثال: 01001234567)..."
            className="flex-1 p-2 rounded bg-slate-900 border border-slate-700 text-left"
          />
          <button type="button" onClick={addPhone} className="px-3 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-bold">
            + إضافة رقم
          </button>
        </div>
      )}

      <div className="space-y-1.5">
        {phones.map((p, idx) => (
          <div key={idx} className="flex flex-wrap justify-between items-center gap-2 bg-slate-900 px-3 py-2 rounded-lg border border-slate-800">
            <span className="font-bold text-slate-200 tracking-wider" dir="ltr">{p}</span>
            <div className="flex items-center gap-1.5">
              <a
                href={`tel:${p.replace(/\s+/g, '')}`}
                className="px-2.5 py-1 rounded bg-sky-600 hover:bg-sky-500 text-white font-bold text-[11px]"
              >
                📞 اتصال
              </a>
              <a
                href={formatWhatsAppUrl(p)}
                target="_blank"
                rel="noopener noreferrer"
                className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px]"
              >
                💬 واتساب
              </a>
              {!isLocked && (
                <button
                  type="button"
                  onClick={() => onChange(phones.filter((_, i) => i !== idx))}
                  className="px-2 py-1 rounded bg-red-500/20 text-red-400 hover:bg-red-500/30 text-[11px]"
                >
                  ✕
                </button>
              )}
            </div>
          </div>
        ))}
        {phones.length === 0 && <div className="text-slate-500 text-center py-2">لا توجد أرقام هواتف مسجلة.</div>}
      </div>
    </div>
  );
}
