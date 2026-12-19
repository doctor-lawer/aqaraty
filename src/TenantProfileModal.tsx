import React, { useState, useEffect, useRef } from 'react';
import { TenantUnit } from './types';
import UtilitiesSection from './UtilitiesSection';
import PhoneListSection from './PhoneListSection';

interface Props {
  unit: TenantUnit;
  onClose: () => void;
  onSave: (u: TenantUnit) => void;
  onDelete: (id: string) => void;
}

const DOCS_DB_NAME = 'aqaraty_docs_db';
const DOCS_STORE = 'documents';
const MAX_FILE_SIZE = 25 * 1024 * 1024; // 25 MB

const ARABIC_MONTHS = [
  { v: '01', l: '01 - يناير' },
  { v: '02', l: '02 - فبراير' },
  { v: '03', l: '03 - مارس' },
  { v: '04', l: '04 - أبريل' },
  { v: '05', l: '05 - مايو' },
  { v: '06', l: '06 - يونيو' },
  { v: '07', l: '07 - يوليو' },
  { v: '08', l: '08 - أغسطس' },
  { v: '09', l: '09 - سبتمبر' },
  { v: '10', l: '10 - أكتوبر' },
  { v: '11', l: '11 - نوفمبر' },
  { v: '12', l: '12 - ديسمبر' },
];

const toEnDigits = (s: string) =>
  s
    .replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[۰-۹]/g, d => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)));

const getTodayLocal = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const getCurrentMonthLocal = () => getTodayLocal().slice(0, 7);

const openDatePicker = (el: HTMLInputElement | null) => {
  if (!el) return;
  try {
    el.focus();
    (el as HTMLInputElement & { showPicker?: () => void }).showPicker?.();
  } catch {
    // Some browsers only allow showPicker directly inside a user tap
  }
};

const formatBytes = (bytes: number) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const isPdfDoc = (value?: string, mime?: string, name?: string) => {
  if (mime === 'application/pdf') return true;
  if (name && name.toLowerCase().endsWith('.pdf')) return true;
  if (value && value.startsWith('data:application/pdf')) return true;
  return false;
};

const openDocsDb = (): Promise<IDBDatabase> =>
  new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB not supported'));
      return;
    }
    const req = indexedDB.open(DOCS_DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(DOCS_STORE)) {
        db.createObjectStore(DOCS_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Failed to open DB'));
  });

const saveDocToIdb = async (key: string, blob: Blob): Promise<void> => {
  const db = await openDocsDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(DOCS_STORE, 'readwrite');
    tx.objectStore(DOCS_STORE).put(blob, key);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error || new Error('Failed to save document'));
    };
  });
};

const getDocFromIdb = async (key: string): Promise<Blob | null> => {
  const db = await openDocsDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(DOCS_STORE, 'readonly');
    const req = tx.objectStore(DOCS_STORE).get(key);
    req.onsuccess = () => {
      db.close();
      resolve((req.result as Blob) || null);
    };
    req.onerror = () => {
      db.close();
      reject(req.error || new Error('Failed to read document'));
    };
  });
};

const deleteDocFromIdb = async (key: string): Promise<void> => {
  try {
    const db = await openDocsDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(DOCS_STORE, 'readwrite');
      tx.objectStore(DOCS_STORE).delete(key);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
  } catch {
    // Ignore cleanup errors
  }
};

const dataUrlToBlob = (dataUrl: string): Blob | null => {
  try {
    const parts = dataUrl.split(',');
    if (parts.length < 2) return null;
    const mimeMatch = parts[0].match(/:(.*?);/);
    const mime = mimeMatch ? mimeMatch[1] : 'application/octet-stream';
    const binary = atob(parts[1]);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return new Blob([bytes], { type: mime });
  } catch {
    return null;
  }
};

const blobToDataUrl = (blob: Blob): Promise<string> =>
  new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result || ''));
    r.onerror = () => reject(r.error || new Error('FileReader error'));
    r.readAsDataURL(blob);
  });

const compressImageIfNeeded = async (file: File): Promise<Blob> => {
  const isCompressible =
    file.type.startsWith('image/') &&
    !file.type.includes('svg') &&
    !file.type.includes('gif') &&
    file.size > 350 * 1024;
  if (!isCompressible) return file;

  const tempUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error('Image load failed'));
      i.src = tempUrl;
    });

    const maxSide = 1600;
    let w = img.naturalWidth || img.width;
    let h = img.naturalHeight || img.height;
    if (w > maxSide || h > maxSide) {
      if (w >= h) {
        h = Math.round((h * maxSide) / w);
        w = maxSide;
      } else {
        w = Math.round((w * maxSide) / h);
        h = maxSide;
      }
    }

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;
    ctx.drawImage(img, 0, 0, w, h);

    const compressed = await new Promise<Blob | null>(resolve =>
      canvas.toBlob(b => resolve(b), 'image/jpeg', 0.78)
    );
    return compressed && compressed.size < file.size ? compressed : file;
  } catch {
    return file;
  } finally {
    URL.revokeObjectURL(tempUrl);
  }
};

const getDaysInMonth = (y: string, m: string) => {
  const yn = Number(y) || 2024;
  const mn = Number(m);
  if (!mn) return 31;
  return new Date(yn, mn, 0).getDate();
};

function DateSelectRow({
  value,
  disabled,
  highlight,
  onChange,
}: {
  value: string;
  disabled: boolean;
  highlight?: boolean;
  onChange: (val: string) => void;
}) {
  const parse = (v: string) => {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || '');
    return m ? { y: m[1], m: m[2], d: m[3] } : { y: '', m: '', d: '' };
  };

  const [parts, setParts] = useState(() => parse(value));

  useEffect(() => {
    setParts(parse(value));
  }, [value]);

  const curYear = new Date().getFullYear();
  const years: string[] = [];
  for (let y = curYear - 10; y <= curYear + 20; y++) years.push(String(y));
  if (parts.y && !years.includes(parts.y)) {
    years.push(parts.y);
    years.sort();
  }

  const maxDays = getDaysInMonth(parts.y, parts.m);
  const days = Array.from({ length: maxDays }, (_, i) => String(i + 1).padStart(2, '0'));

  const update = (next: { y: string; m: string; d: string }) => {
    const nextMax = getDaysInMonth(next.y, next.m);
    let clampedDay = next.d;
    if (clampedDay && Number(clampedDay) > nextMax) {
      clampedDay = String(nextMax).padStart(2, '0');
    }
    const finalParts = { ...next, d: clampedDay };
    setParts(finalParts);
    if (finalParts.y && finalParts.m && finalParts.d) {
      onChange(`${finalParts.y}-${finalParts.m}-${finalParts.d}`);
    } else if (!finalParts.y && !finalParts.m && !finalParts.d) {
      onChange('');
    }
  };

  const selectCls =
    'w-full p-2 rounded bg-slate-950 border disabled:opacity-65 text-xs ' +
    (highlight ? 'border-amber-500/50' : 'border-slate-700');

  return (
    <div className="grid grid-cols-3 gap-1.5 mt-1">
      <select
        disabled={disabled}
        aria-label="اليوم"
        value={parts.d}
        onChange={e => update({ ...parts, d: e.target.value })}
        className={selectCls}
      >
        <option value="">اليوم</option>
        {days.map(d => (
          <option key={d} value={d}>
            {d}
          </option>
        ))}
      </select>
      <select
        disabled={disabled}
        aria-label="الشهر"
        value={parts.m}
        onChange={e => update({ ...parts, m: e.target.value })}
        className={selectCls}
      >
        <option value="">الشهر</option>
        {ARABIC_MONTHS.map(mo => (
          <option key={mo.v} value={mo.v}>
            {mo.l}
          </option>
        ))}
      </select>
      <select
        disabled={disabled}
        aria-label="السنة"
        value={parts.y}
        onChange={e => update({ ...parts, y: e.target.value })}
        className={selectCls}
      >
        <option value="">السنة</option>
        {years.map(y => (
          <option key={y} value={y}>
            {y}
          </option>
        ))}
      </select>
    </div>
  );
}

function DocCard({
  title,
  value,
  name,
  mime,
  isLocked,
  onUpload,
  onRemove,
}: {
  title: string;
  value?: string;
  name?: string;
  mime?: string;
  isLocked: boolean;
  onUpload: (file: File) => Promise<void>;
  onRemove: () => void;
}) {
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [fileSize, setFileSize] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [imgFailed, setImgFailed] = useState(false);
  const pdf = isPdfDoc(value, mime, name);

  useEffect(() => {
    let active = true;
    let objectUrl = '';
    setImgFailed(false);
    setError('');
    setFileSize(0);

    if (!value) {
      setPreviewUrl('');
      return;
    }

    if (value.startsWith('idb:')) {
      const key = value.slice(4);
      setLoading(true);
      getDocFromIdb(key)
        .then(blob => {
          if (!active) return;
          if (!blob) {
            setPreviewUrl('');
            setError('تعذّر العثور على الملف المحفوظ داخل المتصفح.');
            return;
          }
          setFileSize(blob.size);
          objectUrl = URL.createObjectURL(blob);
          setPreviewUrl(objectUrl);
        })
        .catch(() => {
          if (active) setError('حدث خطأ أثناء تحميل المستند.');
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    } else if (value.startsWith('data:application/pdf')) {
      const blob = dataUrlToBlob(value);
      if (blob) {
        setFileSize(blob.size);
        objectUrl = URL.createObjectURL(blob);
        setPreviewUrl(objectUrl);
      } else {
        setPreviewUrl(value);
      }
    } else {
      setPreviewUrl(value);
    }

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [value]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError('');
    setLoading(true);
    try {
      await onUpload(file);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذّر رفع الملف.');
    } finally {
      setLoading(false);
    }
  };

  const displayName = name || (pdf ? 'document.pdf' : 'document.jpg');

  return (
    <div className="bg-slate-950 p-3 rounded-xl space-y-2 border border-slate-800">
      <div className="flex justify-between items-center">
        <div className="font-bold text-amber-400">{title}</div>
        {!isLocked && value && (
          <button
            type="button"
            onClick={onRemove}
            className="text-[11px] text-red-400 hover:text-red-300"
          >
            🗑️ إزالة
          </button>
        )}
      </div>

      {!isLocked && (
        <label className="block w-full text-center py-2 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 cursor-pointer border border-dashed border-slate-600 transition">
          <span>{loading ? '⏳ جاري المعالجة...' : '📤 اختر صورة أو ملف PDF'}</span>
          <input
            type="file"
            accept="image/*,application/pdf,.pdf"
            disabled={loading}
            onChange={handleFileChange}
            className="hidden"
          />
        </label>
      )}

      {error && (
        <div className="text-[11px] text-red-300 bg-red-950/60 border border-red-500/40 rounded p-2">
          {error}
        </div>
      )}

      {loading && !previewUrl ? (
        <div className="text-slate-400 py-8 text-center">⏳ جاري تحميل المستند...</div>
      ) : previewUrl ? (
        pdf ? (
          <div className="bg-slate-900 border border-slate-700 rounded-lg p-3 text-center space-y-2">
            <div className="text-3xl">📕</div>
            <div className="font-bold text-slate-100 truncate" dir="ltr">
              {displayName}
            </div>
            <div className="text-[11px] text-slate-400">
              ملف PDF{fileSize > 0 ? ` • ${formatBytes(fileSize)}` : ''}
            </div>
            <div className="flex justify-center gap-2 pt-1">
              <a
                href={previewUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded bg-sky-600 hover:bg-sky-500 text-white font-bold"
              >
                👁️ فتح / معاينة
              </a>
              <a
                href={previewUrl}
                download={displayName}
                className="px-3 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-bold"
              >
                ⬇️ تحميل
              </a>
            </div>
          </div>
        ) : imgFailed ? (
          <div className="text-center py-6 space-y-2 bg-slate-900 rounded-lg">
            <div className="text-slate-400">تعذّر عرض المعاينة المباشرة للصورة.</div>
            <a
              href={previewUrl}
              download={displayName}
              className="inline-block px-3 py-1.5 rounded bg-emerald-600 text-white font-bold"
            >
              ⬇️ تحميل الملف
            </a>
          </div>
        ) : (
          <div className="space-y-2">
            <img
              src={previewUrl}
              alt={displayName}
              onError={() => setImgFailed(true)}
              className="h-40 w-full object-contain rounded bg-slate-900"
            />
            <div className="flex justify-center gap-2">
              <a
                href={previewUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-sky-300"
              >
                👁️ عرض كامل
              </a>
              <a
                href={previewUrl}
                download={displayName}
                className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-emerald-300"
              >
                ⬇️ تحميل
              </a>
            </div>
          </div>
        )
      ) : (
        <div className="text-slate-500 py-8 text-center">لا يوجد مستند مرفق (صورة أو PDF)</div>
      )}
    </div>
  );
}

export default function TenantProfileModal({ unit, onClose, onSave, onDelete }: Props) {
  const initPhones =
    unit.phones && unit.phones.length > 0 ? unit.phones : unit.phone ? [unit.phone] : [];
  const [f, setF] = useState<TenantUnit>({
    ...unit,
    unitType: unit.unitType || 'apartment',
    phones: initPhones,
    payments: unit.payments || [],
    utilities: unit.utilities || [],
    maintenances: unit.maintenances || [],
  });
  const [isLocked, setIsLocked] = useState<boolean>(
    Boolean(unit.tenantName || unit.monthlyRent > 0)
  );
  const [rentStr, setRentStr] = useState(unit.monthlyRent ? String(unit.monthlyRent) : '');
  const [depStr, setDepStr] = useState(unit.depositAmount ? String(unit.depositAmount) : '');
  const [tab, setTab] = useState<'info' | 'docs' | 'pay' | 'utils' | 'maint'>('info');

  // Rent payment state + calendar modal
  const [pm, setPm] = useState(getCurrentMonthLocal());
  const [pa, setPa] = useState(unit.monthlyRent ? String(unit.monthlyRent) : '');
  const [showPayDateModal, setShowPayDateModal] = useState(false);
  const [payDate, setPayDate] = useState(getTodayLocal());
  const payDateInputRef = useRef<HTMLInputElement>(null);

  // Maintenance state
  const [mt, setMt] = useState('');
  const [mc, setMc] = useState('');

  // Track replaced IndexedDB keys so Cancel doesn't erase previously saved docs
  const oldKeysToDeleteRef = useRef<string[]>([]);

  const handleUploadDoc = async (k: 'idCardImage' | 'contractImage', file: File) => {
    if (isLocked) return;

    const isPdf =
      file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    const isImage = file.type.startsWith('image/');

    if (!isPdf && !isImage) {
      throw new Error('يُرجى اختيار صورة (JPG/PNG) أو ملف PDF فقط.');
    }
    if (file.size > MAX_FILE_SIZE) {
      throw new Error('حجم الملف كبير جداً. الحد الأقصى المسموح 25 ميجابايت.');
    }

    const processedBlob = isImage ? await compressImageIfNeeded(file) : file;
    const finalMime = isPdf ? 'application/pdf' : processedBlob.type || file.type || 'image/jpeg';

    const nameKey = k === 'idCardImage' ? 'idCardName' : 'contractName';
    const typeKey = k === 'idCardImage' ? 'idCardType' : 'contractType';

    const prevVal = f[k];
    if (prevVal && prevVal.startsWith('idb:')) {
      oldKeysToDeleteRef.current.push(prevVal.slice(4));
    }

    let storedRef = '';
    try {
      const dbKey = `doc_${f.id}_${k}_${Date.now()}`;
      await saveDocToIdb(dbKey, processedBlob);
      storedRef = `idb:${dbKey}`;
    } catch {
      // Fallback only for small files so localStorage never crashes
      if (processedBlob.size > 1.2 * 1024 * 1024) {
        throw new Error('تعذّر حفظ الملف الكبير في تخزين المتصفح. جرّب ملفاً أصغر حجماً.');
      }
      storedRef = await blobToDataUrl(processedBlob);
    }

    setF(p => ({
      ...p,
      [k]: storedRef,
      [nameKey]: file.name,
      [typeKey]: finalMime,
    }));
  };

  const handleRemoveDoc = (k: 'idCardImage' | 'contractImage') => {
    if (isLocked) return;
    const nameKey = k === 'idCardImage' ? 'idCardName' : 'contractName';
    const typeKey = k === 'idCardImage' ? 'idCardType' : 'contractType';
    const prevVal = f[k];
    if (prevVal && prevVal.startsWith('idb:')) {
      oldKeysToDeleteRef.current.push(prevVal.slice(4));
    }
    setF(p => ({ ...p, [k]: undefined, [nameKey]: undefined, [typeKey]: undefined }));
  };

  const handleSave = () => {
    const pList = f.phones || [];
    const updated: TenantUnit = {
      ...f,
      phone: pList[0] || '',
      phones: pList,
      monthlyRent: Number(toEnDigits(rentStr)) || 0,
      depositAmount: Number(toEnDigits(depStr)) || 0,
    };
    const toCleanup = [...oldKeysToDeleteRef.current];
    oldKeysToDeleteRef.current = [];
    toCleanup.forEach(key => {
      void deleteDocFromIdb(key);
    });
    setF(updated);
    setIsLocked(true);
    onSave(updated);
  };

  const handleDeleteUnit = () => {
    if (!confirm('حذف الوحدة؟')) return;
    [unit.idCardImage, unit.contractImage, f.idCardImage, f.contractImage].forEach(val => {
      if (val && val.startsWith('idb:')) {
        void deleteDocFromIdb(val.slice(4));
      }
    });
    onDelete(f.id);
  };

  const openRentPayCalendar = () => {
    const amountNum = Number(toEnDigits(pa)) || 0;
    if (!pm || amountNum <= 0) {
      alert('يُرجى إدخال شهر السداد والمبلغ أولاً.');
      return;
    }
    setPayDate(getTodayLocal());
    setShowPayDateModal(true);
    setTimeout(() => openDatePicker(payDateInputRef.current), 60);
  };

  const confirmRentPayment = () => {
    const amountNum = Number(toEnDigits(pa)) || 0;
    if (!pm || amountNum <= 0 || !payDate) return;
    setF(p => ({
      ...p,
      payments: [
        { id: Date.now().toString(), month: pm, amount: amountNum, paidDate: payDate },
        ...(p.payments || []),
      ],
    }));
    setShowPayDateModal(false);
  };

  const unitLabel =
    f.propertyName + ' — ' + (f.unitType === 'shop' ? 'محل' : 'شقة') + ' ' + f.unitNumber;

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-3 overflow-y-auto"
    >
      <div className="bg-slate-900 border border-amber-500/40 rounded-2xl max-w-2xl w-full p-4 space-y-3 my-auto">
        <div className="flex justify-between items-center border-b border-slate-800 pb-2">
          <div className="flex items-center gap-2">
            <h2 className="font-bold text-amber-400">{unitLabel}</h2>
            {isLocked && (
              <span className="px-2 py-0.5 rounded bg-slate-800 text-[10px] text-amber-300">
                🔒 مجمّد
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-2.5 py-1 rounded bg-slate-800 text-xs"
          >
            ✕ إغلاق
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ['info', '👤 البيانات'],
              ['docs', '🪪 المستندات'],
              ['pay', '💰 الإيجار'],
              ['utils', '⚡ المرافق'],
              ['maint', '🛠️ الصيانة'],
            ] as const
          ).map(([id, lbl]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={
                'px-3 py-1.5 rounded-lg text-xs font-bold ' +
                (tab === id ? 'bg-amber-500 text-slate-950' : 'bg-slate-950 text-slate-300')
              }
            >
              {lbl}
            </button>
          ))}
        </div>

        {tab === 'info' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            <div>
              <label className="text-slate-400">اسم العقار</label>
              <input
                disabled={isLocked}
                value={f.propertyName}
                onChange={e => setF({ ...f, propertyName: e.target.value })}
                className="w-full p-2 rounded bg-slate-950 border border-slate-700 disabled:opacity-65"
              />
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              <div>
                <label className="text-slate-400">النوع</label>
                <select
                  disabled={isLocked}
                  value={f.unitType}
                  onChange={e =>
                    setF({ ...f, unitType: e.target.value as 'apartment' | 'shop' })
                  }
                  className="w-full p-2 rounded bg-slate-950 border border-slate-700 disabled:opacity-65"
                >
                  <option value="apartment">شقة</option>
                  <option value="shop">محل</option>
                </select>
              </div>
              <div>
                <label className="text-slate-400">الرقم</label>
                <input
                  disabled={isLocked}
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  dir="ltr"
                  value={f.unitNumber}
                  onChange={e => setF({ ...f, unitNumber: toEnDigits(e.target.value) })}
                  className="w-full p-2 rounded bg-slate-950 border border-slate-700 disabled:opacity-65 text-right"
                />
              </div>
              <div>
                <label className="text-slate-400">الدور</label>
                <input
                  disabled={isLocked}
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  dir="ltr"
                  value={f.floor}
                  onChange={e => setF({ ...f, floor: toEnDigits(e.target.value) })}
                  className="w-full p-2 rounded bg-slate-950 border border-slate-700 disabled:opacity-65 text-right"
                />
              </div>
            </div>

            <label className="sm:col-span-2 flex items-center gap-2 bg-slate-950 p-2 rounded border border-slate-800 font-bold text-emerald-400">
              <input
                disabled={isLocked}
                type="checkbox"
                checked={f.isOccupied}
                onChange={e => setF({ ...f, isOccupied: e.target.checked })}
              />{' '}
              الوحدة مؤجرة حالياً
            </label>

            <div>
              <label className="text-slate-400">اسم المستأجر</label>
              <input
                disabled={isLocked}
                value={f.tenantName}
                onChange={e => setF({ ...f, tenantName: e.target.value })}
                className="w-full p-2 rounded bg-slate-950 border border-slate-700 disabled:opacity-65"
              />
            </div>

            <div>
              <label className="text-slate-400">الرقم القومي</label>
              <input
                disabled={isLocked}
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={14}
                dir="ltr"
                placeholder="14 رقم"
                value={f.nationalId}
                onChange={e =>
                  setF({
                    ...f,
                    nationalId: toEnDigits(e.target.value).replace(/\D/g, '').slice(0, 14),
                  })
                }
                className="w-full p-2 rounded bg-slate-950 border border-slate-700 disabled:opacity-65 text-right"
              />
            </div>

            <PhoneListSection
              phones={f.phones || []}
              isLocked={isLocked}
              tenantName={f.tenantName}
              unitLabel={unitLabel}
              monthlyRent={Number(toEnDigits(rentStr)) || 0}
              onChange={phones => setF({ ...f, phones })}
            />

            <div>
              <label className="text-slate-400">يوم السداد</label>
              <input
                disabled={isLocked}
                type="number"
                inputMode="numeric"
                min={1}
                max={31}
                value={f.dueDay}
                onChange={e =>
                  setF({ ...f, dueDay: Number(toEnDigits(e.target.value)) || 0 })
                }
                className="w-full p-2 rounded bg-slate-950 border border-slate-700 disabled:opacity-65"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="text-slate-400">بداية العقد</label>
              <DateSelectRow
                value={f.contractStart}
                disabled={isLocked}
                onChange={val => setF({ ...f, contractStart: val })}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="text-amber-400 font-bold">
                نهاية العقد (تنبيه 3 شهور)
              </label>
              <DateSelectRow
                value={f.contractEnd}
                disabled={isLocked}
                highlight
                onChange={val => setF({ ...f, contractEnd: val })}
              />
            </div>

            <div>
              <label className="text-slate-400">الإيجار الشهري</label>
              <input
                disabled={isLocked}
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                value={rentStr}
                onChange={e => {
                  const v = toEnDigits(e.target.value);
                  setRentStr(v);
                  setPa(v);
                }}
                className="w-full p-2 rounded bg-slate-950 border border-slate-700 disabled:opacity-65"
              />
            </div>

            <div>
              <label className="text-slate-400">مبلغ التأمين</label>
              <input
                disabled={isLocked}
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                value={depStr}
                onChange={e => setDepStr(toEnDigits(e.target.value))}
                className="w-full p-2 rounded bg-slate-950 border border-slate-700 disabled:opacity-65"
              />
            </div>
          </div>
        )}

        {tab === 'docs' && (
          <div className="space-y-2 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <DocCard
                title="🪪 البطاقة"
                value={f.idCardImage}
                name={f.idCardName}
                mime={f.idCardType}
                isLocked={isLocked}
                onUpload={file => handleUploadDoc('idCardImage', file)}
                onRemove={() => handleRemoveDoc('idCardImage')}
              />
              <DocCard
                title="📄 العقد"
                value={f.contractImage}
                name={f.contractName}
                mime={f.contractType}
                isLocked={isLocked}
                onUpload={file => handleUploadDoc('contractImage', file)}
                onRemove={() => handleRemoveDoc('contractImage')}
              />
            </div>
            {isLocked && (
              <div className="text-[11px] text-amber-300/90 bg-amber-500/10 border border-amber-500/30 rounded-lg p-2 text-center">
                اضغط على «✏️ تعديل البيانات» بالأسفل لإضافة أو استبدال المستندات، ثم «💾 حفظ وتجميد الملف».
              </div>
            )}
          </div>
        )}

        {tab === 'pay' && (
          <div className="space-y-2 text-xs">
            <div className="grid grid-cols-3 gap-2">
              <input
                type="month"
                value={pm}
                onChange={e => setPm(e.target.value)}
                className="p-2 rounded bg-slate-950 border border-slate-700 [color-scheme:dark]"
              />
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                value={pa}
                onChange={e => setPa(toEnDigits(e.target.value))}
                placeholder="المبلغ"
                className="p-2 rounded bg-slate-950 border border-slate-700"
              />
              <button
                type="button"
                onClick={openRentPayCalendar}
                className="bg-emerald-600 hover:bg-emerald-500 rounded font-bold"
              >
                + سداد
              </button>
            </div>

            {showPayDateModal && (
              <div className="bg-slate-950 border border-emerald-500/60 rounded-xl p-3 space-y-2.5">
                <div className="font-bold text-emerald-400">
                  📅 تحديد تاريخ سداد الإيجار — شهر {pm} ({Number(toEnDigits(pa)) || 0} ج.م)
                </div>
                <div className="flex gap-2">
                  <input
                    ref={payDateInputRef}
                    type="date"
                    value={payDate}
                    onClick={e => openDatePicker(e.currentTarget)}
                    onChange={e => setPayDate(e.target.value)}
                    className="flex-1 p-2 rounded bg-slate-900 border border-slate-600 text-slate-100 [color-scheme:dark]"
                  />
                  <button
                    type="button"
                    onClick={() => openDatePicker(payDateInputRef.current)}
                    className="px-3 py-2 rounded bg-slate-800 hover:bg-slate-700 text-amber-300 font-bold"
                  >
                    📅 التقويم
                  </button>
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowPayDateModal(false)}
                    className="px-3 py-1.5 rounded bg-slate-800 text-slate-300"
                  >
                    إلغاء
                  </button>
                  <button
                    type="button"
                    onClick={confirmRentPayment}
                    className="px-4 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-bold"
                  >
                    ✅ تأكيد السداد
                  </button>
                </div>
              </div>
            )}

            <div className="max-h-40 overflow-y-auto space-y-1">
              {(f.payments || []).map(p => (
                <div
                  key={p.id}
                  className="flex justify-between bg-slate-950 p-2 rounded"
                >
                  <span>
                    شهر {p.month}: <b>{p.amount} ج.م</b>
                  </span>
                  <div className="flex gap-2">
                    <span className="text-slate-400">{p.paidDate}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setF({
                          ...f,
                          payments: f.payments.filter(x => x.id !== p.id),
                        })
                      }
                      className="text-red-400"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'utils' && (
          <UtilitiesSection
            records={f.utilities || []}
            onChange={u => setF({ ...f, utilities: u })}
          />
        )}

        {tab === 'maint' && (
          <div className="space-y-2 text-xs">
            <div className="grid grid-cols-3 gap-2">
              <input
                value={mt}
                onChange={e => setMt(e.target.value)}
                placeholder="بيان الصيانة..."
                className="p-2 rounded bg-slate-950 border border-slate-700"
              />
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                value={mc}
                onChange={e => setMc(toEnDigits(e.target.value))}
                placeholder="التكلفة"
                className="p-2 rounded bg-slate-950 border border-slate-700"
              />
              <button
                type="button"
                onClick={() => {
                  const costNum = Number(toEnDigits(mc)) || 0;
                  if (!mt || !costNum) return;
                  setF({
                    ...f,
                    maintenances: [
                      {
                        id: Date.now().toString(),
                        title: mt,
                        cost: costNum,
                        date: getTodayLocal(),
                      },
                      ...(f.maintenances || []),
                    ],
                  });
                  setMt('');
                  setMc('');
                }}
                className="bg-amber-500 text-slate-950 rounded font-bold"
              >
                + صيانة
              </button>
            </div>
            <div className="max-h-40 overflow-y-auto space-y-1">
              {(f.maintenances || []).map(m => (
                <div
                  key={m.id}
                  className="flex justify-between bg-slate-950 p-2 rounded"
                >
                  <span>
                    {m.title} ({m.date})
                  </span>
                  <span className="text-red-400">{m.cost} ج.م</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex justify-between pt-2 border-t border-slate-800">
          <button
            type="button"
            onClick={handleDeleteUnit}
            className="px-3 py-1.5 rounded bg-red-500/20 text-red-400 text-xs"
          >
            🗑️ حذف
          </button>
          {isLocked ? (
            <button
              type="button"
              onClick={() => setIsLocked(false)}
              className="px-4 py-1.5 rounded bg-sky-500 text-slate-950 font-bold text-xs"
            >
              ✏️ تعديل البيانات
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSave}
              className="px-5 py-1.5 rounded bg-amber-500 text-slate-950 font-bold text-xs"
            >
              💾 حفظ وتجميد الملف
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
