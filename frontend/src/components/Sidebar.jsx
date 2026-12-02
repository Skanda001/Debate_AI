import { useState, useMemo, useEffect } from "react";
import {
  Search,
  Pin,
  Trash2,
  PinOff,
  Plus,
  ChevronRight,
  ChevronDown,
  PanelLeftClose,
  Check,
  LogOut,
  LogIn,
  Folder,
  FolderOpen,
} from "lucide-react";
import BrandMark from "./BrandMark";

/**
 * Group flat Question records into comparison threads by walking parent_id chains.
 * - Single-turn questions (new comparisons with no follow-ups) stay direct logs.
 * - Multi-turn follow-ups (asked without clicking New Comparison) collapse into a folder.
 */
function buildThreads(items) {
  const byId = new Map(items.map((item) => [item.id, item]));
  const buckets = new Map();

  const findRoot = (item) => {
    let curr = item;
    const seen = new Set([curr.id]);
    while (
      curr.parent_id &&
      byId.has(curr.parent_id) &&
      !seen.has(curr.parent_id)
    ) {
      curr = byId.get(curr.parent_id);
      seen.add(curr.id);
    }
    return curr;
  };

  for (const item of items) {
    const root = findRoot(item);
    if (!buckets.has(root.id)) {
      buckets.set(root.id, {
        id: root.id,
        root,
        turns: [],
      });
    }
    buckets.get(root.id).turns.push(item);
  }

  const threads = [];
  for (const bucket of buckets.values()) {
    bucket.turns.sort(
      (a, b) => new Date(a.created_at) - new Date(b.created_at) || a.id - b.id
    );
    const root = bucket.turns[0];
    const latest = bucket.turns[bucket.turns.length - 1];
    threads.push({
      id: root.id,
      root,
      turns: bucket.turns,
      isFolder: bucket.turns.length > 1,
      isPinned: bucket.turns.some((t) => t.is_pinned),
      latestAt: latest.created_at,
    });
  }

  threads.sort((a, b) => {
    if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
    return new Date(b.latestAt) - new Date(a.latestAt);
  });

  return threads;
}

function groupThreadsByDate(threads) {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterdayStart = new Date(todayStart);
  yesterdayStart.setDate(yesterdayStart.getDate() - 1);
  const weekStart = new Date(todayStart);
  weekStart.setDate(weekStart.getDate() - 7);

  const groups = {
    Pinned: [],
    Today: [],
    Yesterday: [],
    "Last 7 Days": [],
    Older: [],
  };

  for (const thread of threads) {
    if (thread.isPinned) {
      groups["Pinned"].push(thread);
      continue;
    }
    const d = new Date(thread.latestAt);
    if (d >= todayStart) groups["Today"].push(thread);
    else if (d >= yesterdayStart) groups["Yesterday"].push(thread);
    else if (d >= weekStart) groups["Last 7 Days"].push(thread);
    else groups["Older"].push(thread);
  }

  return groups;
}

function SidebarSingleItem({ item, activeId, onOpen, onPin, onDelete }) {
  const winner = item.responses?.find((r) => r.is_winner);
  const isActive = item.id === activeId;

  return (
    <div
      className={`sidebar-item${isActive ? " active" : ""}`}
      onClick={() => onOpen(item.id)}
      title={item.text}
    >
      <div className="sidebar-item-text">
        {item.is_pinned && (
          <span className="sidebar-pin-dot" title="Pinned" />
        )}
        <span className="sidebar-item-label">{item.text}</span>
      </div>
      {winner && (
        <div className="sidebar-item-meta">
          <span
            className="sidebar-item-winner"
            title={`Winner: ${winner.display_name}`}
          >
            <Check size={10} />
            <span>{winner.display_name}</span>
          </span>
        </div>
      )}
      <div className="sidebar-item-actions">
        <button
          className="sidebar-action-btn"
          onClick={(e) => {
            e.stopPropagation();
            onPin(item.id, e);
          }}
          title={item.is_pinned ? "Unpin" : "Pin"}
          aria-label={item.is_pinned ? "Unpin" : "Pin"}
        >
          {item.is_pinned ? <PinOff size={11} /> : <Pin size={11} />}
        </button>
        <button
          className="sidebar-action-btn danger"
          onClick={(e) => {
            e.stopPropagation();
            onDelete(item.id, e);
          }}
          title="Delete"
          aria-label="Delete"
        >
          <Trash2 size={11} />
        </button>
      </div>
    </div>
  );
}

function SidebarFolder({
  thread,
  activeId,
  forceOpen,
  onOpen,
  onPinThread,
  onDeleteThread,
  onDelete,
}) {
  const hasActive = thread.turns.some((t) => t.id === activeId);
  const [expanded, setExpanded] = useState(hasActive);

  useEffect(() => {
    if (hasActive) setExpanded(true);
  }, [hasActive, thread.turns.length]);

  const isOpen = forceOpen || expanded;

  return (
    <div className={`sidebar-folder${hasActive ? " has-active" : ""}`}>
      <div
        className={`sidebar-folder-header${hasActive && !isOpen ? " active" : ""}`}
        onClick={() => setExpanded((v) => !v)}
        title={`${thread.root.text} (${thread.turns.length} turns)`}
      >
        <span className="sidebar-folder-caret">
          {isOpen ? <ChevronDown size={11} /> : <ChevronRight size={11} />}
        </span>
        <span className="sidebar-folder-icon">
          {isOpen ? <FolderOpen size={13} /> : <Folder size={13} />}
        </span>
        <span className="sidebar-folder-title">{thread.root.text}</span>
        <span className="sidebar-folder-count">
          {String(thread.turns.length).padStart(2, "0")}
        </span>

        <div className="sidebar-item-actions">
          <button
            className="sidebar-action-btn"
            onClick={(e) => {
              e.stopPropagation();
              onPinThread(thread.turns, e);
            }}
            title={thread.isPinned ? "Unpin folder" : "Pin folder"}
            aria-label={thread.isPinned ? "Unpin folder" : "Pin folder"}
          >
            {thread.isPinned ? <PinOff size={11} /> : <Pin size={11} />}
          </button>
          <button
            className="sidebar-action-btn danger"
            onClick={(e) => {
              e.stopPropagation();
              onDeleteThread(
                thread.turns.map((t) => t.id),
                e
              );
            }}
            title="Delete folder"
            aria-label="Delete folder"
          >
            <Trash2 size={11} />
          </button>
        </div>
      </div>

      {isOpen && (
        <div className="sidebar-folder-children">
          {thread.turns.map((turn, idx) => {
            const winner = turn.responses?.find((r) => r.is_winner);
            const isActive = turn.id === activeId;
            return (
              <div
                key={turn.id}
                className={`sidebar-child-item${isActive ? " active" : ""}`}
                onClick={() => onOpen(turn.id)}
                title={turn.text}
              >
                <div className="sidebar-child-row">
                  <span className="sidebar-turn-index">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <span className="sidebar-item-label">{turn.text}</span>
                </div>
                {winner && (
                  <div className="sidebar-child-meta">
                    <span
                      className="sidebar-item-winner"
                      title={`Winner: ${winner.display_name}`}
                    >
                      <Check size={9} />
                      <span>{winner.display_name}</span>
                    </span>
                  </div>
                )}
                <div className="sidebar-item-actions">
                  <button
                    className="sidebar-action-btn danger"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDelete(turn.id, e);
                    }}
                    title="Delete turn"
                    aria-label="Delete turn"
                  >
                    <Trash2 size={11} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function SidebarGroup({
  label,
  threads,
  activeId,
  forceOpen,
  onOpen,
  onPin,
  onPinThread,
  onDelete,
  onDeleteThread,
}) {
  const [collapsed, setCollapsed] = useState(false);
  if (threads.length === 0) return null;

  return (
    <div className="sidebar-group">
      <button
        className="sidebar-group-header"
        onClick={() => setCollapsed((c) => !c)}
      >
        {collapsed ? <ChevronRight size={11} /> : <ChevronDown size={11} />}
        <span>{label}</span>
        <span className="sidebar-group-count">
          {String(threads.length).padStart(2, "0")}
        </span>
      </button>

      {!collapsed && (
        <div className="sidebar-group-items">
          {threads.map((thread) =>
            thread.isFolder ? (
              <SidebarFolder
                key={thread.id}
                thread={thread}
                activeId={activeId}
                forceOpen={forceOpen}
                onOpen={onOpen}
                onPinThread={onPinThread}
                onDeleteThread={onDeleteThread}
                onDelete={onDelete}
              />
            ) : (
              <SidebarSingleItem
                key={thread.id}
                item={thread.root}
                activeId={activeId}
                onOpen={onOpen}
                onPin={onPin}
                onDelete={onDelete}
              />
            )
          )}
        </div>
      )}
    </div>
  );
}

function Sidebar({
  history,
  activeId,
  currentUser,
  onOpenAuth,
  onOpen,
  onDelete,
  onDeleteThread,
  onClear,
  onPin,
  onPinThread,
  onNew,
  onLogout,
  isOpen,
  onToggle,
  searchRef,
}) {
  const [search, setSearch] = useState("");

  const allThreads = useMemo(() => buildThreads(history), [history]);

  const filteredThreads = useMemo(() => {
    if (!search.trim()) return allThreads;
    const q = search.toLowerCase();
    return allThreads.filter((thread) =>
      thread.turns.some((t) => t.text?.toLowerCase().includes(q))
    );
  }, [allThreads, search]);

  const groups = useMemo(
    () => groupThreadsByDate(filteredThreads),
    [filteredThreads]
  );

  return (
    <>
      {isOpen && <div className="sidebar-overlay" onClick={onToggle} />}

      <aside className={`sidebar${isOpen ? " open" : ""}`}>
        <div className="sidebar-top">
          <button
            type="button"
            className="sidebar-brand"
            onClick={onNew}
            title="New comparison"
          >
            <BrandMark size={19} />
            <span className="sidebar-brand-name">Debate AI</span>
          </button>
          <button
            className="sidebar-toggle-btn"
            onClick={onToggle}
            title="Collapse sidebar (Ctrl+H)"
            aria-label="Collapse sidebar"
          >
            <PanelLeftClose size={15} />
          </button>
        </div>

        <button className="sidebar-new-btn" onClick={onNew}>
          <Plus size={14} />
          <span>NEW COMPARISON</span>
        </button>

        <div className="sidebar-search-wrap">
          <Search size={12} className="sidebar-search-icon" />
          <input
            ref={searchRef}
            className="sidebar-search"
            placeholder="Search comparisons…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search && (
            <button
              className="sidebar-search-clear"
              onClick={() => setSearch("")}
              aria-label="Clear search"
            >
              ×
            </button>
          )}
        </div>

        <div className="sidebar-history">
          <div className="sidebar-section-label">
            <span>HISTORY</span>
            <span className="sidebar-section-count">
              {String(allThreads.length).padStart(2, "0")}
            </span>
          </div>

          {filteredThreads.length === 0 && (
            <p className="sidebar-empty">
              {search ? "No matching entries." : "No saved comparisons yet."}
            </p>
          )}

          {Object.entries(groups).map(([label, threads]) => (
            <SidebarGroup
              key={label}
              label={label}
              threads={threads}
              activeId={activeId}
              forceOpen={Boolean(search.trim())}
              onOpen={onOpen}
              onPin={onPin}
              onPinThread={onPinThread}
              onDelete={onDelete}
              onDeleteThread={onDeleteThread}
            />
          ))}
        </div>

        <div className="sidebar-footer">
          {history.length > 0 && (
            <button className="sidebar-clear-btn" onClick={onClear}>
              <Trash2 size={12} />
              <span>CLEAR HISTORY</span>
            </button>
          )}

          <div className="sidebar-user">
            {currentUser ? (
              <>
                <div className="sidebar-user-info">
                  <div className="sidebar-avatar">
                    {currentUser.username.charAt(0).toUpperCase()}
                  </div>
                  <div className="sidebar-user-text">
                    <span className="sidebar-user-name">
                      {currentUser.username}
                    </span>
                    <span className="sidebar-user-role">SIGNED IN</span>
                  </div>
                </div>
                <button
                  type="button"
                  className="sidebar-logout-btn"
                  onClick={onLogout}
                  title="Log out"
                  aria-label="Log out"
                >
                  <LogOut size={12} />
                  <span>LOG OUT</span>
                </button>
              </>
            ) : (
              <button className="sidebar-signin-btn" onClick={onOpenAuth}>
                <LogIn size={13} />
                <span>Sign in to sync history</span>
              </button>
            )}
          </div>
        </div>
      </aside>
    </>
  );
}

export default Sidebar;
