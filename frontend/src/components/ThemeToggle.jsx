import { Sun, Moon, Monitor } from "lucide-react";

const THEMES = [
  { id: "dark", icon: Moon, label: "Dark" },
  { id: "light", icon: Sun, label: "Light" },
  { id: "system", icon: Monitor, label: "System" },
];

function ThemeToggle({ theme, setSpecific }) {
  return (
    <div className="theme-toggle" role="group" aria-label="Theme">
      {THEMES.map(({ id, icon: Icon, label }) => (
        <button
          key={id}
          className={`theme-btn${theme === id ? " active" : ""}`}
          onClick={() => setSpecific(id)}
          title={`${label} mode`}
          aria-pressed={theme === id}
        >
          <Icon size={14} />
        </button>
      ))}
    </div>
  );
}

export default ThemeToggle;
