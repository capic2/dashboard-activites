import { RefreshCw } from 'lucide-react';
import type { AppView } from '../../app/navigation';

export function WorkspaceHeader({ activeView, onRefresh }: { activeView: AppView; onRefresh: () => void }) {
  return <header className="topbar"><div className="breadcrumb"><span>WORKSPACE</span><b>/</b><strong>{activeView === 'sessions' ? 'SESSIONS' : 'PARAMÈTRES'}</strong>{activeView === 'global-layout' && <><b>/</b><strong>LAYOUT GLOBAL</strong></>}</div><div className="topbar-right"><div className="system-status"><span className="live-dot" /> MEDIA SERVER ONLINE</div><button className="icon-button top-user" title="Rafraîchir" onClick={onRefresh}><RefreshCw size={16} /></button></div></header>;
}
