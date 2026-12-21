import { useEffect, useMemo, useState } from "react";
import {
  collection,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  serverTimestamp,
} from "firebase/firestore";
import {
  Package,
  ShoppingBag,
  Users,
  BookOpen,
  Pencil,
  Trash2,
  Database,
  Search,
  ChevronDown,
  ChevronUp,
  Mail,
  Phone,
  MapPin,
} from "lucide-react";
import { db } from "../firebase";
import { products as sampleProducts } from "../data/products";
import { foodItems as sampleFood } from "../data/food";

const ORDER_STATUSES = [
  "Placed",
  "Preparing",
  "Out for Delivery",
  "Delivered",
  "Cancelled",
];

const KB_CATEGORIES = [
  "Delivery",
  "Payments",
  "Orders",
  "Returns",
  "Offers",
  "Support",
];

const DEFAULT_POLICIES = [
  {
    title: "Delivery Fee, GST & Delivery Time",
    category: "Delivery",
    content:
      "QuickKart charges a flat ₹40 delivery fee per combined order plus 5% GST on the cart subtotal. Gourmet dining dishes typically arrive in 25 to 35 minutes across Erode (638001), while curated shopping products arrive the same day or next working day.",
  },
  {
    title: "Customer Support & Operating Hours",
    category: "Support",
    content:
      "QuickKart support operates daily from 8:00 AM to 11:00 PM IST. Contact us at aathisakthi1206@gmail.com or +91 9488757560 for urgent order issues in Erode, Tamil Nadu 638001.",
  },
  {
    title: "Order Tracking & Status Stages",
    category: "Orders",
    content:
      "Every order progresses through Placed, Preparing, Out for Delivery, and Delivered (or Cancelled). Customers can view live status inside the My Orders page or ask QuickKart Assistant to check their latest order.",
  },
  {
    title: "Cancellation & Refund Policy",
    category: "Returns",
    content:
      "Food orders can be cancelled before the status moves to Preparing. Curated shopping products can be requested for return within 7 days of delivery in unused condition.",
  },
  {
    title: "Customer Support & Operating Hours",
    category: "Support",
    content:
      "QuickKart support operates daily from 8:00 AM to 11:00 PM IST. Contact us at support@quickkart.app or +91 98765 43210 for urgent order issues in Erode, Tamil Nadu.",
  },
];

const EMPTY_ITEM_FORM = {
  name: "",
  type: "product",
  category: "",
  cuisine: "",
  price: "",
  rating: "4.7",
  deliveryTime: "25 mins",
  veg: true,
  image: "",
  description: "",
};

const EMPTY_KB_FORM = {
  title: "",
  category: "Delivery",
  content: "",
};

const formatDate = (ts) => {
  if (!ts?.toDate) return "Just now";
  return ts.toDate().toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

export default function Admin() {
  const [activeTab, setActiveTab] = useState("users");
  const [orders, setOrders] = useState([]);
  const [items, setItems] = useState([]);
  const [users, setUsers] = useState([]);
  const [kbDocs, setKbDocs] = useState([]);
  const [loading, setLoading] = useState(true);

  const [customerSearch, setCustomerSearch] = useState("");
  const [expandedCustomerId, setExpandedCustomerId] = useState(null);

  const [itemForm, setItemForm] = useState(EMPTY_ITEM_FORM);
  const [editingItemId, setEditingItemId] = useState(null);

  const [kbForm, setKbForm] = useState(EMPTY_KB_FORM);
  const [editingKbId, setEditingKbId] = useState(null);

  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const fetchAll = async () => {
    const [orderSnap, itemSnap, userSnap] = await Promise.all([
      getDocs(collection(db, "orders")),
      getDocs(collection(db, "items")),
      getDocs(collection(db, "users")),
    ]);

    let loadedKb = [];
    let kbWarning = "";
    try {
      const kbSnap = await getDocs(collection(db, "knowledge_base"));
      loadedKb = kbSnap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort(
          (a, b) =>
            (b.updatedAt?.seconds || b.createdAt?.seconds || 0) -
            (a.updatedAt?.seconds || a.createdAt?.seconds || 0)
        );
    } catch {
      kbWarning = "Publish updated firestore.rules to enable the RAG Knowledge Base tab.";
    }

    return {
      orders: orderSnap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)),
      items: itemSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
      users: userSnap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => (a.name || "").localeCompare(b.name || "")),
      kbDocs: loadedKb,
      kbWarning,
    };
  };

  useEffect(() => {
    let cancelled = false;
    async function init() {
      try {
        const data = await fetchAll();
        if (!cancelled) {
          setOrders(data.orders);
          setItems(data.items);
          setUsers(data.users);
          setKbDocs(data.kbDocs);
          if (data.kbWarning) setError(data.kbWarning);
        }
      } catch {
        if (!cancelled) {
          setError(
            "Could not load admin data. Check that your account role is exactly 'admin' and firestore.rules are published."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    init();
    return () => {
      cancelled = true;
    };
  }, []);

  const refreshData = async () => {
    const data = await fetchAll();
    setOrders(data.orders);
    setItems(data.items);
    setUsers(data.users);
    setKbDocs(data.kbDocs);
  };

  const customerSummaries = useMemo(() => {
    const needle = customerSearch.trim().toLowerCase();
    return users
      .map((u) => {
        const userOrders = orders.filter(
          (o) => o.userId === u.id || (u.uid && o.userId === u.uid)
        );
        const totalSpent = userOrders
          .filter((o) => o.status !== "Cancelled")
          .reduce((sum, o) => sum + (Number(o.total) || 0), 0);
        return { user: u, userOrders, totalSpent };
      })
      .filter(({ user }) => {
        if (!needle) return true;
        return (
          user.name?.toLowerCase().includes(needle) ||
          user.email?.toLowerCase().includes(needle) ||
          user.phone?.toLowerCase().includes(needle) ||
          user.address?.toLowerCase().includes(needle)
        );
      });
  }, [users, orders, customerSearch]);

  const totalRevenue = useMemo(
    () =>
      orders
        .filter((o) => o.status !== "Cancelled")
        .reduce((sum, o) => sum + (Number(o.total) || 0), 0),
    [orders]
  );

  const handleStatusChange = async (orderId, newStatus) => {
    setError("");
    setMessage("");
    try {
      await updateDoc(doc(db, "orders", orderId), { status: newStatus });
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o))
      );
      setMessage(`Order #${orderId.slice(0, 8).toUpperCase()} updated to ${newStatus}.`);
    } catch {
      setError("Failed to update order status.");
    }
  };

  const handleSubmitItem = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");

    if (!itemForm.name.trim() || !itemForm.price || !itemForm.image.trim()) {
      return setError("Item Name, Price, and Image URL are required.");
    }

    const payload = {
      name: itemForm.name.trim(),
      type: itemForm.type,
      category: itemForm.category.trim() || (itemForm.type === "food" ? "Dining" : "Tech"),
      cuisine: itemForm.type === "food" ? itemForm.cuisine.trim() || "Signature" : "",
      price: Number(itemForm.price),
      rating: Number(itemForm.rating) || 4.6,
      deliveryTime: itemForm.type === "food" ? itemForm.deliveryTime.trim() || "25 mins" : "",
      veg: itemForm.type === "food" ? Boolean(itemForm.veg) : true,
      image: itemForm.image.trim(),
      description: itemForm.description.trim(),
    };

    setBusy(true);
    try {
      if (editingItemId) {
        await updateDoc(doc(db, "items", editingItemId), payload);
        setMessage("Item updated successfully.");
      } else {
        await addDoc(collection(db, "items"), {
          ...payload,
          createdAt: serverTimestamp(),
        });
        setMessage("Item added successfully.");
      }
      setItemForm(EMPTY_ITEM_FORM);
      setEditingItemId(null);
      await refreshData();
    } catch {
      setError("Could not save item. Check Firestore rules.");
    } finally {
      setBusy(false);
    }
  };

  const handleEditItem = (item) => {
    setEditingItemId(item.id);
    setItemForm({
      name: item.name || "",
      type: item.type || "product",
      category: item.category || "",
      cuisine: item.cuisine || "",
      price: String(item.price || ""),
      rating: String(item.rating || "4.7"),
      deliveryTime: item.deliveryTime || "25 mins",
      veg: item.veg !== false,
      image: item.image || "",
      description: item.description || "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDeleteItem = async (itemId) => {
    if (!window.confirm("Delete this item permanently?")) return;
    setError("");
    setMessage("");
    try {
      await deleteDoc(doc(db, "items", itemId));
      setItems((prev) => prev.filter((i) => i.id !== itemId));
      setMessage("Item deleted.");
    } catch {
      setError("Could not delete item.");
    }
  };

  const handleSeedItems = async () => {
    setError("");
    setMessage("");
    setBusy(true);
    try {
      const combined = [
        ...sampleProducts.map((p) => {
          const payload = { ...p, type: "product", createdAt: serverTimestamp() };
          delete payload.id;
          return payload;
        }),
        ...sampleFood.map((f) => {
          const payload = { ...f, type: "food", createdAt: serverTimestamp() };
          delete payload.id;
          return payload;
        }),
      ];
      await Promise.all(combined.map((docData) => addDoc(collection(db, "items"), docData)));
      await refreshData();
      setMessage(`Loaded ${combined.length} sample items into Firestore.`);
    } catch {
      setError("Failed to load sample items.");
    } finally {
      setBusy(false);
    }
  };

  const handleSubmitKb = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");

    if (kbForm.title.trim().length < 3 || kbForm.content.trim().length < 15) {
      return setError("Enter a clear title (min 3 chars) and detailed content (min 15 chars).");
    }

    const payload = {
      title: kbForm.title.trim(),
      category: kbForm.category,
      content: kbForm.content.trim(),
      updatedAt: serverTimestamp(),
    };

    setBusy(true);
    try {
      if (editingKbId) {
        await updateDoc(doc(db, "knowledge_base", editingKbId), payload);
        setMessage("Knowledge base document updated.");
      } else {
        await addDoc(collection(db, "knowledge_base"), {
          ...payload,
          createdAt: serverTimestamp(),
        });
        setMessage("Knowledge base document added to RAG index.");
      }
      setKbForm(EMPTY_KB_FORM);
      setEditingKbId(null);
      await refreshData();
    } catch {
      setError("Could not save knowledge doc. Publish firestore.rules with knowledge_base access.");
    } finally {
      setBusy(false);
    }
  };

  const handleEditKb = (kbDoc) => {
    setEditingKbId(kbDoc.id);
    setKbForm({
      title: kbDoc.title || "",
      category: kbDoc.category || "Delivery",
      content: kbDoc.content || "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDeleteKb = async (kbId) => {
    if (!window.confirm("Remove this knowledge doc from the RAG chatbot?")) return;
    setError("");
    setMessage("");
    try {
      await deleteDoc(doc(db, "knowledge_base", kbId));
      setKbDocs((prev) => prev.filter((k) => k.id !== kbId));
      setMessage("Knowledge base document removed.");
    } catch {
      setError("Could not delete knowledge doc.");
    }
  };

  const handleSeedPolicies = async () => {
    setError("");
    setMessage("");
    setBusy(true);
    try {
      await Promise.all(
        DEFAULT_POLICIES.map((p) =>
          addDoc(collection(db, "knowledge_base"), {
            ...p,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        )
      );
      await refreshData();
      setMessage(`Loaded ${DEFAULT_POLICIES.length} default policy docs.`);
    } catch {
      setError("Could not seed policies. Make sure firestore.rules includes knowledge_base.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container" style={{ padding: "34px 22px 60px" }}>
      <h1
        style={{
          fontFamily: "var(--font-serif)",
          color: "var(--gold)",
          fontSize: "1.9rem",
          marginBottom: 8,
        }}
      >
        Admin Dashboard
      </h1>
      <p style={{ color: "var(--muted)", marginBottom: 20, fontSize: "0.9rem" }}>
        All customer accounts, order histories, catalog items & RAG knowledge live here
      </p>

      {/* Summary Stats */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
          gap: 14,
          marginBottom: 24,
        }}
      >
        {[
          { label: "Total Customers", value: users.length },
          { label: "Total Orders", value: orders.length },
          { label: "Active Revenue", value: `₹${totalRevenue}` },
          { label: "Catalog Items", value: items.length },
        ].map((stat) => (
          <div
            key={stat.label}
            style={{
              background: "var(--card)",
              border: "1px solid var(--border)",
              borderRadius: 14,
              padding: "16px 18px",
            }}
          >
            <div style={{ fontSize: "0.78rem", color: "var(--muted)" }}>{stat.label}</div>
            <div
              style={{
                fontSize: "1.45rem",
                fontWeight: 800,
                color: "var(--gold-bright)",
                marginTop: 4,
              }}
            >
              {stat.value}
            </div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 22 }}>
        <button
          type="button"
          className={activeTab === "users" ? "btn btn-gold" : "btn btn-outline-gold"}
          onClick={() => setActiveTab("users")}
        >
          <Users size={16} /> Customers & Details ({users.length})
        </button>
        <button
          type="button"
          className={activeTab === "orders" ? "btn btn-gold" : "btn btn-outline-gold"}
          onClick={() => setActiveTab("orders")}
        >
          <Package size={16} /> All Orders ({orders.length})
        </button>
        <button
          type="button"
          className={activeTab === "items" ? "btn btn-gold" : "btn btn-outline-gold"}
          onClick={() => setActiveTab("items")}
        >
          <ShoppingBag size={16} /> Manage Items ({items.length})
        </button>
        <button
          type="button"
          className={activeTab === "rag" ? "btn btn-gold" : "btn btn-outline-gold"}
          onClick={() => setActiveTab("rag")}
        >
          <BookOpen size={16} /> RAG Knowledge ({kbDocs.length})
        </button>
      </div>

      {error && <div className="alert-box alert-err">{error}</div>}
      {message && <div className="alert-box alert-ok">{message}</div>}

      {loading ? (
        <p style={{ color: "var(--muted)", textAlign: "center", padding: "50px 0" }}>
          Loading dashboard data...
        </p>
      ) : activeTab === "users" ? (
        <div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              background: "var(--card)",
              border: "1px solid var(--border)",
              borderRadius: 999,
              padding: "9px 16px",
              maxWidth: 400,
              marginBottom: 18,
            }}
          >
            <Search size={16} color="#dfc070" />
            <input
              type="text"
              placeholder="Search customer name, email, phone..."
              value={customerSearch}
              onChange={(e) => setCustomerSearch(e.target.value)}
              style={{
                background: "transparent",
                border: "none",
                outline: "none",
                color: "var(--text)",
                fontSize: "0.86rem",
                width: "100%",
                fontFamily: "inherit",
              }}
            />
          </div>

          {customerSummaries.length === 0 ? (
            <div
              style={{
                background: "var(--card)",
                border: "1px solid var(--border)",
                borderRadius: 14,
                padding: 40,
                textAlign: "center",
                color: "var(--muted)",
              }}
            >
              No matching customers found.
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {customerSummaries.map(({ user, userOrders, totalSpent }) => {
                const isOpen = expandedCustomerId === user.id;
                return (
                  <div
                    key={user.id}
                    style={{
                      background: "var(--card)",
                      border: "1px solid var(--border)",
                      borderRadius: 14,
                      padding: 18,
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "flex-start",
                        flexWrap: "wrap",
                        gap: 14,
                      }}
                    >
                      <div style={{ flex: "1 1 280px" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                          <strong style={{ fontSize: "1.02rem", color: "var(--text)" }}>
                            {user.name || "Unnamed User"}
                          </strong>
                          <span className="lux-pill-tag">
                            {(user.role || "customer").toUpperCase()}
                          </span>
                        </div>

                        <div
                          style={{
                            display: "flex",
                            flexDirection: "column",
                            gap: 5,
                            marginTop: 8,
                            fontSize: "0.84rem",
                            color: "var(--muted)",
                          }}
                        >
                          <span style={{ display: "inline-flex", alignItems: "center", gap: 7 }}>
                            <Mail size={14} color="#dfc070" /> {user.email || "—"}
                          </span>
                          <span style={{ display: "inline-flex", alignItems: "center", gap: 7 }}>
                            <Phone size={14} color="#dfc070" /> {user.phone || "—"}
                          </span>
                          <span style={{ display: "inline-flex", alignItems: "center", gap: 7 }}>
                            <MapPin size={14} color="#dfc070" /> {user.address || "—"}
                          </span>
                        </div>
                      </div>

                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "flex-end",
                          gap: 8,
                        }}
                      >
                        <div style={{ fontSize: "0.82rem", color: "var(--muted)" }}>
                          Orders:{" "}
                          <strong style={{ color: "var(--text)" }}>{userOrders.length}</strong>
                        </div>
                        <div style={{ fontSize: "1.05rem", fontWeight: 700, color: "var(--gold-bright)" }}>
                          Spent: ₹{totalSpent}
                        </div>
                        <button
                          type="button"
                          className="btn btn-outline-gold"
                          style={{ padding: "6px 14px", fontSize: "0.78rem" }}
                          onClick={() =>
                            setExpandedCustomerId(isOpen ? null : user.id)
                          }
                        >
                          {isOpen ? (
                            <>
                              Hide Orders <ChevronUp size={14} />
                            </>
                          ) : (
                            <>
                              View Orders <ChevronDown size={14} />
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    {isOpen && (
                      <div
                        style={{
                          marginTop: 16,
                          paddingTop: 14,
                          borderTop: "1px solid var(--border-subtle)",
                          display: "flex",
                          flexDirection: "column",
                          gap: 10,
                        }}
                      >
                        {userOrders.length === 0 ? (
                          <p style={{ fontSize: "0.84rem", color: "var(--muted)" }}>
                            This customer has not placed any orders yet.
                          </p>
                        ) : (
                          userOrders.map((order) => (
                            <div
                              key={order.id}
                              style={{
                                background: "var(--surface)",
                                border: "1px solid var(--border-subtle)",
                                borderRadius: 10,
                                padding: 12,
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                flexWrap: "wrap",
                                gap: 12,
                              }}
                            >
                              <div style={{ flex: "1 1 240px" }}>
                                <strong style={{ color: "var(--gold)", fontSize: "0.88rem" }}>
                                  #{order.id.slice(0, 8).toUpperCase()}
                                </strong>{" "}
                                <span style={{ color: "var(--muted)", fontSize: "0.78rem" }}>
                                  • {formatDate(order.createdAt)} • {order.paymentMethod}
                                </span>
                                <div style={{ fontSize: "0.82rem", color: "var(--muted)", marginTop: 4 }}>
                                  {(order.items || [])
                                    .map((i) => `${i.name} × ${i.qty}`)
                                    .join(", ")}
                                </div>
                              </div>

                              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                                <strong style={{ color: "var(--gold-bright)", fontSize: "0.95rem" }}>
                                  ₹{order.total}
                                </strong>
                                <select
                                  value={order.status || "Placed"}
                                  onChange={(e) =>
                                    handleStatusChange(order.id, e.target.value)
                                  }
                                  style={{
                                    background: "#0f0e12",
                                    color: "var(--text)",
                                    border: "1px solid var(--border-hover)",
                                    borderRadius: 8,
                                    padding: "6px 10px",
                                    fontSize: "0.8rem",
                                    fontFamily: "inherit",
                                    cursor: "pointer",
                                  }}
                                >
                                  {ORDER_STATUSES.map((st) => (
                                    <option key={st} value={st}>
                                      {st}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : activeTab === "orders" ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {orders.length === 0 ? (
            <div
              style={{
                background: "var(--card)",
                border: "1px solid var(--border)",
                borderRadius: 14,
                padding: 40,
                textAlign: "center",
                color: "var(--muted)",
              }}
            >
              No customer orders yet.
            </div>
          ) : (
            orders.map((order) => (
              <div
                key={order.id}
                style={{
                  background: "var(--card)",
                  border: "1px solid var(--border)",
                  borderRadius: 14,
                  padding: 18,
                  display: "flex",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  gap: 16,
                }}
              >
                <div style={{ flex: "1 1 280px" }}>
                  <strong style={{ color: "var(--gold)" }}>
                    #{order.id.slice(0, 8).toUpperCase()}
                  </strong>{" "}
                  <span style={{ color: "var(--muted)", fontSize: "0.82rem" }}>
                    • {formatDate(order.createdAt)} • {order.paymentMethod}
                  </span>
                  <div style={{ marginTop: 6, fontSize: "0.9rem" }}>
                    <strong>{order.customerName}</strong> ({order.phone})
                  </div>
                  <div style={{ color: "var(--muted)", fontSize: "0.82rem", marginTop: 3 }}>
                    {order.address}
                  </div>
                  <div style={{ color: "var(--muted)", fontSize: "0.82rem", marginTop: 8 }}>
                    {(order.items || []).map((i) => `${i.name} × ${i.qty}`).join(", ")}
                  </div>
                </div>

                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "flex-end",
                    gap: 10,
                  }}
                >
                  <strong style={{ fontSize: "1.1rem", color: "var(--gold-bright)" }}>
                    ₹{order.total}
                  </strong>
                  <select
                    value={order.status || "Placed"}
                    onChange={(e) => handleStatusChange(order.id, e.target.value)}
                    style={{
                      background: "#0f0e12",
                      color: "var(--text)",
                      border: "1px solid var(--border-hover)",
                      borderRadius: 8,
                      padding: "7px 12px",
                      fontSize: "0.84rem",
                      fontFamily: "inherit",
                      cursor: "pointer",
                    }}
                  >
                    {ORDER_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            ))
          )}
        </div>
      ) : activeTab === "items" ? (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
            gap: 24,
            alignItems: "start",
          }}
        >
          <form
            onSubmit={handleSubmitItem}
            noValidate
            style={{
              background: "var(--card)",
              border: "1px solid var(--border)",
              borderRadius: 16,
              padding: 22,
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 16,
              }}
            >
              <h2 style={{ color: "var(--gold)", fontSize: "1.1rem" }}>
                {editingItemId ? "Edit Item" : "Add New Item"}
              </h2>
              {items.length === 0 && (
                <button
                  type="button"
                  className="btn btn-outline-gold"
                  style={{ padding: "5px 12px", fontSize: "0.75rem" }}
                  onClick={handleSeedItems}
                  disabled={busy}
                >
                  <Database size={13} /> Load Sample Items
                </button>
              )}
            </div>

            <div className="form-group">
              <label>Item Type</label>
              <select
                value={itemForm.type}
                onChange={(e) => setItemForm({ ...itemForm, type: e.target.value })}
              >
                <option value="product">Shopping Product</option>
                <option value="food">Food / Dining Dish</option>
              </select>
            </div>

            <div className="form-group">
              <label>Name</label>
              <input
                value={itemForm.name}
                onChange={(e) => setItemForm({ ...itemForm, name: e.target.value })}
                placeholder="e.g., Wireless Headphones or Royal Biryani"
              />
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <div className="form-group">
                <label>Price (₹)</label>
                <input
                  type="number"
                  min="1"
                  value={itemForm.price}
                  onChange={(e) => setItemForm({ ...itemForm, price: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Rating</label>
                <input
                  type="number"
                  step="0.1"
                  min="1"
                  max="5"
                  value={itemForm.rating}
                  onChange={(e) => setItemForm({ ...itemForm, rating: e.target.value })}
                />
              </div>
            </div>

            <div className="form-group">
              <label>Category</label>
              <input
                value={itemForm.category}
                onChange={(e) => setItemForm({ ...itemForm, category: e.target.value })}
                placeholder={itemForm.type === "food" ? "Biryani / South Indian" : "Audio / Watches"}
              />
            </div>

            {itemForm.type === "food" && (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div className="form-group">
                  <label>Cuisine</label>
                  <input
                    value={itemForm.cuisine}
                    onChange={(e) => setItemForm({ ...itemForm, cuisine: e.target.value })}
                    placeholder="Royal Awadhi"
                  />
                </div>
                <div className="form-group">
                  <label>Delivery Time</label>
                  <input
                    value={itemForm.deliveryTime}
                    onChange={(e) => setItemForm({ ...itemForm, deliveryTime: e.target.value })}
                  />
                </div>
              </div>
            )}

            {itemForm.type === "food" && (
              <label
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                  fontSize: "0.85rem",
                  marginBottom: 14,
                  cursor: "pointer",
                }}
              >
                <input
                  type="checkbox"
                  checked={itemForm.veg}
                  onChange={(e) => setItemForm({ ...itemForm, veg: e.target.checked })}
                />
                Pure Vegetarian Dish
              </label>
            )}

            <div className="form-group">
              <label>Image URL</label>
              <input
                value={itemForm.image}
                onChange={(e) => setItemForm({ ...itemForm, image: e.target.value })}
                placeholder="https://images.unsplash.com/..."
              />
            </div>

            <div className="form-group">
              <label>Description</label>
              <textarea
                rows="2"
                value={itemForm.description}
                onChange={(e) => setItemForm({ ...itemForm, description: e.target.value })}
              />
            </div>

            <div style={{ display: "flex", gap: 10 }}>
              <button type="submit" className="btn btn-gold" style={{ flex: 1 }} disabled={busy}>
                {busy ? "Saving..." : editingItemId ? "Update Item" : "Add Item"}
              </button>
              {editingItemId && (
                <button
                  type="button"
                  className="btn btn-outline-gold"
                  onClick={() => {
                    setEditingItemId(null);
                    setItemForm(EMPTY_ITEM_FORM);
                  }}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {items.length === 0 ? (
              <div
                style={{
                  background: "var(--card)",
                  border: "1px solid var(--border)",
                  borderRadius: 14,
                  padding: 36,
                  textAlign: "center",
                  color: "var(--muted)",
                }}
              >
                <p style={{ marginBottom: 14 }}>Firestore catalog is empty.</p>
                <button
                  type="button"
                  className="btn btn-gold"
                  onClick={handleSeedItems}
                  disabled={busy}
                >
                  <Database size={16} /> Load Sample Items
                </button>
              </div>
            ) : (
              items.map((item) => (
                <div
                  key={item.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    background: "var(--card)",
                    border: "1px solid var(--border-subtle)",
                    borderRadius: 12,
                    padding: 12,
                  }}
                >
                  <img
                    src={item.image}
                    alt={item.name}
                    style={{
                      width: 58,
                      height: 58,
                      borderRadius: 8,
                      objectFit: "cover",
                      flexShrink: 0,
                    }}
                  />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <strong
                        style={{
                          fontSize: "0.9rem",
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        {item.name}
                      </strong>
                      <span className="lux-pill-tag">{(item.type || "product").toUpperCase()}</span>
                    </div>
                    <div style={{ fontSize: "0.8rem", color: "var(--gold)", marginTop: 3 }}>
                      ₹{item.price} • {item.category}
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 8 }}>
                    <button
                      type="button"
                      className="btn btn-outline-gold"
                      style={{ padding: "6px 8px" }}
                      onClick={() => handleEditItem(item)}
                      aria-label="Edit item"
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteItem(item.id)}
                      aria-label="Delete item"
                      style={{
                        background: "rgba(248, 113, 113, 0.12)",
                        border: "1px solid rgba(248, 113, 113, 0.35)",
                        color: "var(--danger)",
                        borderRadius: 999,
                        padding: "6px 8px",
                        cursor: "pointer",
                      }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
            gap: 24,
            alignItems: "start",
          }}
        >
          <form
            onSubmit={handleSubmitKb}
            noValidate
            style={{
              background: "var(--card)",
              border: "1px solid var(--border)",
              borderRadius: 16,
              padding: 22,
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 8,
                marginBottom: 14,
              }}
            >
              <h2 style={{ color: "var(--gold)", fontSize: "1.1rem" }}>
                {editingKbId ? "Edit Knowledge Doc" : "Add RAG Knowledge Doc"}
              </h2>
              {kbDocs.length === 0 && (
                <button
                  type="button"
                  className="btn btn-outline-gold"
                  style={{ padding: "5px 12px", fontSize: "0.75rem" }}
                  onClick={handleSeedPolicies}
                  disabled={busy}
                >
                  <Database size={13} /> Load Defaults
                </button>
              )}
            </div>

            <div className="form-group">
              <label>Document Title</label>
              <input
                value={kbForm.title}
                onChange={(e) => setKbForm({ ...kbForm, title: e.target.value })}
                placeholder="e.g., Weekend Promo Code Policy"
              />
            </div>

            <div className="form-group">
              <label>Category</label>
              <select
                value={kbForm.category}
                onChange={(e) => setKbForm({ ...kbForm, category: e.target.value })}
              >
                {KB_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Answer Content (Retrieved Context)</label>
              <textarea
                rows="4"
                value={kbForm.content}
                onChange={(e) => setKbForm({ ...kbForm, content: e.target.value })}
                placeholder="Write clear factual details the chatbot should quote when users ask..."
              />
            </div>

            <div style={{ display: "flex", gap: 10 }}>
              <button type="submit" className="btn btn-gold" style={{ flex: 1 }} disabled={busy}>
                {busy ? "Saving..." : editingKbId ? "Update Doc" : "Add to RAG"}
              </button>
              {editingKbId && (
                <button
                  type="button"
                  className="btn btn-outline-gold"
                  onClick={() => {
                    setEditingKbId(null);
                    setKbForm(EMPTY_KB_FORM);
                  }}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {kbDocs.length === 0 ? (
              <div
                style={{
                  background: "var(--card)",
                  border: "1px solid var(--border)",
                  borderRadius: 14,
                  padding: 36,
                  textAlign: "center",
                  color: "var(--muted)",
                }}
              >
                <p style={{ marginBottom: 14 }}>
                  No custom knowledge docs yet. Load QuickKart default policies for RAG chatbot.
                </p>
                <button
                  type="button"
                  className="btn btn-gold"
                  onClick={handleSeedPolicies}
                  disabled={busy}
                >
                  <Database size={16} /> Load Default Policies
                </button>
              </div>
            ) : (
              kbDocs.map((kbDoc) => (
                <div
                  key={kbDoc.id}
                  style={{
                    background: "var(--card)",
                    border: "1px solid var(--border-subtle)",
                    borderRadius: 12,
                    padding: 16,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                      gap: 12,
                      marginBottom: 8,
                    }}
                  >
                    <div>
                      <span
                        className="lux-pill-tag"
                        style={{ marginBottom: 6, display: "inline-block" }}
                      >
                        {(kbDoc.category || "Policy").toUpperCase()}
                      </span>
                      <h3 style={{ fontSize: "0.95rem", color: "var(--text)" }}>
                        {kbDoc.title}
                      </h3>
                    </div>
                    <div style={{ display: "flex", gap: 8, flexShrink: 0 }}>
                      <button
                        type="button"
                        className="btn btn-outline-gold"
                        style={{ padding: "5px 8px" }}
                        onClick={() => handleEditKb(kbDoc)}
                        aria-label="Edit knowledge doc"
                      >
                        <Pencil size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteKb(kbDoc.id)}
                        aria-label="Delete knowledge doc"
                        style={{
                          background: "rgba(248, 113, 113, 0.12)",
                          border: "1px solid rgba(248, 113, 113, 0.35)",
                          color: "var(--danger)",
                          borderRadius: 999,
                          padding: "5px 8px",
                          cursor: "pointer",
                        }}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                  <p style={{ fontSize: "0.84rem", color: "var(--muted)", lineHeight: 1.55 }}>
                    {kbDoc.content}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}