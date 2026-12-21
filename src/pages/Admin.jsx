import { useEffect, useState } from "react";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  serverTimestamp,
  updateDoc,
  writeBatch,
} from "firebase/firestore";
import { ClipboardList, Package, Users } from "lucide-react";
import { db } from "../firebase";
import { products } from "../data/products";
import { foodItems } from "../data/food";

const orderStatuses = ["Placed", "Preparing", "Out for Delivery", "Delivered", "Cancelled"];
const tabs = [
  { id: "orders", label: "Orders", icon: ClipboardList },
  { id: "items", label: "Manage Items", icon: Package },
  { id: "customers", label: "Customers", icon: Users },
];

const emptyItem = {
  name: "",
  type: "product",
  category: "",
  cuisine: "",
  price: "",
  rating: "",
  image: "",
  description: "",
  deliveryTime: "",
  veg: true,
};

async function readAdminData() {
  const [ordersSnapshot, itemsSnapshot, customersSnapshot] = await Promise.all([
    getDocs(collection(db, "orders")),
    getDocs(collection(db, "items")),
    getDocs(collection(db, "users")),
  ]);

  const orders = ordersSnapshot.docs.map((snapshot) => ({
    id: snapshot.id,
    ...snapshot.data(),
  }));
  orders.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));

  return {
    orders,
    items: itemsSnapshot.docs.map((snapshot) => ({
      id: snapshot.id,
      ...snapshot.data(),
    })),
    customers: customersSnapshot.docs.map((snapshot) => ({
      id: snapshot.id,
      ...snapshot.data(),
    })),
  };
}

function getErrorMessage(error) {
  if (error?.code === "permission-denied") {
    return "Permission denied. Check the Firestore security rules and confirm this account has the admin role.";
  }
  return `Could not load or update admin data (${error?.code || error?.message || "unknown error"}).`;
}

export default function Admin() {
  const [activeTab, setActiveTab] = useState("orders");
  const [orders, setOrders] = useState([]);
  const [items, setItems] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingItem, setSavingItem] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [editingId, setEditingId] = useState("");
  const [itemForm, setItemForm] = useState(emptyItem);

  useEffect(() => {
    let active = true;
    readAdminData()
      .then((data) => {
        if (active) {
          setOrders(data.orders);
          setItems(data.items);
          setCustomers(data.customers);
        }
      })
      .catch((loadError) => {
        console.error("Admin data load error:", loadError);
        if (active) setError(getErrorMessage(loadError));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const refreshData = async () => {
    const data = await readAdminData();
    setOrders(data.orders);
    setItems(data.items);
    setCustomers(data.customers);
  };

  const handleStatusChange = async (orderId, status) => {
    setError("");
    setNotice("");
    try {
      await updateDoc(doc(db, "orders", orderId), { status });
      setOrders((current) =>
        current.map((order) => (order.id === orderId ? { ...order, status } : order))
      );
      setNotice("Order status updated.");
    } catch (updateError) {
      console.error("Order status update error:", updateError);
      setError(getErrorMessage(updateError));
    }
  };

  const handleItemChange = (event) => {
    const { name, value, checked, type } = event.target;
    setItemForm((current) => ({
      ...current,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleItemSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setNotice("");

    const price = Number(itemForm.price);
    const rating = Number(itemForm.rating);
    if (!Number.isFinite(price) || price <= 0) {
      setError("Enter a valid item price greater than zero.");
      return;
    }
    if (!Number.isFinite(rating) || rating < 0 || rating > 5) {
      setError("Enter a rating between 0 and 5.");
      return;
    }

    const itemData = {
      name: itemForm.name.trim(),
      type: itemForm.type,
      category: itemForm.category.trim(),
      price,
      rating,
      image: itemForm.image.trim(),
      description: itemForm.description.trim(),
      ...(itemForm.type === "food"
        ? {
            cuisine: itemForm.cuisine.trim(),
            deliveryTime: itemForm.deliveryTime.trim(),
            veg: itemForm.veg,
          }
        : {}),
    };

    setSavingItem(true);
    try {
      if (editingId) {
        await updateDoc(doc(db, "items", editingId), itemData);
        setNotice("Item updated.");
      } else {
        await addDoc(collection(db, "items"), {
          ...itemData,
          createdAt: serverTimestamp(),
        });
        setNotice("Item added.");
      }
      setItemForm(emptyItem);
      setEditingId("");
      await refreshData();
    } catch (saveError) {
      console.error("Item save error:", saveError);
      setError(getErrorMessage(saveError));
    } finally {
      setSavingItem(false);
    }
  };

  const handleEditItem = (item) => {
    setEditingId(item.id);
    setItemForm({
      ...emptyItem,
      ...item,
      price: String(item.price ?? ""),
      rating: String(item.rating ?? ""),
    });
    setError("");
    setNotice("");
  };

  const handleDeleteItem = async (itemId) => {
    if (!window.confirm("Delete this item from the catalog?")) return;
    setError("");
    setNotice("");
    try {
      await deleteDoc(doc(db, "items", itemId));
      setItems((current) => current.filter((item) => item.id !== itemId));
      setNotice("Item deleted.");
    } catch (deleteError) {
      console.error("Item delete error:", deleteError);
      setError(getErrorMessage(deleteError));
    }
  };

  const handleSeedItems = async () => {
    if (items.length > 0) {
      setError("Sample items can only be loaded when the catalog is empty.");
      return;
    }

    setError("");
    setNotice("");
    setSavingItem(true);
    try {
      const batch = writeBatch(db);
      [...products, ...foodItems].forEach(({ id, ...sample }) => {
        batch.set(doc(db, "items", `sample-${id}`), sample);
      });
      await batch.commit();
      await refreshData();
      setNotice("Sample products and food items loaded.");
    } catch (seedError) {
      console.error("Sample item seeding error:", seedError);
      setError(getErrorMessage(seedError));
    } finally {
      setSavingItem(false);
    }
  };

  return (
    <div className="container page-shell">
      <header className="page-heading">
        <p className="eyebrow">QuickKart control room</p>
        <h1>Admin Dashboard</h1>
        <p>Manage orders, catalog items, and customer profiles.</p>
      </header>

      {error && <div className="alert-box alert-err" role="alert">{error}</div>}
      {notice && <div className="alert-box alert-ok" role="status">{notice}</div>}

      <nav className="admin-tabs" aria-label="Admin sections">
        {tabs.map(({ id, label, icon: Icon }) => {
          const count = id === "orders" ? orders.length : id === "items" ? items.length : customers.length;
          return (
            <button
              key={id}
              type="button"
              className={`admin-tab${activeTab === id ? " active" : ""}`}
              onClick={() => setActiveTab(id)}
            >
              <Icon size={17} />
              {label}
              <span className="admin-tab-count">{count}</span>
            </button>
          );
        })}
      </nav>

      {loading ? (
        <div className="surface-panel loading-state">Loading dashboard data...</div>
      ) : (
        <>
          {activeTab === "orders" && (
            <section className="surface-panel">
              <div className="panel-heading">
                <div>
                  <h2>Customer Orders</h2>
                  <p>Review order details and update fulfillment status.</p>
                </div>
              </div>
              {orders.length === 0 ? (
                <p className="empty-note">No orders have been placed yet.</p>
              ) : (
                <div className="admin-list">
                  {orders.map((order) => (
                    <article className="admin-order" key={order.id}>
                      <div className="admin-order-head">
                        <div>
                          <h3>Order #{order.id.slice(0, 8).toUpperCase()}</h3>
                          <p>{order.customerName || "Customer"} · {order.customerEmail || ""}</p>
                        </div>
                        <label className="admin-status-control">
                          <span>Status</span>
                          <select
                            value={order.status || "Placed"}
                            onChange={(event) => handleStatusChange(order.id, event.target.value)}
                          >
                            {orderStatuses.map((status) => (
                              <option key={status} value={status}>{status}</option>
                            ))}
                          </select>
                        </label>
                      </div>
                      <div className="admin-order-meta">
                        <span>Phone: {order.phone || "—"}</span>
                        <span>Payment: {order.paymentMethod || "—"}</span>
                        <span>Address: {order.address || "—"}</span>
                      </div>
                      <div className="admin-order-items">
                        {(order.items || []).map((item, index) => (
                          <span key={`${item.id || item.name}-${index}`}>
                            {item.name} × {item.qty}
                          </span>
                        ))}
                        <strong>Total: ₹{order.total ?? 0}</strong>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          )}

          {activeTab === "items" && (
            <section className="admin-items-layout">
              <form className="surface-panel admin-item-form" onSubmit={handleItemSubmit} noValidate>
                <div className="panel-heading">
                  <div>
                    <h2>{editingId ? "Edit Item" : "Add Catalog Item"}</h2>
                    <p>Maintain food and shopping listings in Firestore.</p>
                  </div>
                </div>
                <div className="form-group">
                  <label htmlFor="item-type">Item type</label>
                  <select id="item-type" name="type" value={itemForm.type} onChange={handleItemChange}>
                    <option value="product">Product</option>
                    <option value="food">Food</option>
                  </select>
                </div>
                <div className="form-group">
                  <label htmlFor="item-name">Name</label>
                  <input id="item-name" name="name" value={itemForm.name} onChange={handleItemChange} required />
                </div>
                <div className="admin-form-row">
                  <div className="form-group">
                    <label htmlFor="item-category">Category</label>
                    <input id="item-category" name="category" value={itemForm.category} onChange={handleItemChange} required />
                  </div>
                  <div className="form-group">
                    <label htmlFor="item-price">Price (₹)</label>
                    <input id="item-price" name="price" type="number" min="1" value={itemForm.price} onChange={handleItemChange} required />
                  </div>
                </div>
                {itemForm.type === "food" && (
                  <>
                    <div className="form-group">
                      <label htmlFor="item-cuisine">Cuisine</label>
                      <input id="item-cuisine" name="cuisine" value={itemForm.cuisine} onChange={handleItemChange} />
                    </div>
                    <div className="admin-form-row">
                      <div className="form-group">
                        <label htmlFor="item-delivery-time">Delivery time</label>
                        <input id="item-delivery-time" name="deliveryTime" value={itemForm.deliveryTime} onChange={handleItemChange} placeholder="25 mins" />
                      </div>
                      <label className="checkbox-field">
                        <input name="veg" type="checkbox" checked={itemForm.veg} onChange={handleItemChange} />
                        Vegetarian
                      </label>
                    </div>
                  </>
                )}
                <div className="admin-form-row">
                  <div className="form-group">
                    <label htmlFor="item-rating">Rating (0–5)</label>
                    <input id="item-rating" name="rating" type="number" min="0" max="5" step="0.1" value={itemForm.rating} onChange={handleItemChange} required />
                  </div>
                  <div className="form-group">
                    <label htmlFor="item-image">Image URL</label>
                    <input id="item-image" name="image" type="url" value={itemForm.image} onChange={handleItemChange} required />
                  </div>
                </div>
                <div className="form-group">
                  <label htmlFor="item-description">Description</label>
                  <textarea id="item-description" name="description" rows="3" value={itemForm.description} onChange={handleItemChange} />
                </div>
                <div className="admin-form-actions">
                  <button className="btn btn-primary" type="submit" disabled={savingItem}>
                    {savingItem ? "Saving..." : editingId ? "Save Changes" : "Add Item"}
                  </button>
                  {editingId && (
                    <button
                      className="btn btn-outline-gold"
                      type="button"
                      onClick={() => {
                        setEditingId("");
                        setItemForm(emptyItem);
                      }}
                    >
                      Cancel Edit
                    </button>
                  )}
                  <button
                    className="btn btn-outline-gold"
                    type="button"
                    onClick={handleSeedItems}
                    disabled={savingItem || items.length > 0}
                  >
                    {savingItem ? "Loading..." : "Load Sample Items"}
                  </button>
                </div>
              </form>

              <div className="surface-panel">
                <div className="panel-heading">
                  <div>
                    <h2>Catalog ({items.length})</h2>
                    <p>Food and product listings currently in Firestore.</p>
                  </div>
                </div>
                {items.length === 0 ? (
                  <p className="empty-note">Catalog is empty. Load the sample items to get started.</p>
                ) : (
                  <div className="admin-item-list">
                    {items.map((item) => (
                      <article className="admin-item-row" key={item.id}>
                        <img src={item.image} alt="" />
                        <div className="admin-item-info">
                          <span className="item-type-tag">{item.type === "food" ? "FOOD" : "PRODUCT"}</span>
                          <h3>{item.name}</h3>
                          <p>{item.category || item.cuisine || "Uncategorized"} · ₹{item.price}</p>
                        </div>
                        <div className="admin-item-actions">
                          <button type="button" className="btn btn-outline-gold" onClick={() => handleEditItem(item)}>Edit</button>
                          <button type="button" className="btn btn-danger-outline" onClick={() => handleDeleteItem(item.id)}>Delete</button>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            </section>
          )}

          {activeTab === "customers" && (
            <section className="surface-panel">
              <div className="panel-heading">
                <div>
                  <h2>Customers ({customers.length})</h2>
                  <p>Registered accounts and saved delivery details.</p>
                </div>
              </div>
              {customers.length === 0 ? (
                <p className="empty-note">No customer profiles were found.</p>
              ) : (
                <div className="table-scroll">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Phone</th>
                        <th>Address</th>
                        <th>Role</th>
                      </tr>
                    </thead>
                    <tbody>
                      {customers.map((customer) => (
                        <tr key={customer.id}>
                          <td>{customer.name || "—"}</td>
                          <td>{customer.email || "—"}</td>
                          <td>{customer.phone || "—"}</td>
                          <td>{customer.address || "—"}</td>
                          <td><span className={`role-pill${customer.role === "admin" ? " admin" : ""}`}>{customer.role || "customer"}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}
        </>
      )}
    </div>
  );
}
