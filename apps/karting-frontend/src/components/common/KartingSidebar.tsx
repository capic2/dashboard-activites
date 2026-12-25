import { Activity, Settings, Settings2, SquarePlay, LogOut } from 'lucide-react';
import type { AppView } from '../../app/navigation';
import { ArrowRightIcon, FlagIcon } from './AppChrome';

type Props = {
  user: string;
  sessionCount: number;
  connected: boolean;
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  onConnectYoutube: () => void;
  onLogout: () => void;
};

export function KartingSidebar({ user, sessionCount, connected, activeView, onNavigate, onConnectYoutube, onLogout }: Props) {
  return <aside className="sidebar">
    <div className="brand"><div className="brand-mark"><FlagIcon /></div><div><b>GRIDLINE</b><span>KARTING LAB</span></div></div>
    <div className="side-label">ESPACE DE TRAVAIL</div>
    <button className={`nav-item ${activeView === 'sessions' ? 'active' : ''} max-[820px]:!flex max-[820px]:justify-center max-[820px]:text-[0px] max-[820px]:px-3 max-[820px]:py-3`} onClick={() => onNavigate('sessions')} aria-label="Sessions"><Activity size={17} /> Sessions <span className="nav-count">{sessionCount}</span></button>
    <button className={`nav-item ${activeView === 'settings' || activeView === 'global-layout' ? 'active' : ''} max-[820px]:!flex max-[820px]:justify-center max-[820px]:text-[0px] max-[820px]:px-3 max-[820px]:py-3`} onClick={() => onNavigate('settings')} aria-label="Paramètres"><Settings size={17} /> Paramètres</button>
    <div className="sidebar-spacer" />
    <div className="integrations">
      <div className="integration-head"><span>INTÉGRATIONS</span><Settings2 size={14} /></div>
      <div className="integration-row"><span className="integration-icon"><SquarePlay size={15} /></span><span>YouTube</span><span className={`connection ${connected ? 'on' : ''}`}>{connected ? 'Connecté' : 'À connecter'}</span></div>
      {!connected && <button className="connect-link" onClick={onConnectYoutube}>Connecter la chaîne <ArrowRightIcon /></button>}
    </div>
    <div className="profile"><div className="avatar">{user.slice(0, 1).toUpperCase()}</div><div className="profile-copy"><b>{user}</b><span>Compte personnel</span></div><button title="Déconnexion" className="icon-button" onClick={onLogout}><LogOut size={16} /></button></div>
  </aside>;
}
