import { X } from "lucide-react";

const SHORTCUTS = [
  { keys: ["Ctrl", "N"], desc: "New comparison" },
  { keys: ["Ctrl", "H"], desc: "Toggle sidebar" },
  { keys: ["Ctrl", "K"], desc: "Search history" },
  { keys: ["Esc"], desc: "Stop streaming" },
  { keys: ["Enter"], desc: "Run prompt" },
  { keys: ["Shift", "Enter"], desc: "New line in prompt" },
  { keys: ["?"], desc: "Toggle shortcuts" },
];

function ShortcutKey({ k }) {
  return <kbd className="shortcut-key">{k}</kbd>;
}

function ShortcutsModal({ onClose }) {
  return (
    <div className="shortcuts-overlay" onClick={onClose}>
      <div className="shortcuts-modal" onClick={(e) => e.stopPropagation()}>
        <div className="shortcuts-header">
          <div>
            <span className="shortcuts-eyebrow">KEYBINDINGS</span>
            <h3>Keyboard Shortcuts</h3>
          </div>
          <button
            className="icon-btn"
            onClick={onClose}
            aria-label="Close shortcuts"
          >
            <X size={14} />
          </button>
        </div>
        <div className="shortcuts-list">
          {SHORTCUTS.map(({ keys, desc }) => (
            <div key={desc} className="shortcut-row">
              <span className="shortcut-desc">{desc}</span>
              <div className="shortcut-keys">
                {keys.map((k, i) => (
                  <span key={k} className="shortcut-key-group">
                    <ShortcutKey k={k} />
                    {i < keys.length - 1 && (
                      <span className="shortcut-plus">+</span>
                    )}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default ShortcutsModal;
