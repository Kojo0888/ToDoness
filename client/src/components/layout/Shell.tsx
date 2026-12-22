import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useState } from 'react';
import { Redirect, Route, Switch } from 'wouter';
import { getInbox } from '../../data/queries';
import { browserStorage, homeOf, readLastModule } from '../../lib/modules';
import { readMenuHidden, saveMenuHidden } from '../../lib/menuHidden';
import { db } from '../../app/container';
import type { StoredUser } from '../../services/session';
import { t } from '../../app/strings';
import { Admin } from '../account/Admin';
import { CalendarPage } from '../calendar/CalendarPage';
import { EventPage } from '../calendar/EventPage';
import { ManageCalendars } from '../calendar/ManageCalendars';
import { PublicCalendarsPage } from '../calendar/PublicCalendarsPage';
import { DragAndDrop } from '../common/DragAndDrop';
import { ListPage } from '../lists/ListPage';
import { NoteDetailPage } from '../notes/NoteDetailPage';
import { NotesPage } from '../notes/NotesPage';
import { PublicNotesPage } from '../notes/PublicNotesPage';
import { ManagePlans } from '../plan/ManagePlans';
import { ActivityPage } from '../plan/ActivityPage';
import { PlanPage } from '../plan/PlanPage';
import { PlansHome } from '../plan/PlansHome';
import { PublicPlansPage } from '../plan/PublicPlansPage';
import { PublicListPage } from '../public/PublicListPage';
import { Reminders } from '../account/Reminders';
import { RecoveryDialog } from '../account/RecoveryDialog';
import { Settings } from '../account/Settings';
import { ModuleSwitch } from './ModuleSwitch';
import { ManageLists } from '../lists/ManageLists';
import { Sidebar } from './Sidebar';
import { ToastProvider } from '../common/Toast';

/** The start address: opens the module used last on this device (FR-86). */
function Start() {
  return <Redirect to={homeOf(readLastModule(browserStorage()))} replace />;
}

/** The start of the Tasks module: the Inbox. */
function Home() {
  const inbox = useLiveQuery(async () => (await getInbox(db)) ?? null, []);
  if (!inbox) return <p className="empty">{inbox === null ? t.list.notFound : t.loading}</p>;
  return <Redirect to={`/l/${inbox.id}`} replace />;
}

/** The app once someone is logged in: sidebar plus the selected page. */
export function Shell({ user }: { user: StoredUser }) {
  const [menuOpen, setMenuOpen] = useState(false);
  // Only has an effect on a phone held horizontally, where the button shows (FR-264).
  const [menuHidden, setMenuHidden] = useState(() => readMenuHidden(browserStorage()));
  function toggleMenuHidden() {
    saveMenuHidden(browserStorage(), !menuHidden);
    setMenuHidden(!menuHidden);
  }

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMenuOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  return (
    <ToastProvider>
      <DragAndDrop>
        <div className={`shell${menuHidden ? ' menu-hidden' : ''}`}>
          <header className="topbar">
            <button
              type="button"
              className="menu-button"
              aria-label={t.nav.menu}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen(!menuOpen)}
            >
              <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
                <path
                  d="M4 6h16M4 12h16M4 18h16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </button>
            <span className="topbar-title">{t.appName}</span>
          </header>
          {menuOpen && (
            <button
              type="button"
              className="scrim"
              tabIndex={-1}
              aria-label={t.nav.menu}
              onClick={() => setMenuOpen(false)}
            />
          )}
          <button
            type="button"
            className="menu-toggle"
            aria-label={menuHidden ? t.nav.showMenu : t.nav.hideMenu}
            title={menuHidden ? t.nav.showMenu : t.nav.hideMenu}
            aria-expanded={!menuHidden}
            onClick={toggleMenuHidden}
          >
            <span aria-hidden="true">{menuHidden ? '»' : '«'}</span>
          </button>
          <RecoveryDialog />
          <Sidebar user={user} open={menuOpen} onNavigate={() => setMenuOpen(false)} />
          <main className="content">
            <Reminders />
            <Switch>
              <Route path="/l/:listId/t/:todoId">
                {(p) => <ListPage key={p.listId} listId={p.listId} todoId={p.todoId} />}
              </Route>
              <Route path="/public/:listId/t/:todoId">
                {(p) => <PublicListPage key={p.listId} listId={p.listId} todoId={p.todoId} />}
              </Route>
              <Route path="/public/:listId">
                {(p) => <PublicListPage key={p.listId} listId={p.listId} />}
              </Route>
              <Route path="/l/:listId">
                {(p) => <ListPage key={p.listId} listId={p.listId} />}
              </Route>
              <Route path="/lists/manage">
                <ManageLists />
              </Route>
              <Route path="/notes/public">
                <PublicNotesPage />
              </Route>
              <Route path="/notes/manage">
                <ManageLists module="notes" />
              </Route>
              <Route path="/notes/l/:listId">
                {(p) => <NotesPage key={p.listId} listId={p.listId} />}
              </Route>
              <Route path="/notes/n/:noteId">
                {(p) => <NoteDetailPage key={p.noteId} noteId={p.noteId} />}
              </Route>
              <Route path="/notes">
                <NotesPage key="mine" />
              </Route>
              <Route path="/plan/:planId/activity/:activityId">
                {(p) => (
                  <ActivityPage key={p.activityId} planId={p.planId} activityId={p.activityId} />
                )}
              </Route>
              <Route path="/plan/:planId">
                {(p) => <PlanPage key={p.planId} planId={p.planId} />}
              </Route>
              <Route path="/plans/public">
                <PublicPlansPage />
              </Route>
              <Route path="/plans/manage">
                <ManagePlans />
              </Route>
              <Route path="/plans">
                <PlansHome />
              </Route>
              <Route path="/calendar/e/:eventId">
                {(p) => <EventPage key={p.eventId} eventId={p.eventId} />}
              </Route>
              <Route path="/calendar/new">
                <EventPage />
              </Route>
              <Route path="/calendar/public">
                <PublicCalendarsPage />
              </Route>
              <Route path="/calendar/manage">
                <ManageCalendars />
              </Route>
              <Route path="/calendar">
                <CalendarPage />
              </Route>
              <Route path="/tasks">
                <Home />
              </Route>
              <Route path="/settings">
                <Settings user={user} />
              </Route>
              <Route path="/admin">
                {user.role === 'admin' ? <Admin user={user} /> : <Redirect to="/" replace />}
              </Route>
              <Route>
                <Start />
              </Route>
            </Switch>
          </main>
          <ModuleSwitch variant="tabbar" />
        </div>
      </DragAndDrop>
    </ToastProvider>
  );
}
