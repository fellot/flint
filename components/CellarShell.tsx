'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, BookOpen, Check, ChevronDown, Compass, Heart, Library, LayoutGrid, LogOut, MapPin, Menu, Settings, Sparkles, Users, Wine, X } from 'lucide-react';
import type { Cellar } from '@/types/database';
import FlintMark from './FlintMark';
import { CellarMenuActionsContext, type CellarMenuActions } from './CellarMenuActions';
import AccountConfigurationDialog from './AccountConfigurationDialog';

interface Props {
  children: React.ReactNode;
  pathname: string;
  cellar: Cellar | null;
  cellars: Cellar[];
  email?: string;
  pending?: boolean;
  error?: string;
  onSwitch: (id: string) => void;
  onSignOut: () => void;
}

export default function CellarShell({ children, pathname, cellar, cellars, email, pending, error, onSwitch, onSignOut }: Props) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [configurationOpen, setConfigurationOpen] = useState(false);
  const [avatarSaved, setAvatarSaved] = useState(false);
  const [cellarActions, setCellarActions] = useState<CellarMenuActions | null>(null);
  const accountMenu = useRef<HTMLDetailsElement>(null);
  const closeConfiguration = () => {
    setConfigurationOpen(false);
    // Wait for the modal to unmount so the account control is no longer inert.
    requestAnimationFrame(() => accountMenu.current?.querySelector('summary')?.focus());
  };
  useEffect(() => {
    if (!avatarSaved) return;
    const timer = setTimeout(() => setAvatarSaved(false), 4000);
    return () => clearTimeout(timer);
  }, [avatarSaved]);
  const openManagement = (action: () => void) => {
    if (accountMenu.current) {
      accountMenu.current.open = false;
      accountMenu.current.querySelector('summary')?.focus();
    }
    action();
  };
  const sidebar = useRef<HTMLElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!menuOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusable = () => Array.from(sidebar.current?.querySelectorAll<HTMLElement>('a, button') || []);
    focusable()[0]?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
      if (event.key === 'Tab') {
        const items = focusable();
        const first = items[0];
        const last = items[items.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
      }
    };
    const onResize = () => { if (window.innerWidth > 760) setMenuOpen(false); };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onResize);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onResize);
      menuButton.current?.focus();
    };
  }, [menuOpen]);
  const pt = cellar?.locale === 'pt';
  const navigation = [
    { href: '/', label: pt ? 'Minha adega' : 'My cellar', icon: LayoutGrid },
    { href: '/cellar-journal', label: pt ? 'Diário da adega' : 'Cellar journal', icon: BookOpen },
    { href: '/cellar-essentials', label: pt ? 'Essenciais da adega' : 'Cellar essentials', icon: Library },
    { href: '/wine-map', label: pt ? 'Mapa de vinhos' : 'Wine map', icon: Compass },
    { href: '/sommelier', label: 'Sommelier', icon: Sparkles },
    { href: '/my-palate', label: pt ? 'Meu paladar' : 'My palate', icon: Heart },
    { href: '/wine-trivia', label: pt ? 'Quiz de vinhos' : 'Wine trivia', icon: Wine },
  ];
  const pageName = navigation.find(item => item.href === pathname)?.label || 'Flint Cellar';
  return <CellarMenuActionsContext.Provider value={setCellarActions}><div className="flint-shell">
    <a className="flint-skip" href="#main-content">{pt ? 'Ir para o conteúdo' : 'Skip to content'}</a>
    <aside ref={sidebar} className={`flint-sidebar ${menuOpen ? 'is-open' : ''}`}>
      <button className="mobile-sidebar-close icon-button" onClick={() => setMenuOpen(false)} aria-label={pt ? 'Fechar navegação' : 'Close navigation'}><X size={18} /></button>
      <Link href="/" className="flint-brand" aria-label="Flint Cellar"><FlintMark /><span>flint<span className="brand-period">.</span><small>THE PERSONAL CELLAR</small></span></Link>
      <p className="sidebar-label">{pt ? 'SEU ESPAÇO' : 'THE COLLECTION'}</p>
      <nav aria-label={pt ? 'Navegação principal' : 'Main navigation'}>
        {navigation.map(({ href, label, icon: Icon }, index) => <div key={href}>
          {index === 2 && <p className="sidebar-label discover-label">{pt ? 'DESCUBRA' : 'BEYOND THE CELLAR'}</p>}
          <Link href={href} onClick={() => setMenuOpen(false)} className={`sidebar-link ${pathname === href ? 'active' : ''}`} aria-current={pathname === href ? 'page' : undefined}><Icon size={18} strokeWidth={1.5} /><span>{label}</span>{pathname === href && <span className="nav-active-dot" />}</Link>
        </div>)}
      </nav>
      <div className="sidebar-note"><span className="sidebar-vintage-mark" aria-hidden="true"><Wine size={29} strokeWidth={1} /></span><p>{pt ? 'A vida é curta.\nAbra o vinho.' : 'Life is short.\nOpen the good one.'}</p><span>{pt ? 'NOTAS DA ADEGA · FLINT' : 'CELLAR NOTES · FLINT'}</span></div>
      <div className="sidebar-bottom"><span className="live-dot" />{pt ? 'Sua coleção, bem guardada.' : 'Your collection, well kept.'}</div>
    </aside>
    {menuOpen && <button className="sidebar-backdrop" aria-label={pt ? 'Fechar menu' : 'Close menu'} onClick={() => setMenuOpen(false)} />}
    <div className="flint-main">
      <header className="flint-topbar">
        <div className="topbar-path"><button ref={menuButton} className="mobile-menu icon-button" aria-label={menuOpen ? 'Close navigation' : 'Open navigation'} aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X size={20} /> : <Menu size={20} />}</button><span className="topbar-brand">flint.</span><span className="path-divider">/</span><span>{pageName}</span></div>
        <div className="topbar-account">
          <span className="cellar-indicator"><span className="live-dot" />{pt ? 'Adega pessoal' : 'Personal cellar'}</span>
          <details ref={accountMenu} className="account-menu"><summary><span className="account-avatar">{(email || cellar?.name || 'F').slice(0, 1).toUpperCase()}</span><span className="account-name">{cellar?.name || 'Flint Cellar'}</span><ChevronDown size={14} /></summary>
            <div className="account-dropdown">{email && <p>{email}</p>}{cellars.length > 1 && <label>{pt ? 'Sua adega' : 'Your cellar'}<select value={cellar?.id || ''} disabled={pending} onChange={event => onSwitch(event.target.value)}>{cellars.map(item => <option value={item.id} key={item.id}>{item.name}</option>)}</select></label>}
              {cellarActions && <div className="account-management" aria-label={pt ? 'Gerenciar adega' : 'Manage cellar'}>
                <button type="button" disabled={pending} onClick={() => openManagement(cellarActions.storage)}><MapPin size={15} />{pt ? 'Adegas' : 'Wine fridges'}</button>
                <button type="button" disabled={pending} onClick={() => openManagement(cellarActions.people)}><Users size={15} />{pt ? 'Pessoas' : 'People'}</button>
              </div>}
              {cellar && <Link href="/my-palate" className="account-palate-link" onClick={() => { if (accountMenu.current) accountMenu.current.open = false; }}><Heart size={15} />{pt ? 'Meu paladar' : 'My palate'}</Link>}
              <button type="button" className="account-configuration" disabled={pending} onClick={() => openManagement(() => { setAvatarSaved(false); setConfigurationOpen(true); })}><Settings size={15} />{pt ? 'Configurações' : 'Configuration'}</button>
              <button disabled={pending} onClick={onSignOut}><LogOut size={15} />{pt ? 'Sair' : 'Sign out'}</button></div>
          </details>
        </div>
      </header>
      {error && <div role="alert" className="flint-alert shell-alert">{error}</div>}
      <div id="main-content">{children}</div>
      <footer className="flint-footer"><span>flint<span className="brand-period">.</span></span><p>{pt ? 'Colecione momentos. Saboreie histórias.' : 'Collect moments. Savor stories.'}</p><Link href="/wine-trivia">{pt ? 'Algo para descobrir' : 'Something to discover'}<ArrowUpRight size={14} /></Link></footer>
    </div>
    {configurationOpen && <AccountConfigurationDialog pt={pt} onClose={closeConfiguration} onSaved={() => { closeConfiguration(); setAvatarSaved(true); }} />}
    {avatarSaved && <div className="flint-toast" role="status"><Check size={17} />{pt ? 'Sua companhia está pronta. Avatar salvo.' : 'Good company, sorted. Avatar saved.'}<button type="button" onClick={() => setAvatarSaved(false)} aria-label={pt ? 'Dispensar notificação' : 'Dismiss notification'}><X size={15} /></button></div>}
  </div></CellarMenuActionsContext.Provider>;
}
