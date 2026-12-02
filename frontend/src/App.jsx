import { useEffect, useRef, useState, useCallback } from "react";
import { Toaster, toast } from "sonner";
import {
  Keyboard,
  PanelLeft,
  MessageSquare,
  Feather,
  FileText,
  Terminal,
  FlaskConical,
  BookOpen,
  Link2,
  ArrowRight,
  Square,
  X,
  LogOut,
} from "lucide-react";
import "./App.css";
import ResponseCard from "./components/ResponseCard";
import JudgePanel from "./components/JudgePanel";
import Sidebar from "./components/Sidebar";
import AuthModal from "./components/AuthModal";
import ThemeToggle from "./components/ThemeToggle";
import ShortcutsModal from "./components/ShortcutsModal";
import { SkeletonGrid } from "./components/SkeletonCard";
import { MODES, buildPrompt } from "./modes";
import { useTheme } from "./hooks/useTheme";
import {
  streamAsk,
  fetchHistory,
  fetchDetail,
  deleteQuestion,
  clearHistory,
  togglePin,
  apiGetMe,
  apiLogout,
} from "./api";

const MODE_ICONS = {
  direct: MessageSquare,
  simple: Feather,
  summary: FileText,
  code: Terminal,
  research: FlaskConical,
  detailed: BookOpen,
};

const SAMPLE_PROMPTS = [
  {
    code: "01 / ARCHITECTURE",
    mode: "detailed",
    title: "Modular monolith vs microservices",
    prompt:
      "Compare event-driven microservices vs a modular monolith for a 10-person engineering team shipping a B2B SaaS product.",
  },
  {
    code: "02 / IMPLEMENTATION",
    mode: "code",
    title: "Thread-safe rate limiter in Python",
    prompt:
      "Write a thread-safe token bucket rate limiter in Python using standard library primitives and list common edge cases.",
  },
  {
    code: "03 / PROTOCOL DESIGN",
    mode: "research",
    title: "SSE vs WebSockets for token streaming",
    prompt:
      "Analyze the engineering trade-offs between Server-Sent Events (SSE) and WebSockets for streaming multi-model LLM responses.",
  },
];

function HalftoneDebateGraphic() {
  const rows = 9;
  const cols = 31;
  const dots = [];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const nx = (c / (cols - 1)) * 2 - 1;
      const ny = (r / (rows - 1)) * 2 - 1;
      const waveA = Math.exp(-Math.pow(ny - 0.45 * Math.sin(nx * 2.6), 2) * 5.2);
      const waveB = Math.exp(-Math.pow(ny + 0.45 * Math.sin(nx * 2.6), 2) * 5.2);
      const centerFade = 1 - Math.abs(nx) * 0.42;
      const intensity = Math.max(waveA, waveB) * centerFade;

      if (intensity > 0.22) {
        const radius = 0.8 + intensity * 1.9;
        const isIntersection = Math.abs(nx) < 0.08 && Math.abs(ny) < 0.35;
        dots.push(
          <circle
            key={`${r}-${c}`}
            cx={12 + c * 11}
            cy={10 + r * 10}
            r={radius.toFixed(2)}
            className={isIntersection ? "halftone-dot-accent" : "halftone-dot"}
            style={{ opacity: Math.min(0.95, 0.2 + intensity * 0.75) }}
          />
        );
      }
    }
  }

  return (
    <svg
      className="hero-halftone"
      viewBox="0 0 354 100"
      fill="none"
      aria-hidden="true"
    >
      {dots}
    </svg>
  );
}

function App() {
  const { theme, setSpecific } = useTheme();
  const [currentUser, setCurrentUser] = useState(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeQuestionId, setActiveQuestionId] = useState(null);
  const [question, setQuestion] = useState("");
  const [mode, setMode] = useState("direct");
  const [asking, setAsking] = useState(false);
  const [currentQuestion, setCurrentQuestion] = useState("");
  const [responses, setResponses] = useState({});
  const [judge, setJudge] = useState(null);
  const [judging, setJudging] = useState(false);
  const [evaluations, setEvaluations] = useState([]);
  const [history, setHistory] = useState([]);
  const [waitingForStart, setWaitingForStart] = useState(false);
  const [expectedModelCount, setExpectedModelCount] = useState(2);

  const esRef = useRef(null);
  const taRef = useRef(null);
  const searchRef = useRef(null);

  const askingRef = useRef(asking);
  const judgingRef = useRef(judging);
  const showShortcutsRef = useRef(showShortcuts);
  useEffect(() => {
    askingRef.current = asking;
  }, [asking]);
  useEffect(() => {
    judgingRef.current = judging;
  }, [judging]);
  useEffect(() => {
    showShortcutsRef.current = showShortcuts;
  }, [showShortcuts]);

  /* ------------------------------------------------------------------ */
  /*  Core helpers                                                        */
  /* ------------------------------------------------------------------ */
  const reset = useCallback(() => {
    setResponses({});
    setJudge(null);
    setJudging(false);
    setEvaluations([]);
    setWaitingForStart(false);
  }, []);

  const stopGenerating = useCallback(() => {
    if (esRef.current) {
      esRef.current.close();
      esRef.current = null;
    }
    setAsking(false);
    setJudging(false);
    setWaitingForStart(false);
    setResponses((prev) => {
      const updated = { ...prev };
      Object.keys(updated).forEach((id) => {
        if (!updated[id].done) {
          updated[id] = {
            ...updated[id],
            done: true,
            text:
              (updated[id].text || "") +
              (updated[id].text ? " … [stopped]" : "[Stopped]"),
          };
        }
      });
      return updated;
    });
    taRef.current?.focus();
    toast("Generation stopped.");
  }, []);

  const newComparison = useCallback(() => {
    setQuestion("");
    setCurrentQuestion("");
    setActiveQuestionId(null);
    reset();
    localStorage.setItem("debate_ai_active_id", "none");
    taRef.current?.focus();
  }, [reset]);

  /* ------------------------------------------------------------------ */
  /*  Keyboard shortcuts (uses refs so no stale closures)                */
  /* ------------------------------------------------------------------ */
  useEffect(() => {
    const handler = (e) => {
      const inInput =
        e.target.tagName === "INPUT" ||
        e.target.tagName === "TEXTAREA" ||
        e.target.isContentEditable;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "n" && !inInput) {
        e.preventDefault();
        newComparison();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "h" && !inInput) {
        e.preventDefault();
        setSidebarOpen((o) => !o);
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSidebarOpen(true);
        setTimeout(() => searchRef.current?.focus(), 80);
        return;
      }
      if (e.key === "Escape") {
        if (askingRef.current || judgingRef.current) {
          stopGenerating();
        } else if (showShortcutsRef.current) {
          setShowShortcuts(false);
        }
        return;
      }
      if (e.key === "?" && !inInput) {
        e.preventDefault();
        setShowShortcuts((s) => !s);
        return;
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [newComparison, stopGenerating]);

  /* ------------------------------------------------------------------ */
  /*  Data helpers                                                        */
  /* ------------------------------------------------------------------ */
  const displayComparison = useCallback((data) => {
    if (data?.id) setActiveQuestionId(data.id);
    setCurrentQuestion(data.text);
    const respMap = {};
    (data.responses || []).forEach((r) => {
      respMap[r.model_id] = {
        display_name: r.display_name,
        text: r.response,
        done: true,
        error: r.error,
        retry_after: r.retry_after,
        latency_ms: r.latency_ms,
        score: r.score,
        verdict: r.verdict,
        why_not_winner: r.why_not_winner,
        is_winner: r.is_winner,
      };
    });
    setResponses(respMap);
    setJudge(data.judgment);
    const evals =
      data.judgment?.evaluations?.length > 0
        ? data.judgment.evaluations
        : (data.responses || []).map((r) => ({
            model: r.model_id,
            display_name: r.display_name,
            score: r.score,
            verdict: r.verdict,
            why_not_winner: r.why_not_winner,
          }));
    setEvaluations(evals);
    setJudging(false);
    setAsking(false);
    setWaitingForStart(false);
  }, []);

  const loadHistory = useCallback(async () => {
    try {
      const data = await fetchHistory();
      const list = Array.isArray(data) ? data : [];
      setHistory(list);
      return list;
    } catch (e) {
      console.error(e);
      setHistory([]);
      return [];
    }
  }, []);

  const openFromHistory = useCallback(
    async (id, scrollToTop = true) => {
      try {
        const data = await fetchDetail(id);
        if (data && data.text) {
          displayComparison(data);
          localStorage.setItem("debate_ai_active_id", id);
          if (scrollToTop) window.scrollTo({ top: 0, behavior: "smooth" });
        }
      } catch (e) {
        console.error("Failed to load comparison", e);
        toast.error("Failed to load this comparison.");
      }
    },
    [displayComparison]
  );

  /* ------------------------------------------------------------------ */
  /*  Init                                                                */
  /* ------------------------------------------------------------------ */
  useEffect(() => {
    const init = async () => {
      const me = await apiGetMe();
      if (me) setCurrentUser(me);
      const items = await loadHistory();
      const savedId = localStorage.getItem("debate_ai_active_id");
      if (savedId && savedId !== "none") {
        await openFromHistory(savedId, false);
      } else if (!savedId && items?.length > 0) {
        await openFromHistory(items[0].id, false);
      }
    };
    init();
    return () => esRef.current?.close();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ------------------------------------------------------------------ */
  /*  Ask / stream                                                        */
  /* ------------------------------------------------------------------ */
  const ask = () => {
    const q = question.trim();
    if (!q || asking) return;

    const finalPrompt = buildPrompt(q, mode);
    reset();
    setCurrentQuestion(q);
    setAsking(true);
    setWaitingForStart(true);
    setQuestion("");

    const parentId = activeQuestionId;
    const es = streamAsk(
      finalPrompt,
      {
        start: (data) => {
          setWaitingForStart(false);
          if (data.models && Array.isArray(data.models)) {
            setExpectedModelCount(data.models.length);
            const initial = {};
            data.models.forEach((m) => {
              initial[m.model_id] = {
                display_name: m.display_name,
                text: "",
                done: false,
                error: null,
              };
            });
            setResponses(initial);
          }
        },
        model_started: (data) => {
          setResponses((prev) => ({
            ...prev,
            [data.model_id]: {
              ...(prev[data.model_id] || {}),
              display_name: data.display_name,
              text: prev[data.model_id]?.text || "",
              done: false,
              error: null,
            },
          }));
        },
        model_chunk: (data) => {
          setResponses((prev) => {
            const existing = prev[data.model_id] || { text: "" };
            return {
              ...prev,
              [data.model_id]: {
                ...existing,
                text: existing.text + data.chunk,
              },
            };
          });
        },
        model_finished: (data) => {
          setResponses((prev) => ({
            ...prev,
            [data.model_id]: {
              ...prev[data.model_id],
              text: data.response,
              done: true,
              error: data.error,
              retry_after: data.retry_after,
              latency_ms: data.latency_ms,
            },
          }));
        },
        judge_started: () => setJudging(true),
        complete: (data) => {
          displayComparison(data.result);
          localStorage.setItem("debate_ai_active_id", data.result.id);
          loadHistory();
          esRef.current?.close();
          toast.success("Evaluation complete — winner selected.");
        },
        error: (data) => {
          toast.error(data?.message || "Something went wrong.");
          setAsking(false);
          setJudging(false);
          setWaitingForStart(false);
          esRef.current?.close();
        },
      },
      parentId
    );
    esRef.current = es;
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      ask();
    }
  };

  const applySamplePrompt = (sample) => {
    if (sample.mode) setMode(sample.mode);
    setQuestion(sample.prompt);
    setTimeout(() => taRef.current?.focus(), 40);
  };

  /* ------------------------------------------------------------------ */
  /*  History actions                                                     */
  /* ------------------------------------------------------------------ */
  const handleDelete = async (id, e) => {
    e.stopPropagation();
    await deleteQuestion(id);
    const savedId = localStorage.getItem("debate_ai_active_id");
    if (String(savedId) === String(id)) newComparison();
    loadHistory();
    toast.success("Entry deleted.");
  };

  const handleDeleteThread = async (ids, e) => {
    e.stopPropagation();
    const orderedIds = [...ids].reverse();
    for (const id of orderedIds) {
      await deleteQuestion(id);
    }
    const savedId = localStorage.getItem("debate_ai_active_id");
    if (ids.some((id) => String(id) === String(savedId))) {
      newComparison();
    }
    loadHistory();
    toast.success("Comparison thread deleted.");
  };

  const handleClear = async () => {
    await clearHistory();
    newComparison();
    loadHistory();
    toast.success("History cleared.");
  };

  const handlePin = async (id, e) => {
    e.stopPropagation();
    await togglePin(id);
    loadHistory();
  };

  const handlePinThread = async (turns, e) => {
    e.stopPropagation();
    const anyPinned = turns.some((t) => t.is_pinned);
    if (anyPinned) {
      for (const t of turns) {
        if (t.is_pinned) await togglePin(t.id);
      }
    } else if (turns[0]) {
      await togglePin(turns[0].id);
    }
    loadHistory();
  };

  const handleAuthSuccess = async (user) => {
    setCurrentUser(user);
    toast.success(`Signed in as ${user.username}.`);
    const items = await loadHistory();
    if (items?.length > 0) await openFromHistory(items[0].id, false);
    else newComparison();
  };

  const handleLogout = async () => {
    await apiLogout();
    setCurrentUser(null);
    newComparison();
    await loadHistory();
    toast("Signed out.");
  };

  /* ------------------------------------------------------------------ */
  /*  Render                                                              */
  /* ------------------------------------------------------------------ */
  const modelIds = Object.keys(responses);
  const hasActive = modelIds.length > 0;
  const isGenerating = asking || judging;
  const activeMode = MODES.find((m) => m.id === mode) || MODES[0];
  const ActiveModeIcon = MODE_ICONS[activeMode.id] || MessageSquare;

  return (
    <div
      className={`app-shell${
        sidebarOpen ? " sidebar-expanded" : " sidebar-collapsed"
      }`}
    >
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: "var(--panel)",
            color: "var(--text)",
            border: "1px solid var(--border)",
            borderRadius: "4px",
            fontSize: "13px",
            boxShadow: "0 4px 12px rgba(0, 0, 0, 0.08)",
          },
        }}
      />

      <Sidebar
        history={history}
        activeId={activeQuestionId}
        currentUser={currentUser}
        onOpenAuth={() => setShowAuthModal(true)}
        onOpen={openFromHistory}
        onDelete={handleDelete}
        onDeleteThread={handleDeleteThread}
        onClear={handleClear}
        onPin={handlePin}
        onPinThread={handlePinThread}
        onNew={newComparison}
        onLogout={handleLogout}
        isOpen={sidebarOpen}
        onToggle={() => setSidebarOpen((o) => !o)}
        searchRef={searchRef}
      />

      <div className="main-content">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="sidebar-open-btn"
              onClick={() => setSidebarOpen((o) => !o)}
              title="Toggle sidebar (Ctrl+H)"
              aria-label="Toggle sidebar"
            >
              <PanelLeft size={16} />
            </button>
            <div className="topbar-title">
              {currentQuestion ? (
                <h1 className="topbar-question-title" title={currentQuestion}>
                  {currentQuestion}
                </h1>
              ) : (
                <div className="topbar-idle-wrap">
                  <span className="topbar-kicker">WORKSPACE</span>
                  <h1 className="topbar-app-title">Multi-Model Evaluation</h1>
                </div>
              )}
            </div>
          </div>

          <div className="topbar-right">
            <ThemeToggle theme={theme} setSpecific={setSpecific} />
            <button
              className="ghost-btn icon-only"
              onClick={() => setShowShortcuts(true)}
              title="Keyboard shortcuts (?)"
              aria-label="Keyboard shortcuts"
            >
              <Keyboard size={14} />
            </button>
            {currentUser ? (
              <button
                className="ghost-btn logout-ghost-btn"
                onClick={handleLogout}
                title={`Signed in as ${currentUser.username} — Log out`}
              >
                <LogOut size={12} />
                <span>LOG OUT</span>
              </button>
            ) : (
              <button
                className="ghost-btn auth-ghost-btn"
                onClick={() => setShowAuthModal(true)}
              >
                SIGN IN
              </button>
            )}
          </div>
        </header>

        <div className="mode-bar">
          <span className="mode-bar-label">MODE</span>
          <div className="mode-chips">
            {MODES.map((m) => {
              const Icon = MODE_ICONS[m.id] || MessageSquare;
              return (
                <button
                  key={m.id}
                  className={`mode-chip${mode === m.id ? " active" : ""}`}
                  onClick={() => setMode(m.id)}
                  type="button"
                >
                  <Icon size={12} />
                  <span>{m.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="content-body">
          {currentQuestion && (hasActive || waitingForStart) && (
            <div className="active-prompt-banner">
              <div className="active-prompt-meta">
                <span className="active-prompt-tag">PROMPT</span>
                <span
                  className={`active-status-tag${
                    isGenerating ? " live" : " done"
                  }`}
                >
                  {judging
                    ? "ARBITER SCORING"
                    : asking
                      ? "STREAMING"
                      : "COMPLETE"}
                </span>
              </div>
              <p className="active-prompt-text">{currentQuestion}</p>
            </div>
          )}

          {waitingForStart && <SkeletonGrid count={expectedModelCount} />}

          {hasActive && !waitingForStart && (
            <section
              className="comparison-grid"
              data-count={Math.min(modelIds.length, 4)}
            >
              {modelIds.map((id) => (
                <ResponseCard key={id} modelId={id} data={responses[id]} />
              ))}
            </section>
          )}

          {(judging || judge) && (
            <JudgePanel
              judge={judge}
              judging={judging}
              evaluations={evaluations}
            />
          )}

          {!hasActive && !asking && !waitingForStart && (
            <div className="empty-stage">
              <div className="empty-rail empty-rail-left" />
              <div className="empty-core">
                <div className="empty-hero">
                  <div className="bracket-badge">
                    MULTI-MODEL ARENA · STREAMING
                  </div>
                  <h2 className="hero-title">
                    Evaluate real{" "}
                    <span className="hero-muted">LLM</span> outputs
                  </h2>
                  <p className="hero-subtitle">
                    Dispatch a single prompt to competing models in parallel.
                    Compare latency, inspect formatting, and review an
                    independent arbiter&apos;s rubric score.
                  </p>

                  <HalftoneDebateGraphic />
                </div>

                <div className="sample-grid">
                  {SAMPLE_PROMPTS.map((sample) => (
                    <button
                      key={sample.code}
                      type="button"
                      className="sample-card"
                      onClick={() => applySamplePrompt(sample)}
                    >
                      <div className="sample-card-top">
                        <span className="sample-code">{sample.code}</span>
                        <ArrowRight size={13} className="sample-arrow" />
                      </div>
                      <h3 className="sample-title">{sample.title}</h3>
                      <p className="sample-preview">{sample.prompt}</p>
                    </button>
                  ))}
                </div>
              </div>
              <div className="empty-rail empty-rail-right" />
            </div>
          )}
        </div>

        <div className="prompt-dock">
          <div className="prompt-inner">
            <textarea
              ref={taRef}
              placeholder="Ask a question to compare models… (Enter to run, Shift+Enter for newline)"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={asking}
              rows={1}
            />
            <div className="prompt-actions">
              <div className="prompt-actions-left">
                <span className="mini-badge" title="Active output mode">
                  <ActiveModeIcon size={12} />
                  <span>{activeMode.label.toUpperCase()}</span>
                </span>
                {activeQuestionId && currentQuestion && (
                  <span
                    className="thread-pill"
                    title={`Follow-up thread: "${currentQuestion}"`}
                  >
                    <Link2 size={11} />
                    <span>THREAD CONTEXT</span>
                    <button
                      type="button"
                      className="thread-detach-btn"
                      onClick={() => setActiveQuestionId(null)}
                      title="Detach thread"
                      aria-label="Detach thread"
                    >
                      <X size={11} />
                    </button>
                  </span>
                )}
              </div>
              <div className="prompt-actions-right">
                {isGenerating ? (
                  <button
                    type="button"
                    className="stop-btn"
                    onClick={stopGenerating}
                    title="Stop (Esc)"
                  >
                    <Square size={10} fill="currentColor" />
                    <span>STOP</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    className="send-btn"
                    onClick={ask}
                    disabled={!question.trim()}
                    title="Run comparison (Enter)"
                  >
                    <span>RUN</span>
                    <ArrowRight size={13} />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {showShortcuts && (
        <ShortcutsModal onClose={() => setShowShortcuts(false)} />
      )}

      <AuthModal
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        onSuccess={handleAuthSuccess}
      />
    </div>
  );
}

export default App;
