import { useEffect, useRef, useState } from "react";
import { httpsCallable } from "firebase/functions";
import { collection, getDocs, query, where } from "firebase/firestore";
import { Sparkles, X, Send, Bot, Database } from "lucide-react";
import { db, functions } from "../firebase";
import { useAuth } from "../context/AuthContext";
import { products as fallbackProducts } from "../data/products";
import { foodItems as fallbackFood } from "../data/food";

const SUGGESTIONS = [
  "Veg food under ₹300?",
  "Track my latest order",
  "Delivery fee & GST?",
  "What payment methods work?",
];

const DEFAULT_FALLBACK_KB = [
  {
    id: "default-delivery",
    category: "Delivery",
    title: "Delivery Fee & GST",
    content:
      "Flat ₹40 delivery fee plus 5% GST applies on every order. Food typically arrives in ~25 to 35 mins in Erode.",
  },
  {
    id: "default-payment",
    category: "Payments",
    title: "Payment Methods",
    content:
      "QuickKart supports Cash on Delivery (COD) and Demo UPI (e.g., name@upi) during checkout.",
  },
];

const STOP_WORDS = new Set([
  "a", "an", "the", "is", "are", "in", "on", "to", "for", "of", "and", "or",
  "my", "me", "i", "what", "which", "how", "do", "does", "show", "give", "any",
  "with", "quickkart", "please", "can", "about",
]);

function tokenize(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 1 && !STOP_WORDS.has(w));
}

async function runBrowserRag(question, uid) {
  let items = [];
  let kbDocs = [];
  let orders = [];

  try {
    const itemSnap = await getDocs(collection(db, "items"));
    if (!itemSnap.empty) {
      items = itemSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
    }
  } catch {
    items = [];
  }
  if (items.length === 0) {
    items = [
      ...fallbackProducts.map((p) => ({ ...p, type: "product" })),
      ...fallbackFood.map((f) => ({ ...f, type: "food" })),
    ];
  }

  try {
    const kbSnap = await getDocs(collection(db, "knowledge_base"));
    if (!kbSnap.empty) {
      kbDocs = kbSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
    }
  } catch {
    kbDocs = [];
  }
  if (kbDocs.length === 0) kbDocs = DEFAULT_FALLBACK_KB;

  if (uid) {
    try {
      const q = query(collection(db, "orders"), where("userId", "==", uid));
      const orderSnap = await getDocs(q);
      orders = orderSnap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
    } catch {
      orders = [];
    }
  }

  const chunks = [
    ...items.map((item) => ({
      id: `item-${item.id}`,
      source: item.type === "food" ? "Food Menu" : "Catalog",
      title: item.name,
      text: `${item.name} (${item.category || item.cuisine || item.type})${item.type === "food" ? (item.veg ? ", Veg" : ", Non-Veg") : ""}, ₹${item.price}${item.deliveryTime ? `, ${item.deliveryTime}` : ""}`,
      kind: "item",
      type: item.type || "product",
      veg: item.veg === true,
      price: Number(item.price) || 0,
    })),
    ...kbDocs.map((k) => ({
      id: `kb-${k.id}`,
      source: `Policy • ${k.category || "Store"}`,
      title: k.title,
      text: k.content,
      kind: "kb",
    })),
    ...orders.map((o) => {
      const shortId = String(o.id).slice(0, 8).toUpperCase();
      return {
        id: `order-${o.id}`,
        source: `Order #${shortId}`,
        title: `Order #${shortId} • ${o.status || "Placed"}`,
        text: `Total ₹${o.total} via ${o.paymentMethod}. Items: ${(o.items || []).map((i) => `${i.name} x${i.qty}`).join(", ")}.`,
        kind: "order",
        createdSec: o.createdAt?.seconds || 0,
      };
    }),
  ];

  const lower = question.toLowerCase();
  const qTokens = tokenize(question);
  const priceMatch = lower.match(/(?:under|below|less than|within)\s*(?:rs\.?|₹)?\s*(\d+)/);
  const maxPrice = priceMatch ? Number(priceMatch[1]) : null;
  const wantsVeg = /\bveg\b/.test(lower) && !/\bnon[\s-]?veg\b/.test(lower);
  const wantsOrder = /\border\b|\btrack\b|\bstatus\b|\blatest\b/.test(lower);

  const ranked = chunks
    .map((c) => {
      const docTokens = new Set(tokenize(`${c.title} ${c.text}`));
      let score = 0;
      for (const t of qTokens) {
        if (docTokens.has(t)) score += 2;
      }
      if (wantsOrder && c.kind === "order") score += 6;
      if (c.kind === "item" && maxPrice !== null) {
        score += c.price <= maxPrice ? 3 : -3;
      }
      if (c.type === "food" && wantsVeg) {
        score += c.veg ? 3 : -3;
      }
      return { c, score };
    })
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score || (b.c.createdSec || 0) - (a.c.createdSec || 0))
    .slice(0, 4)
    .map((r) => r.c);

  if (ranked.length === 0) {
    return {
      reply:
        "No exact match found yet. Try asking about veg food under ₹300, delivery fees, payment options, or tracking your latest order.",
      sources: [],
      mode: "firestore-rag",
    };
  }

  return {
    reply: ranked.map((r) => `• ${r.title}: ${r.text}`).join("\n"),
    sources: ranked.map((r) => ({ id: r.id, source: r.source, title: r.title })),
    mode: "firestore-rag",
  };
}

export default function QuickKartAssistant() {
  const { currentUser } = useAuth();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      text: "Welcome to QuickKart! Ask me about dishes, tech products, delivery policies, or your live order status.",
      sources: [],
      mode: "",
    },
  ]);

  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, open, sending]);

  if (!currentUser) return null;

  const sendQuestion = async (rawText) => {
    const question = String(rawText || input).trim();
    if (!question || sending) return;

    setInput("");
    setMessages((prev) => [...prev, { role: "user", text: question, sources: [], mode: "" }]);
    setSending(true);

    try {
      const chatFn = httpsCallable(functions, "quickkartChat");
      const res = await chatFn({ question });
      const data = res.data || {};
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: data.reply || "No answer returned.",
          sources: data.sources || [],
          mode: data.mode || "local-rag",
        },
      ]);
    } catch {
      const fallback = await runBrowserRag(question, currentUser.uid);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: fallback.reply,
          sources: fallback.sources,
          mode: fallback.mode,
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  return (
    <div style={{ position: "fixed", right: 20, bottom: 20, zIndex: 1200 }}>
      {open && (
        <div
          style={{
            width: 350,
            maxWidth: "calc(100vw - 32px)",
            height: 490,
            maxHeight: "calc(100vh - 110px)",
            marginBottom: 12,
            background: "var(--surface)",
            border: "1px solid var(--border-hover)",
            borderRadius: 18,
            boxShadow: "0 18px 48px rgba(0,0,0,0.6)",
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
          }}
        >
          {/* Header */}
          <div
            style={{
              padding: "14px 16px",
              background: "var(--header-bg)",
              borderBottom: "1px solid var(--border)",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: "50%",
                  background: "var(--gold-soft)",
                  border: "1px solid var(--border-hover)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "var(--gold)",
                }}
              >
                <Sparkles size={17} />
              </span>
              <div>
                <div
                  style={{
                    fontFamily: "var(--font-serif)",
                    color: "var(--gold)",
                    fontSize: "0.95rem",
                    fontWeight: 700,
                  }}
                >
                  QuickKart Assistant
                </div>
                <div style={{ fontSize: "0.7rem", color: "var(--muted)" }}>
                  Live RAG • Catalog, Policies & Orders
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close chatbot"
              style={{
                background: "transparent",
                border: "none",
                color: "var(--muted)",
                cursor: "pointer",
              }}
            >
              <X size={18} />
            </button>
          </div>

          {/* Messages */}
          <div
            style={{
              flex: 1,
              overflowY: "auto",
              padding: 14,
              display: "flex",
              flexDirection: "column",
              gap: 12,
            }}
          >
            {messages.map((msg, idx) => {
              const isUser = msg.role === "user";
              return (
                <div
                  key={idx}
                  style={{
                    alignSelf: isUser ? "flex-end" : "flex-start",
                    maxWidth: "88%",
                  }}
                >
                  <div
                    style={{
                      background: isUser ? "var(--gold-soft)" : "var(--card)",
                      border: `1px solid ${isUser ? "var(--border-hover)" : "var(--border-subtle)"}`,
                      color: "var(--text)",
                      borderRadius: 12,
                      padding: "10px 12px",
                      fontSize: "0.84rem",
                      lineHeight: 1.5,
                      whiteSpace: "pre-line",
                    }}
                  >
                    {!isUser && (
                      <div
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 5,
                          color: "var(--gold)",
                          fontSize: "0.7rem",
                          fontWeight: 700,
                          marginBottom: 4,
                        }}
                      >
                        <Bot size={12} />
                        {msg.mode === "gemini-rag"
                          ? "RAG • GEMINI"
                          : msg.mode === "firestore-rag"
                          ? "RAG • FIRESTORE"
                          : "ASSISTANT"}
                      </div>
                    )}
                    <div>{msg.text}</div>
                  </div>

                  {msg.sources && msg.sources.length > 0 && (
                    <div
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        gap: 5,
                        marginTop: 6,
                      }}
                    >
                      {msg.sources.slice(0, 3).map((src) => (
                        <span
                          key={src.id}
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 4,
                            fontSize: "0.66rem",
                            color: "var(--gold)",
                            background: "rgba(223, 192, 112, 0.08)",
                            border: "1px solid var(--border)",
                            borderRadius: 999,
                            padding: "2px 8px",
                          }}
                        >
                          <Database size={10} /> {src.source}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}

            {sending && (
              <div style={{ fontSize: "0.8rem", color: "var(--muted)", fontStyle: "italic" }}>
                Searching live records...
              </div>
            )}
            <div ref={endRef} />
          </div>

          {/* Quick Prompts */}
          <div
            style={{
              display: "flex",
              gap: 6,
              overflowX: "auto",
              padding: "8px 12px",
              borderTop: "1px solid var(--border-subtle)",
            }}
          >
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => sendQuestion(s)}
                disabled={sending}
                style={{
                  whiteSpace: "nowrap",
                  background: "var(--card)",
                  border: "1px solid var(--border)",
                  color: "var(--text)",
                  borderRadius: 999,
                  padding: "4px 10px",
                  fontSize: "0.72rem",
                  cursor: "pointer",
                  fontFamily: "inherit",
                }}
              >
                {s}
              </button>
            ))}
          </div>

          {/* Input */}
          <form
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              sendQuestion(input);
            }}
            style={{
              display: "flex",
              gap: 8,
              padding: 10,
              background: "var(--header-bg)",
              borderTop: "1px solid var(--border-subtle)",
            }}
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about food, tech or orders..."
              style={{
                flex: 1,
                background: "var(--card)",
                border: "1px solid var(--border)",
                borderRadius: 999,
                padding: "9px 14px",
                color: "var(--text)",
                fontSize: "0.84rem",
                outline: "none",
                fontFamily: "inherit",
              }}
            />
            <button
              type="submit"
              className="btn btn-gold"
              disabled={sending || !input.trim()}
              aria-label="Send message"
              style={{ borderRadius: "50%", width: 38, height: 38, padding: 0 }}
            >
              <Send size={15} />
            </button>
          </form>
        </div>
      )}

      {/* Floating Toggle */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="btn btn-gold"
        style={{
          marginLeft: "auto",
          borderRadius: 999,
          padding: "12px 18px",
          boxShadow: "0 10px 28px rgba(0,0,0,0.45)",
        }}
      >
        <Sparkles size={17} /> {open ? "Close AI" : "Ask QuickKart"}
      </button>
    </div>
  );
}