import { useEffect, useRef, useState } from "react";
import { httpsCallable } from "firebase/functions";
import { Bot, MessageCircle, Send, Sparkles, X } from "lucide-react";
import { Link } from "react-router-dom";
import { functions } from "../firebase";

const askQuickKart = httpsCallable(functions, "askQuickKart");
const suggestions = [
  "Show me veg food options",
  "Which headphones have noise cancellation?",
  "What can I get under ₹500?",
];

export default function QuickKartAssistant() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content: "Hi! Ask me about QuickKart products, restaurants, prices, or food options.",
      sources: [],
    },
  ]);
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const endOfMessagesRef = useRef(null);

  useEffect(() => {
    if (open) {
      endOfMessagesRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, open, pending]);

  const sendMessage = async (value) => {
    const question = value.trim();
    if (!question || pending) return;

    const previousMessages = messages;
    setMessages((current) => [...current, { role: "user", content: question }]);
    setDraft("");
    setError("");
    setPending(true);

    try {
      const response = await askQuickKart({
        question,
        history: previousMessages.slice(-6).map(({ role, content }) => ({
          role,
          content,
        })),
      });
      setMessages((current) => [
        ...current,
        {
          role: "assistant",
          content: response.data.answer,
          sources: response.data.sources || [],
        },
      ]);
    } catch (requestError) {
      console.error("QuickKart assistant request failed:", requestError);
      setError("I couldn't connect just now. Please try again in a moment.");
    } finally {
      setPending(false);
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    sendMessage(draft);
  };

  return (
    <div className="assistant-widget">
      {open && (
        <section
          className="assistant-panel"
          role="dialog"
          aria-label="QuickKart AI assistant"
        >
          <header className="assistant-header">
            <div className="assistant-brand">
              <span className="assistant-avatar"><Sparkles size={18} /></span>
              <span>
                <strong>QuickKart AI</strong>
                <small>Product & dining guide</small>
              </span>
            </div>
            <button
              type="button"
              className="assistant-close"
              onClick={() => setOpen(false)}
              aria-label="Close assistant"
            >
              <X size={19} />
            </button>
          </header>

          <div className="assistant-messages" aria-live="polite">
            {messages.map((message, index) => (
              <article
                className={`assistant-message assistant-message-${message.role}`}
                key={`${message.role}-${index}`}
              >
                {message.role === "assistant" && (
                  <Bot size={15} aria-hidden="true" />
                )}
                <div className="assistant-message-content">
                  <p>{message.content}</p>
                  {message.sources && message.sources.length > 0 && (
                    <div className="assistant-sources">
                      <span>Catalog matches</span>
                      {message.sources.map((source, sourceIndex) => (
                        <Link
                          key={`${source.name}-${sourceIndex}`}
                          to={source.type === "food" ? "/food" : "/products"}
                          onClick={() => setOpen(false)}
                        >
                          {source.name}
                          {source.category ? ` · ${source.category}` : ""}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              </article>
            ))}
            {pending && (
              <div className="assistant-thinking" role="status">
                Searching the catalog…
              </div>
            )}
            {error && <p className="assistant-error" role="alert">{error}</p>}
            <div ref={endOfMessagesRef} />
          </div>

          {messages.length === 1 && (
            <div className="assistant-suggestions" aria-label="Suggested questions">
              {suggestions.map((suggestion) => (
                <button
                  type="button"
                  key={suggestion}
                  disabled={pending}
                  onClick={() => sendMessage(suggestion)}
                >
                  {suggestion}
                </button>
              ))}
            </div>
          )}

          <form className="assistant-form" onSubmit={handleSubmit}>
            <textarea
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  handleSubmit(event);
                }
              }}
              maxLength={500}
              placeholder="Ask about products or food…"
              aria-label="Your question"
              rows={1}
              disabled={pending}
            />
            <button
              type="submit"
              aria-label="Send message"
              disabled={pending || !draft.trim()}
            >
              <Send size={17} />
            </button>
          </form>
          <p className="assistant-footnote">Answers are based on the QuickKart catalog.</p>
        </section>
      )}

      <button
        type="button"
        className={`assistant-launcher${open ? " is-open" : ""}`}
        onClick={() => setOpen((current) => !current)}
        aria-label={open ? "Close QuickKart assistant" : "Open QuickKart assistant"}
        aria-expanded={open}
      >
        {open ? <X size={23} /> : <MessageCircle size={23} />}
      </button>
    </div>
  );
}
