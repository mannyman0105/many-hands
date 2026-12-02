import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase.js';
import { COMMUNITY_NAME } from '../firebase.config.js';
import { useAuth } from '../lib/auth.jsx';
import { useData, useOnline } from '../lib/data.jsx';
import { useAction } from '../lib/errors.js';
import { adminDeleteIssue, kickMember, unbanMember } from '../lib/api.js';
import { ASSISTANT_ENABLED } from '../assistant/config.js';
import { chatError } from '../assistant/messages.js';
import { searchAdminWithAI } from '../assistant/admin-search.js';
import { TopBar } from '../components/Layout.jsx';
import { Avatar, ConfirmRow, ErrorNote, StatusBadge, formatWhen } from '../components/ui.jsx';
import VoiceInput from '../components/VoiceInput.jsx';
import { taskPath } from '../components/cards.jsx';

// Only admins can read these two collections' full lists, so they load here rather than in DataProvider.
function useCollectionIds(name) {
  const [rows, setRows] = useState(null);
  useEffect(() => onSnapshot(
    collection(db, name),
    (s) => setRows(s.docs.map((d) => ({ id: d.id, ...d.data() }))),
    (error) => {
      console.error(error);
      setRows([]);
    },
  ), [name]);
  return rows;
}

function MemberRow({ member, isSelf, isOtherAdmin, heldTaskIds }) {
  const { user } = useAuth();
  const [confirming, setConfirming] = useState(false);
  const { busy, error, run } = useAction();
  const held = heldTaskIds.length;

  return (
    <li className="admin-row">
      <Link to={isSelf ? '/me' : `/members/${member.id}`} className="admin-row-main">
        <Avatar id={member.id} name={member.name} size={40} />
        <span className="admin-row-text">
          <strong>{member.name}</strong>
          <span className="wrap">{member.email}</span>
        </span>
      </Link>
      <div className="admin-row-actions">
        {isSelf && <span className="badge tone-accent">You</span>}
        {isOtherAdmin && <span className="badge tone-orphan">Admin</span>}
        {!isSelf && !isOtherAdmin && !confirming && (
          <button type="button" className="textlink danger" onClick={() => setConfirming(true)}>Kick</button>
        )}
      </div>
      {confirming && (
        <ConfirmRow
          question={`Remove ${member.name}? They won't be able to use the app.${held ? ` Their ${held} ${held === 1 ? 'task goes' : 'tasks go'} back to Unclaimed.` : ''}`}
          confirmLabel="Kick"
          cancelLabel="Cancel"
          busy={busy}
          onConfirm={() => run(() => kickMember(user.uid, member, heldTaskIds))}
          onCancel={() => setConfirming(false)}
        />
      )}
      <ErrorNote>{error}</ErrorNote>
    </li>
  );
}

function BanRow({ ban }) {
  const { busy, error, run } = useAction();
  return (
    <li className="admin-row">
      <div className="admin-row-main">
        <Avatar id={ban.id} name={ban.name} size={40} />
        <span className="admin-row-text">
          <strong>{ban.name || 'Unknown member'}</strong>
          <span className="wrap">{ban.email}</span>
          <span>Removed {formatWhen(ban.createdAt).toLowerCase()}</span>
        </span>
      </div>
      <div className="admin-row-actions">
        <button type="button" className="textlink" disabled={busy} onClick={() => run(() => unbanMember(ban))}>
          {busy ? 'Letting back in…' : 'Let back in'}
        </button>
      </div>
      <ErrorNote>{error}</ErrorNote>
    </li>
  );
}

function IssueRow({ issue, taskIds, ownerName }) {
  const [confirming, setConfirming] = useState(false);
  const { busy, error, run } = useAction();
  const count = taskIds.length;

  return (
    <li className="admin-row">
      <Link to={`/issues/${issue.id}`} className="admin-row-main">
        <span className="admin-row-text">
          <strong>{issue.title}</strong>
          <span>By {ownerName} · {count} {count === 1 ? 'task' : 'tasks'}</span>
        </span>
      </Link>
      <div className="admin-row-actions">
        <StatusBadge status={issue.status} />
        {!confirming && (
          <>
            <Link to={`/issues/${issue.id}/edit`} className="textlink">Edit</Link>
            <button type="button" className="textlink danger" onClick={() => setConfirming(true)}>Delete</button>
          </>
        )}
      </div>
      {confirming && (
        <ConfirmRow
          question={count ? `Delete this issue and its ${count} ${count === 1 ? 'task' : 'tasks'} for everyone?` : 'Delete this issue for everyone?'}
          busy={busy}
          onConfirm={() => run(() => adminDeleteIssue(issue.id, taskIds))}
          onCancel={() => setConfirming(false)}
        />
      )}
      <ErrorNote>{error}</ErrorNote>
    </li>
  );
}

export default function Admin() {
  const { user } = useAuth();
  const { members, issues, tasks, nameOf } = useData();
  const online = useOnline();
  const admins = useCollectionIds('admins');
  const bans = useCollectionIds('bans');
  const adminIds = new Set((admins || []).map((a) => a.id));
  const [search, setSearch] = useState('');
  const [aiResults, setAiResults] = useState(null);
  const [aiQuery, setAiQuery] = useState('');
  const [aiError, setAiError] = useState('');
  const [aiBusy, setAiBusy] = useState(false);
  const searchController = useRef(null);

  useEffect(() => () => searchController.current?.abort(), []);

  const updateSearch = (value) => {
    searchController.current?.abort();
    searchController.current = null;
    setAiBusy(false);
    setAiResults(null);
    setAiQuery('');
    setAiError('');
    setSearch(value);
  };

  const searchWithAI = async (event) => {
    event.preventDefault();
    const query = search.trim();
    if (!query || aiBusy) return;
    if (!ASSISTANT_ENABLED || !online) {
      setAiError('');
      setAiResults(null);
      setAiQuery(query);
      return;
    }
    const controller = new AbortController();
    searchController.current?.abort();
    searchController.current = controller;
    setAiBusy(true);
    setAiError('');
    try {
      const results = await searchAdminWithAI(query, {
        communityName: COMMUNITY_NAME,
        userId: user.uid,
        members,
        issues,
        tasks,
      }, controller.signal);
      if (searchController.current !== controller) return;
      setAiResults(results);
      setAiQuery(query);
    } catch (error) {
      if (!controller.signal.aborted && searchController.current === controller) {
        console.error(error);
        setAiError(chatError(error));
      }
    } finally {
      if (searchController.current === controller) {
        searchController.current = null;
        setAiBusy(false);
      }
    }
  };

  const words = search.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const matches = (...values) => !words.length || words.every((word) => values
    .map((value) => String(value || '').toLowerCase()).join(' ').includes(word));
  const shownMembers = members.filter((member) => (
    aiResults ? aiResults.memberIds.has(member.id) : matches(member.name, member.email, member.phone)
  ));
  const shownBans = (bans || []).filter((ban) => matches(ban.name, ban.email));
  const shownIssues = issues.filter((issue) => (
    aiResults
      ? aiResults.issueIds.has(issue.id)
      : matches(issue.title, issue.description, nameOf(issue.ownerId))
  ));
  const shownTasks = tasks.filter((task) => {
    if (aiResults) return aiResults.taskIds.has(task.id);
    const issue = issues.find((item) => item.id === task.issueId);
    return matches(task.title, task.description, issue?.title, issue?.description, nameOf(task.assigneeId), task.assigneeId ? '' : 'unclaimed needs volunteer');
  });

  return (
    <>
      <TopBar>Admin</TopBar>
      <section className="hero enter">
        <p className="eyebrow">Admin</p>
        <h1 className="display">Keep things tidy.</h1>
        <p className="lede">Remove members who shouldn't be here, and edit or delete any issue. Other admins can't be removed from here.</p>
      </section>

      <div className="list-tools admin-search" role="search">
        <form className="issue-search-form" onSubmit={searchWithAI}>
          <div className="issue-search-row">
            <label className="sr-only" htmlFor="admin-search">Search members, issues, and tasks</label>
            <input
              id="admin-search"
              type="search"
              className="field"
              placeholder="Search members, issues, and tasks"
              value={search}
              maxLength={1000}
              onChange={(event) => updateSearch(event.target.value)}
            />
            <VoiceInput onTranscript={(text) => updateSearch(`${search}${search.trim() ? ' ' : ''}${text}`)} />
            <button type="submit" className="pill pill-sm" disabled={!search.trim() || aiBusy}>
              {aiBusy ? 'Searching…' : 'Ask AI'}
            </button>
          </div>
        </form>
        <p className="muted-sm" aria-live="polite">
          {aiResults
            ? `AI matches for “${aiQuery}”: ${shownMembers.length} members, ${shownIssues.length} issues, ${shownTasks.length} tasks`
            : `Search across ${members.length} members, ${issues.length} issues, and ${tasks.length} tasks${aiQuery ? ` for “${aiQuery}”` : ''}.`}
          {(!ASSISTANT_ENABLED || !online) && ' Ask AI uses on-device matching while the assistant is unavailable.'}
          {aiQuery && <>&nbsp;· <button type="button" className="textlink small" onClick={() => updateSearch('')}>Clear search</button></>}
        </p>
        {aiError && <p className="error-note" role="alert">{aiError}</p>}
      </div>

      <section className="band band-alt" aria-labelledby="h-admin-members">
        <div className="band-inner narrow stack-md">
          <h2 id="h-admin-members" className="headline-sm">Members.</h2>
          <ul className="admin-list">
            {shownMembers.map((m) => (
              <MemberRow
                key={m.id}
                member={m}
                isSelf={m.id === user.uid}
                isOtherAdmin={m.id !== user.uid && adminIds.has(m.id)}
                heldTaskIds={tasks.filter((t) => t.assigneeId === m.id).map((t) => t.id)}
              />
            ))}
          </ul>
          {search && shownMembers.length === 0 && <p className="empty">No members match this search.</p>}
        </div>
      </section>

      <section className="band" aria-labelledby="h-admin-removed">
        <div className="band-inner narrow stack-md">
          <h2 id="h-admin-removed" className="headline-sm">Removed.</h2>
          {bans === null ? (
            <p className="empty">Loading…</p>
          ) : shownBans.length ? (
            <ul className="admin-list">{shownBans.map((b) => <BanRow key={b.id} ban={b} />)}</ul>
          ) : (
            <p className="empty">{search ? 'No removed members match this search.' : 'Nobody has been removed.'}</p>
          )}
        </div>
      </section>

      <section className="band band-alt" aria-labelledby="h-admin-issues">
        <div className="band-inner narrow stack-md">
          <h2 id="h-admin-issues" className="headline-sm">All issues.</h2>
          {shownIssues.length ? (
            <ul className="admin-list">
              {shownIssues.map((i) => (
                <IssueRow
                  key={i.id}
                  issue={i}
                  ownerName={i.ownerId === user.uid ? 'you' : nameOf(i.ownerId)}
                  taskIds={tasks.filter((t) => t.issueId === i.id).map((t) => t.id)}
                />
              ))}
            </ul>
          ) : (
            <p className="empty">{search ? 'No issues match this search.' : 'No issues yet.'}</p>
          )}
        </div>
      </section>

      <section className="band" aria-labelledby="h-admin-tasks">
        <div className="band-inner narrow stack-md">
          <h2 id="h-admin-tasks" className="headline-sm">All tasks.</h2>
          {shownTasks.length ? (
            <ul className="admin-list">
              {shownTasks.map((task) => {
                const issue = issues.find((item) => item.id === task.issueId);
                return (
                  <li key={task.id} className="admin-row">
                    <Link to={taskPath(task)} className="admin-row-main">
                      <span className="admin-row-text">
                        <strong>{task.title}</strong>
                        <span>{issue?.title || 'Issue removed'} · {task.assigneeId ? nameOf(task.assigneeId) : 'Unclaimed'}</span>
                      </span>
                    </Link>
                    <div className="admin-row-actions"><StatusBadge status={task.status} /></div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="empty">{search ? 'No tasks match this search.' : 'No tasks yet.'}</p>
          )}
        </div>
      </section>
    </>
  );
}
