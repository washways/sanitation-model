import React, { useEffect, useState } from 'react';
import { CostInfo } from '../utils/costInfo';

/**
 * Panel opened by clicking or tapping a chart bar: a drawer on the right on wide screens, a bottom sheet on
 * phones. Links inside it can be clicked, which a hover tooltip does not allow.
 */
export const InfoDrawer: React.FC<{ title: string; subtitle?: string; onClose: () => void; children: React.ReactNode }> = ({ title, subtitle, onClose, children }) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 bg-slate-900/30" onClick={onClose} />
      <div className="absolute bg-white border-line flex flex-col
        inset-x-0 bottom-0 max-h-[75dvh] rounded-t-xl border-t pb-[var(--bottom-inset,0px)]
        sm:inset-y-0 sm:right-0 sm:left-auto sm:w-[420px] sm:max-h-none sm:rounded-none sm:border-l sm:border-t-0">
        <div className="flex items-start justify-between gap-3 px-5 pt-4 pb-3 border-b border-line">
          <div>
            <h2 className="font-bold text-brand-dark">{title}</h2>
            {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
          </div>
          <button type="button" onClick={onClose} className="text-slate-500 hover:text-brand-dark text-xl leading-none px-1" aria-label="Close">×</button>
        </div>
        <div className="overflow-y-auto px-5 py-4 space-y-4 text-sm">{children}</div>
      </div>
    </div>
  );
};

/** Method, reasoning and links for one category. */
export const CostInfoBlock: React.FC<{
  info: CostInfo;
  value?: string;
  onOpenEvidence?: (anchor: string) => void;
  collapsible?: boolean;
  defaultOpen?: boolean;
}> = ({ info, value, onOpenEvidence, collapsible = false, defaultOpen = true }) => {
  const [open, setOpen] = useState(defaultOpen);
  const header = (
    <div className="flex items-baseline justify-between gap-3">
      <span className="font-semibold text-slate-800">
        {info.title}
        {info.tier && <span className="ml-2 text-[10px] font-bold uppercase tracking-wide text-slate-500">{info.tier}</span>}
      </span>
      {value && <span className="font-mono text-slate-700 shrink-0">{value}</span>}
    </div>
  );
  return (
    <div className="border-b border-line pb-3 last:border-b-0">
      {collapsible
        ? <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="w-full text-left">{header}
            <span className="text-[11px] text-brand-primary">{open ? 'Hide method and sources ▲' : 'Method and sources ▼'}</span></button>
        : header}
      {open && (
        <div className="mt-2 space-y-2 text-xs text-slate-600 leading-relaxed">
          <p><span className="font-semibold text-slate-700">How it is calculated. </span>{info.method}</p>
          {info.why && <p><span className="font-semibold text-slate-700">Why. </span>{info.why}</p>}
          {info.sources.length > 0 && (
            <div>
              <p className="font-semibold text-slate-700">Evidence</p>
              <ul className="list-disc pl-4">
                {info.sources.map((s) => (
                  <li key={s.id}><a href={s.link} target="_blank" rel="noreferrer" className="text-brand-primary underline">{s.short}</a></li>
                ))}
              </ul>
            </div>
          )}
          <div className="flex flex-wrap gap-x-3 gap-y-1">
            {info.docs.map((d) => (
              <a key={d.link} href={d.link} target="_blank" rel="noreferrer" className="text-brand-primary underline">{d.short}</a>
            ))}
            {onOpenEvidence && (
              <button type="button" onClick={() => onOpenEvidence(info.evidenceAnchor)} className="text-brand-primary underline">
                Open in the Evidence tab
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
