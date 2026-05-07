'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import Link from 'next/link';

interface Meal {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  imageUrl: string | null;
  available: boolean;
}

interface AppConfig {
  name: string;
  gateway: string;
}

interface Toast {
  id: number;
  message: string;
  type: 'success' | 'error';
}

const CATEGORIES = ['Burgers', 'Pizza', 'Bowls', 'Noodles', 'Salads', 'Desserts', 'Drinks', 'Starters', 'Mains', 'Sides'];

export default function AdminPage() {
  const [config, setConfig] = useState<AppConfig | null>(null);
  const [meals, setMeals] = useState<Meal[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [preview, setPreview] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const toastId = useRef(0);

  const addToast = (message: string, type: 'success' | 'error') => {
    const id = ++toastId.current;
    setToasts((t) => [...t, { id, message, type }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3500);
  };

  const loadMeals = useCallback(async (gateway: string) => {
    const res = await fetch(`${gateway}/meals`);
    if (!res.ok) throw new Error('Failed to load meals');
    const data: Meal[] = await res.json();
    setMeals(data);
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/config');
        const cfg: AppConfig = await res.json();
        setConfig(cfg);
        await loadMeals(cfg.gateway);
      } catch {
        addToast('Could not connect to backend', 'error');
      } finally {
        setLoading(false);
      }
    })();
  }, [loadMeals]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!config) return;
    setSubmitting(true);

    const form = e.currentTarget;
    const formData = new FormData(form);

    try {
      const res = await fetch(`${config.gateway}/meals`, {
        method: 'POST',
        body: formData,
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message ?? 'Failed to create meal');
      }
      addToast('✅ Meal added successfully!', 'success');
      form.reset();
      setPreview(null);
      await loadMeals(config.gateway);
    } catch (err: unknown) {
      addToast(err instanceof Error ? err.message : 'Error creating meal', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const deleteMeal = async (id: string) => {
    if (!config || !confirm('Delete this meal?')) return;
    try {
      const res = await fetch(`${config.gateway}/meals/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Delete failed');
      addToast('🗑️ Meal deleted', 'success');
      await loadMeals(config.gateway);
    } catch {
      addToast('Could not delete meal', 'error');
    }
  };

  const toggleAvailable = async (meal: Meal) => {
    if (!config) return;
    try {
      const fd = new FormData();
      fd.append('available', String(!meal.available));
      await fetch(`${config.gateway}/meals/${meal.id}`, { method: 'PATCH', body: fd });
      await loadMeals(config.gateway);
    } catch {
      addToast('Could not update meal', 'error');
    }
  };

  const handleFileChange = (file?: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => setPreview(e.target?.result as string);
    reader.readAsDataURL(file);
  };

  const imgSrc = (url: string | null) => {
    if (!url) return 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=100&q=60';
    if (url.startsWith('http')) return url;
    return `${config?.gateway}${url}`;
  };

  return (
    <>
      {/* NAV */}
      <nav className="nav">
        <div className="nav-brand">
          <span className="logo">🍽️</span>
          <span className="name">{config?.name ?? 'Restaurant'} — Admin</span>
        </div>
        <div className="nav-links">
          <Link href="/">← Back to Menu</Link>
        </div>
      </nav>

      <div className="section" style={{ maxWidth: 1100 }}>
        <div className="section-header">
          <h1 className="section-title">Meal <span>Management</span></h1>
        </div>

        {/* ADD FORM */}
        <div className="form-card" style={{ marginBottom: '3rem' }}>
          <div className="form-title">➕ Add New Meal</div>
          <form onSubmit={handleSubmit}>
            <div className="form-grid">
              <div className="form-group">
                <label htmlFor="name">Meal Name *</label>
                <input id="name" name="name" type="text" placeholder="e.g. Truffle Burger" required />
              </div>
              <div className="form-group">
                <label htmlFor="category">Category *</label>
                <select id="category" name="category" required>
                  <option value="">Select category</option>
                  {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group full">
                <label htmlFor="description">Description *</label>
                <textarea id="description" name="description" placeholder="Describe the dish…" required />
              </div>
              <div className="form-group">
                <label htmlFor="price">Price ($) *</label>
                <input id="price" name="price" type="number" step="0.01" min="0" placeholder="0.00" required />
              </div>
              <div className="form-group">
                <label htmlFor="available">Availability</label>
                <select id="available" name="available">
                  <option value="true">Available</option>
                  <option value="false">Unavailable</option>
                </select>
              </div>
              <div className="form-group full">
                <label>Meal Image</label>
                <div
                  className={`upload-zone${dragOver ? ' drag' : ''}`}
                  onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={(e) => {
                    e.preventDefault(); setDragOver(false);
                    const f = e.dataTransfer.files[0];
                    if (f && fileRef.current) {
                      const dt = new DataTransfer(); dt.items.add(f);
                      fileRef.current.files = dt.files;
                      handleFileChange(f);
                    }
                  }}
                >
                  <input
                    ref={fileRef}
                    type="file"
                    name="image"
                    accept="image/*"
                    onChange={(e) => handleFileChange(e.target.files?.[0])}
                  />
                  <div className="upload-icon">📷</div>
                  <div className="upload-text">Drag & drop or <strong style={{ color: 'var(--accent)' }}>click to upload</strong></div>
                  <div className="upload-text" style={{ fontSize: '0.75rem', marginTop: '4px' }}>JPG, PNG, WEBP — max 5 MB</div>
                  {preview && <img src={preview} alt="preview" className="upload-preview" />}
                </div>
              </div>
            </div>
            <div className="form-actions">
              <button type="button" className="btn btn-outline" onClick={() => { (document.querySelector('form') as HTMLFormElement)?.reset(); setPreview(null); }}>
                Clear
              </button>
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? '⏳ Saving…' : '✅ Add Meal'}
              </button>
            </div>
          </form>
        </div>

        {/* MEALS TABLE */}
        <div className="section-header">
          <h2 className="section-title">Current <span>Meals</span></h2>
          <span style={{ color: 'var(--muted)', fontSize: '0.88rem' }}>{meals.length} total</span>
        </div>

        {loading ? (
          <div className="loading"><div className="spinner" /><span>Loading…</span></div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Image</th>
                  <th>Name</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {meals.length === 0 && (
                  <tr><td colSpan={6} style={{ textAlign: 'center', color: 'var(--muted)', padding: '3rem' }}>No meals yet. Add one above!</td></tr>
                )}
                {meals.map((meal) => (
                  <tr key={meal.id}>
                    <td>
                      <img src={imgSrc(meal.imageUrl)} alt={meal.name} className="td-img"
                        onError={(e) => { (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=100&q=60'; }} />
                    </td>
                    <td style={{ fontWeight: 600 }}>{meal.name}</td>
                    <td><span className="badge badge-cat">{meal.category}</span></td>
                    <td style={{ fontWeight: 700, color: 'var(--accent)' }}>${Number(meal.price).toFixed(2)}</td>
                    <td>
                      <span className={`badge ${meal.available ? 'badge-green' : 'badge-red'}`}>
                        {meal.available ? 'Available' : 'Unavailable'}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <button className="btn btn-outline btn-sm" onClick={() => toggleAvailable(meal)}>
                          {meal.available ? '🔴 Disable' : '🟢 Enable'}
                        </button>
                        <button className="btn btn-danger btn-sm" onClick={() => deleteMeal(meal.id)}>
                          🗑️
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* TOASTS */}
      <div className="toast-wrap">
        {toasts.map((t) => (
          <div key={t.id} className={`toast toast-${t.type}`}>{t.message}</div>
        ))}
      </div>

      <footer>
        <p>© {new Date().getFullYear()} {config?.name ?? 'Restaurant'} — Admin Panel</p>
      </footer>
    </>
  );
}
