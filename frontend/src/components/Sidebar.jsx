import { useState, useMemo } from "react";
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
} from "lucide-react";
import BrandMark from "./BrandMark";

function groupByDate(items) {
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

  for (const item of items) {
    if (item.is_pinned) {
      groups["Pinned"].push(item);
      continue;
    }
    const d = new Date(item.created_at);
    if (d >= todayStart) groups["Today"].push(item);
    else if (d >= yesterdayStart) groups["Yesterday"].push(item);
    else if (d >= weekStart) groups["Last 7 Days"].push(item);
    else groups["Older"].push(item);
  }

  return groups;
}

function SidebarGroup({ label, items, activeId, onOpen, onPin, onDelete }) {
  const [collapsed, setCollapsed] = useState(false);
  if (items.length === 0) return null;

  return (
    <div className="sidebar-group">
      <button
        className="sidebar-group-header"
        onClick={() => setCollapsed((c) => !c)}
      >
        {collapsed ? (
          <ChevronRight size={11} />
        ) : (
          <ChevronDown size={11} />
        )}
        <span>{label}</span>
        <span className="sidebar-group-count">
          {String(items.length).padStart(2, "0")}
        </span>
      </button>

      {!collapsed && (
        <div className="sidebar-group-items">
          {items.map((item) => {
            const winner = item.responses?.find((r) => r.is_winner);
            const isActive = item.id === activeId;
            return (
              <div
                key={item.id}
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
          })}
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
  onClear,
  onPin,
  onNew,
  onLogout,
  isOpen,
  onToggle,
  searchRef,
}) {
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    if (!search.trim()) return history;
    const q = search.toLowerCase();
    return history.filter((h) => h.text?.toLowerCase().includes(q));
  }, [history, search]);

  const groups = useMemo(() => groupByDate(filtered), [filtered]);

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
              {String(history.length).padStart(2, "0")}
            </span>
          </div>

          {filtered.length === 0 && (
            <p className="sidebar-empty">
              {search ? "No matching entries." : "No saved comparisons yet."}
            </p>
          )}

          {Object.entries(groups).map(([label, items]) => (
            <SidebarGroup
              key={label}
              label={label}
              items={items}
              activeId={activeId}
              onOpen={onOpen}
              onPin={onPin}
              onDelete={onDelete}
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
