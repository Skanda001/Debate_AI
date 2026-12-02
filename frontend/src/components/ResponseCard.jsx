import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Copy, Check, AlertTriangle, AlertCircle } from "lucide-react";
import RateLimitNotice from "./RateLimitNotice";

const PROVIDERS = {
  ollama: { code: "OL", tone: "neutral" },
  mistral: { code: "MS", tone: "amber" },
  gemini: { code: "GM", tone: "blue" },
  openai: { code: "OA", tone: "emerald" },
  groq: { code: "GQ", tone: "orange" },
  openrouter: { code: "OR", tone: "slate" },
  cerebras: { code: "CB", tone: "coral" },
};

function getProviderMeta(modelId) {
  const kind = (modelId || "").split(":")[0].toLowerCase();
  return (
    PROVIDERS[kind] || {
      code: (kind.slice(0, 2) || "AI").toUpperCase(),
      tone: "neutral",
    }
  );
}

function CopyButton({ text }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard.writeText(text || "");
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  return (
    <button
      className="icon-btn"
      onClick={copy}
      title={copied ? "Copied" : "Copy response"}
      aria-label="Copy response"
    >
      {copied ? <Check size={13} /> : <Copy size={13} />}
    </button>
  );
}

function ResponseCard({ modelId, data }) {
  if (!data) return null;
  const {
    display_name,
    text,
    done,
    error,
    retry_after,
    latency_ms,
    score,
    why_not_winner,
    is_winner,
  } = data;

  const provider = getProviderMeta(modelId);
  const isRateLimit = Boolean(retry_after);

  return (
    <article className={`model-column${is_winner ? " winner" : ""}`}>
      <div className="model-header">
        <div className={`model-icon tone-${provider.tone}`}>
          {provider.code}
        </div>
        <div className="model-meta">
          <h3>{display_name}</h3>
          <span>{modelId}</span>
        </div>
        {is_winner && <span className="winner-badge">WINNER</span>}
        {text && <CopyButton text={text} />}
      </div>

      <div className="model-body">
        {error ? (
          isRateLimit ? (
            <RateLimitNotice retryAfter={retry_after} />
          ) : (
            <div className="error-box">
              <AlertTriangle size={14} className="error-icon" />
              <p className="error-text">{error}</p>
            </div>
          )
        ) : text ? (
          <div className="markdown">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{text}</ReactMarkdown>
          </div>
        ) : done ? (
          <p className="muted">(empty response)</p>
        ) : (
          <div className="gen-indicator">
            <span className="status-pulse" />
            <span>Streaming response…</span>
          </div>
        )}
      </div>

      <div className="model-footer">
        <div className="model-footer-metrics">
          {typeof score === "number" && (
            <span className="chip chip-score">SCORE {score}/100</span>
          )}
          {latency_ms != null && done && (
            <span className="chip">{(latency_ms / 1000).toFixed(2)}s</span>
          )}
          {!done && !error && <span className="chip chip-live">LIVE</span>}
        </div>
        {!is_winner && why_not_winner && (
          <span
            className="critique-pill"
            title={`Why not winner: ${why_not_winner}`}
          >
            <AlertCircle size={11} />
            <span>{why_not_winner}</span>
          </span>
        )}
      </div>
    </article>
  );
}

export default ResponseCard;