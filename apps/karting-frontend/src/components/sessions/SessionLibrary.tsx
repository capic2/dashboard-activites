import { CalendarDays, Check, ChevronDown, Film, LoaderCircle, MapPin, Search, Timer, Trash2 } from 'lucide-react';
import type { KartingSession } from '../../api';
import { formatDuration } from './SessionSummary';

type Props = {
  sessions: KartingSession[];
  filtered: KartingSession[];
  selectedId: string | null;
  search: string;
  deletingId: string | null;
  onSearch: (value: string) => void;
  onSelect: (id: string) => void;
  onDelete: (session: KartingSession) => void;
  onImportClick: () => void;
};

const isBusy = (session: KartingSession) => ['queued', 'processing'].includes(session.render_status) || ['queued', 'uploading'].includes(session.youtube_status);

export function SessionLibrary({ sessions, filtered, selectedId, search, deletingId, onSearch, onSelect, onDelete, onImportClick }: Props) {
  return <div className="session-list-panel panel">
      <div className="panel-heading"><div><div className="eyebrow">BIBLIOTHÈQUE</div><h2>Runs récents <span className="muted-count">{sessions.length}</span></h2></div></div>
      <div className="search-box"><Search size={16} /><input placeholder="Rechercher une session…" value={search} onChange={event => onSearch(event.target.value)} /></div>
      <div className="session-list">
        {filtered.map((item, index) => <div key={item.id} className={`session-row ${selectedId === item.id ? 'selected' : ''}`}>
          <button className="session-card" onClick={() => onSelect(item.id)}>
            <div className="session-thumb"><Film size={20} /><span>{String(index + 1).padStart(2, '0')}</span></div><div className="session-card-copy"><b>{item.title.replaceAll('_', ' ')}</b><span className="run-meta"><span><CalendarDays size={11} /> {item.run_at ? new Date(item.run_at).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }) : 'Date à renseigner'}</span><span><MapPin size={11} /> {item.track || 'Circuit à renseigner'}</span><span><Timer size={11} /> {formatDuration(item.duration_seconds)}</span></span><div className="session-tags"><span className={item.csv_path ? 'tag good' : 'tag'}>{item.csv_path ? <Check size={11} /> : <span className="tag-dot" />} MyChron</span><span className={item.osv_paths.length ? 'tag good' : 'tag'}>{item.osv_paths.length ? <Check size={11} /> : <span className="tag-dot" />} OSV</span>{item.gpx_path && <span className="tag good"><Check size={11} /> GPX</span>}</div></div><ChevronDown className="session-chevron" size={15} />
          </button>
          <button className="icon-button delete-session" onClick={() => onDelete(item)} disabled={deletingId === item.id || isBusy(item)} title={isBusy(item) ? 'Annule le rendu ou l’envoi en cours avant de supprimer' : 'Supprimer le run'} aria-label={`Supprimer ${item.title.replaceAll('_', ' ')}`}>
            {deletingId === item.id ? <LoaderCircle className="spin" size={15} /> : <Trash2 size={15} />}
          </button>
        </div>)}
        {!filtered.length && (sessions.length === 0
          ? <div className="empty-list"><div className="empty-graphic"><Film size={25} /></div><b>Aucun run importé</b><span>Choisis le dossier du run MyChron pour créer ta première session.</span><button className="secondary small" onClick={onImportClick}>Importer un dossier</button></div>
          : <div className="empty-list"><div className="empty-graphic"><Search size={25} /></div><b>Aucun résultat</b><span>Aucun run ne correspond à « {search} ».</span><button className="secondary small" onClick={() => onSearch('')}>Effacer la recherche</button></div>)}
      </div>
      <div className="library-foot"><span className="live-dot" /> Lecture depuis le serveur média</div>
  </div>;
}
