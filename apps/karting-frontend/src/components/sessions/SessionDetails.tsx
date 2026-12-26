import { useEffect, useState } from 'react';
import { CalendarDays, LoaderCircle, MapPin, Pencil, Save } from 'lucide-react';
import { api, type KartingSession } from '../../api';

function localDateTime(value: string | null) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 16);
}

export function SessionDetails({ session, onSaved, onError }: { session: KartingSession; onSaved: (updated: KartingSession) => void; onError: (message: string) => void }) {
  const [runAt, setRunAt] = useState(localDateTime(session.run_at));
  const [track, setTrack] = useState(session.track ?? '');
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  useEffect(() => { setRunAt(localDateTime(session.run_at)); setTrack(session.track ?? ''); }, [session.id, session.run_at, session.track]);
  function cancel() {
    setRunAt(localDateTime(session.run_at));
    setTrack(session.track ?? '');
    setEditing(false);
  }
  async function save() {
    setSaving(true);
    const savedRunAt = runAt === localDateTime(session.run_at)
      ? session.run_at
      : runAt ? new Date(runAt).toISOString() : null;
    try { onSaved(await api.sessionDetails(session.id, { run_at: savedRunAt, track })); setEditing(false); }
    catch (error) { onError((error as Error).message); }
    finally { setSaving(false); }
  }
  const date = session.run_at
    ? new Date(session.run_at).toLocaleString('fr-FR', { dateStyle: 'full', timeStyle: 'short' })
    : 'Date à renseigner';
  return <div className="panel grid gap-3 p-3.5">
    <div className="flex items-center justify-between gap-3 border-b border-[#292d27] pb-2.5">
      <div><div className="eyebrow">INFORMATIONS DU RUN</div><h2 className="m-0 mt-1 text-xs font-bold text-[#e2e6dc]">Date, heure et circuit</h2></div>
      {editing
        ? <div className="flex gap-2"><button className="secondary small" onClick={cancel} disabled={saving}>Annuler</button><button className="secondary small" onClick={save} disabled={saving}>{saving ? <LoaderCircle className="spin" size={13} /> : <Save size={13} />} Enregistrer</button></div>
        : <button className="secondary small" onClick={() => setEditing(true)}><Pencil size={13} /> Modifier</button>}
    </div>
    {editing ? <div className="grid grid-cols-2 items-end gap-2 max-[620px]:grid-cols-1">
      <label className="min-w-0 text-[9px] text-[#9da496]"><span className="mb-1.5 flex items-center gap-1.5 font-mono"><CalendarDays size={13} /> DATE ET HEURE</span><input className="h-[34px] w-full rounded border border-[#343a31] bg-[#111310] px-2 text-[10px] text-[#e8ecdf] focus:border-[#8ea849] focus:outline-none" type="datetime-local" value={runAt} onChange={event => setRunAt(event.target.value)} /></label>
      <label className="min-w-0 text-[9px] text-[#9da496]"><span className="mb-1.5 flex items-center gap-1.5 font-mono"><MapPin size={13} /> CIRCUIT</span><input className="h-[34px] w-full rounded border border-[#343a31] bg-[#111310] px-2 text-[10px] text-[#e8ecdf] focus:border-[#8ea849] focus:outline-none" value={track} onChange={event => setTrack(event.target.value)} placeholder="Ex. Le Mans Karting" maxLength={255} /></label>
    </div> : <dl className="m-0 grid grid-cols-2 gap-3 max-[620px]:grid-cols-1">
      <div><dt className="mb-1 flex items-center gap-1.5 text-[9px] text-[#92998b]"><CalendarDays size={13} /> DATE ET HEURE</dt><dd className="m-0 text-[11px] text-[#dce1d7]">{date}</dd></div>
      <div><dt className="mb-1 flex items-center gap-1.5 text-[9px] text-[#92998b]"><MapPin size={13} /> CIRCUIT</dt><dd className="m-0 text-[11px] text-[#dce1d7]">{session.track || 'Circuit à renseigner'}</dd></div>
    </dl>}
  </div>;
}
