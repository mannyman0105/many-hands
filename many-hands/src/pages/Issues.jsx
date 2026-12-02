import { useEffect, useRef, useState } from 'react';
import { Link, Outlet, useMatch } from 'react-router-dom';
import { COMMUNITY_NAME } from '../firebase.config.js';
import { useData, useOnline } from '../lib/data.jsx';
import { ISSUE_VIEWS, filterIssues } from '../lib/filter.js';
import { chatError } from '../assistant/messages.js';
import { ASSISTANT_ENABLED } from '../assistant/config.js';
import { searchLocalIssues } from '../assistant/local-issue-search.js';
import { searchIssuesWithAI } from '../assistant/issue-search.js';
import { TopBar } from '../components/Layout.jsx';
import { IssueCard } from '../components/cards.jsx';
import { Segmented } from '../components/ui.jsx';
import VoiceInput from '../components/VoiceInput.jsx';

// Master-detail from 900px up. Under 900px, the list and the detail are separate full pages.
export default function IssuesPage() {
  const { issues } = useData();
  const online = useOnline();
  const match = useMatch('/issues/:issueId/*');
  const selectedId = match?.params.issueId;
  const hasDetail = selectedId && selectedId !== 'new';

  // Resolved issues are hidden by default so the list shows what still needs work.
  const [view, setView] = useState('active');
  const [search, setSearch] = useState('');
  const [aiIssueIds, setAiIssueIds] = useState(null);
  const [aiQuery, setAiQuery] = useState('');
  const [aiError, setAiError] = useState('');
  const [aiBusy, setAiBusy] = useState(false);
  const searchController = useRef(null);
  const localMatches = filterIssues(issues, { view, search: aiIssueIds === null ? search : '' });
  const visibleById = new Map(localMatches.map(issue => [issue.id, issue]));
  const shown = aiIssueIds === null ? localMatches : aiIssueIds.map(id => visibleById.get(id)).filter(Boolean);
  const filtering = view !== 'all' || search.trim() || aiIssueIds !== null;

  useEffect(() => () => searchController.current?.abort(), []);

  const updateSearch = (value) => {
    searchController.current?.abort();
    searchController.current = null;
    setAiBusy(false);
    setAiIssueIds(null);
    setAiQuery('');
    setAiError('');
    setSearch(value);
  };

  const searchWithAI = async (event) => {
    event.preventDefault();
    const query = search.trim();
    if (!query || aiBusy) return;
    const controller = new AbortController();
    searchController.current?.abort();
    searchController.current = controller;
    setAiBusy(true);
    setAiError('');
    try {
      const ids = ASSISTANT_ENABLED && online
        ? await searchIssuesWithAI(query, issues, controller.signal)
        : searchLocalIssues(query, issues);
      if (searchController.current !== controller) return;
      setAiIssueIds(ids);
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

  const emptyText = () => {
    if (!issues.length) return 'No issues yet. Start the first one.';
    if (aiIssueIds !== null) {
      return `AI found no ${view === 'all' ? '' : `${ISSUE_VIEWS[view].toLowerCase()} `}issues for “${aiQuery}”.`;
    }
    if (search.trim()) return `No ${view === 'all' ? '' : `${ISSUE_VIEWS[view].toLowerCase()} `}issues match "${search.trim()}".`;
    if (view === 'resolved') return 'Nothing has been resolved yet.';
    return 'No active issues. Everything is resolved.';
  };

  return (
    <div className={`md${hasDetail ? ' md-has-detail' : ''}`}>
      <div className="md-list">
        <TopBar>Issues</TopBar>
        <section className="hero hero-list enter">
          <p className="eyebrow">{COMMUNITY_NAME}</p>
          <h1 className="display">Issues.</h1>
          <p className="lede">Everything the group is working on right now.</p>
          <div className="hero-actions">
            <Link to="/issues/new" className="pill">New issue</Link>
          </div>
        </section>
        {issues.length > 0 && (
          <div className="list-tools" role="search">
            <label className="sr-only" htmlFor="issue-search">Search issues</label>
            <form className="issue-search-form" onSubmit={searchWithAI}>
              <div className="issue-search-row">
                <input
                  id="issue-search"
                  type="search"
                  className="field"
                  placeholder="Search issues"
                  value={search}
                  maxLength={1000}
                  onChange={(e) => updateSearch(e.target.value)}
                />
                <VoiceInput onTranscript={(text) => updateSearch(`${search}${search.trim() ? ' ' : ''}${text}`)} />
                <button
                  type="submit"
                  className="pill pill-sm"
                  disabled={!search.trim() || aiBusy}
                  title="Search by meaning"
                >
                  {aiBusy ? 'Searching…' : 'Ask AI'}
                </button>
              </div>
            </form>
            <Segmented label="Show" name="issue-view" options={ISSUE_VIEWS} value={view} onChange={setView} />
            <p className="muted-sm" aria-live="polite">
              {aiIssueIds !== null
                ? `AI found ${shown.length} ${shown.length === 1 ? 'issue' : 'issues'} for “${aiQuery}”`
                : filtering ? `Showing ${shown.length} of ${issues.length}` : `${issues.length} ${issues.length === 1 ? 'issue' : 'issues'}`}
              {aiIssueIds !== null && <> · <button type="button" className="textlink small" onClick={() => updateSearch('')}>Clear AI search</button></>}
              {(!ASSISTANT_ENABLED || !online) && <span> · Using on-device topic search.</span>}
            </p>
            {aiError && <p className="error-note" role="alert">{aiError}</p>}
          </div>
        )}
        <div className="md-cards">
          {shown.length ? (
            shown.map((issue) => <IssueCard key={issue.id} issue={issue} selected={issue.id === selectedId} />)
          ) : (
            <p className="empty">
              {emptyText()}
              {filtering && issues.length > 0 && (
                <> <button type="button" className="textlink" onClick={() => { updateSearch(''); setView('all'); }}>Show all issues</button></>
              )}
            </p>
          )}
        </div>
      </div>
      <div className="md-detail">
        {!hasDetail && <p className="md-empty">Select an issue to see who's on what.</p>}
        <Outlet />
      </div>
    </div>
  );
}
