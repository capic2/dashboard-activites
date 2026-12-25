import type React from 'react';
import { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { api } from '../../api';
import type { AppVersion } from '../../api';

export function isNewerVersion(candidate: string, current: string) {
  const candidateParts = candidate.split('.').map(Number);
  const currentParts = current.split('.').map(Number);
  if ([...candidateParts, ...currentParts].some(part => !Number.isInteger(part))) return false;
  for (let index = 0; index < Math.max(candidateParts.length, currentParts.length); index++) {
    const difference = (candidateParts[index] ?? 0) - (currentParts[index] ?? 0);
    if (difference !== 0) return difference > 0;
  }
  return false;
}

export function AppUpdateBanner({ version, onReload }: { version: string; onReload: () => void }) {
  return <div className="app-update-banner" role="status" aria-live="polite">
    <div><strong>Nouvelle version disponible</strong><span>La version {version} est prête.</span></div>
    <button className="primary small" onClick={onReload}><RefreshCw size={14} /> Actualiser</button>
  </div>;
}

export function Login({ onLogin, appVersion }: { onLogin: () => void; appVersion: AppVersion | null }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  async function submit(event: React.FormEvent) {
    event.preventDefault(); setLoading(true); setError('');
    try { await api.login(email, password); onLogin(); } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  }
  return <main className="login-page"><div className="login-card">
    <div className="brand-mark large"><FlagIcon /></div><div className="eyebrow">ESPACE PILOTE · PRIVÉ</div>
    <h1>Prêt pour la<br /><em>prochaine session.</em></h1><p>Connecte-toi pour retrouver tes vidéos et tes rendus karting.</p>
    <form onSubmit={submit} className="login-form"><label>Adresse e-mail<input type="email" value={email} onChange={e => setEmail(e.target.value)} required autoComplete="username" /></label>
      <label>Mot de passe<input type="password" value={password} onChange={e => setPassword(e.target.value)} required autoComplete="current-password" /></label>
      {error && <div className="form-error">{error}</div>}<button className="primary wide" disabled={loading}>{loading ? 'Connexion…' : 'Ouvrir mon espace'} <ArrowRightIcon /></button>
    </form><div className="login-foot"><span className="live-dot" /> Session locale sécurisée</div>
  </div>{appVersion && <VersionBadge appVersion={appVersion} />}</main>;
}

export function VersionBadge({ appVersion }: { appVersion: AppVersion }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [open]);
  return <>
    <button className="version-badge" onClick={() => setOpen(true)} aria-haspopup="dialog">
      Version {appVersion.version}
    </button>
    {open && <div className="modal-backdrop" onClick={() => setOpen(false)}>
      <section className="version-modal" role="dialog" aria-modal="true" aria-labelledby="version-title" onClick={event => event.stopPropagation()}>
        <button className="modal-close icon-button" onClick={() => setOpen(false)} aria-label="Fermer">×</button>
        <div className="eyebrow">INFORMATIONS DE VERSION</div>
        <h2 id="version-title">Version {appVersion.version}</h2>
        <p>Déployée le {appVersion.build_date} · build {appVersion.build_number}</p>
        {appVersion.release_notes_url
          ? <a href={appVersion.release_notes_url} target="_blank" rel="noreferrer">Voir le commit ↗</a>
          : <p>Aucun récapitulatif n’est disponible pour cette version.</p>}
      </section>
    </div>}
  </>;
}

export function FlagIcon() { return <span className="checkered" aria-hidden="true">▧</span>; }
export function ArrowRightIcon() { return <span aria-hidden="true">↗</span>; }
