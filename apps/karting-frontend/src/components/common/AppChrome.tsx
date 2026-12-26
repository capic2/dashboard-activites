import type React from 'react';
import { useEffect, useMemo, useState } from 'react';
import { ExternalLink, RefreshCw } from 'lucide-react';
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
  const [selectedBaseVersion, setSelectedBaseVersion] = useState('');
  const [publishedVersions, setPublishedVersions] = useState<string[]>([]);
  const [versionsLoading, setVersionsLoading] = useState(false);
  const [versionsError, setVersionsError] = useState(false);

  useEffect(() => {
    if (!open) return;

    const controller = new AbortController();
    setVersionsLoading(true);
    setVersionsError(false);

    const loadVersions = async (url: string, versions: string[] = []): Promise<string[]> => {
      const response = await fetch(url, {
        signal: controller.signal,
        headers: { Accept: 'application/vnd.github+json' },
      });
      if (!response.ok) throw new Error('Could not load published versions');
      const releases: unknown = await response.json();
      if (!Array.isArray(releases)) throw new Error('Invalid releases response');
      versions.push(...releases.flatMap((release: unknown) => {
        if (!release || typeof release !== 'object') return [];
        const item = release as Record<string, unknown>;
        if (
          typeof item.tag_name !== 'string' ||
          !/^deploy\/\d{4}\.\d{2}\.\d{2}\.\d+$/u.test(item.tag_name) ||
          item.draft !== false ||
          item.prerelease !== false
        ) return [];
        return [item.tag_name.slice('deploy/'.length)];
      }));
      const nextPage = response.headers.get('Link')?.match(/<([^>]+)>; rel="next"/u)?.[1];
      return nextPage ? loadVersions(nextPage, versions) : versions;
    };

    loadVersions('https://api.github.com/repos/capic2/dashboard-activites/releases?per_page=100')
      .then(versions => setPublishedVersions(versions))
      .catch(error => {
        if ((error as Error).name !== 'AbortError') setVersionsError(true);
      })
      .finally(() => {
        if (!controller.signal.aborted) setVersionsLoading(false);
      });

    return () => controller.abort();
  }, [open]);

  const earlierVersions = useMemo(
    () => publishedVersions
      .filter(version => isNewerVersion(appVersion.version, version))
      .sort((left, right) => {
        if (isNewerVersion(left, right)) return -1;
        if (isNewerVersion(right, left)) return 1;
        return 0;
      }),
    [appVersion.version, publishedVersions],
  );
  const compareVersion = earlierVersions.includes(selectedBaseVersion)
    ? selectedBaseVersion
    : earlierVersions[0] ?? '';
  const comparisonUrl = compareVersion
    ? `https://github.com/capic2/dashboard-activites/compare/deploy/${compareVersion}...deploy/${appVersion.version}`
    : null;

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
    {open && <dialog open aria-modal="true" className="version-modal-backdrop" aria-label="Informations de version">
      <section className="version-modal" aria-labelledby="version-title">
        <button className="modal-close icon-button" onClick={() => setOpen(false)} aria-label="Fermer">×</button>
        <div className="eyebrow">INFORMATIONS DE VERSION</div>
        <h2 id="version-title">Version {appVersion.version}</h2>
        <p>Déployée le {appVersion.build_date} · build {appVersion.build_number}</p>
        {appVersion.release_notes_url
          ? <a href={appVersion.release_notes_url} target="_blank" rel="noreferrer">Voir les notes de version <ExternalLink size={13} /></a>
          : <p>Aucun récapitulatif n’est disponible pour cette version.</p>}
        <section className="version-comparison">
          <label htmlFor="version-comparison-base">Comparer avec la version</label>
          <p>Choisissez la version de départ de la comparaison.</p>
          <select
            id="version-comparison-base"
            value={compareVersion}
            onChange={event => setSelectedBaseVersion(event.target.value)}
            disabled={versionsLoading || earlierVersions.length === 0}
          >
            {versionsLoading && <option value="">Chargement des versions…</option>}
            {!versionsLoading && !versionsError && earlierVersions.length === 0 && (
              <option value="">Aucune version précédente</option>
            )}
            {earlierVersions.map(version => <option key={version} value={version}>{version}</option>)}
          </select>
          {versionsError && <output>Impossible de charger les versions publiées.</output>}
          {comparisonUrl && (
            <a href={comparisonUrl} target="_blank" rel="noopener noreferrer">
              Voir le différentiel <ExternalLink size={13} />
            </a>
          )}
        </section>
      </section>
    </dialog>}
  </>;
}

export function FlagIcon() { return <span className="checkered" aria-hidden="true">▧</span>; }
export function ArrowRightIcon() { return <span aria-hidden="true">↗</span>; }
