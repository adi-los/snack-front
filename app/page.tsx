'use client';

import { useEffect, useState, useCallback } from 'react';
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

const FALLBACK_IMG = 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=800&q=80';

export default function HomePage() {
  const [config, setConfig] = useState<AppConfig | null>(null);
  const [meals, setMeals] = useState<Meal[]>([]);
  const [filtered, setFiltered] = useState<Meal[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [activeCategory, setActiveCategory] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchConfig = useCallback(async () => {
    const res = await fetch('/api/config');
    if (!res.ok) throw new Error('Config unavailable');
    return res.json() as Promise<AppConfig>;
  }, []);

  const fetchMeals = useCallback(async (gateway: string) => {
    const res = await fetch(`${gateway}/meals`);
    if (!res.ok) throw new Error('Could not load meals');
    return res.json() as Promise<Meal[]>;
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const cfg = await fetchConfig();
        setConfig(cfg);
        const data = await fetchMeals(cfg.gateway);
        setMeals(data);
        setFiltered(data);
        const cats = ['All', ...Array.from(new Set(data.map((m) => m.category)))];
        setCategories(cats);
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : 'Unknown error');
      } finally {
        setLoading(false);
      }
    })();
  }, [fetchConfig, fetchMeals]);

  const filterBy = (cat: string) => {
    setActiveCategory(cat);
    setFiltered(cat === 'All' ? meals : meals.filter((m) => m.category === cat));
  };

  const imgSrc = (url: string | null, gateway: string) => {
    if (!url) return FALLBACK_IMG;
    if (url.startsWith('http')) return url;
    return `${gateway}${url}`;
  };

  return (
    <>
      {/* NAV */}
      <nav className="nav">
        <div className="nav-brand">
          <span className="logo">🍽️</span>
          <span className="name">{config?.name ?? 'Restaurant'}</span>
        </div>
        <div className="nav-links">
          <a href="#menu" className="active">Menu</a>
          <a href="#about">About</a>
          <Link href="/admin">
            <button className="btn btn-primary">+ Add Meal</button>
          </Link>
        </div>
      </nav>

      {/* HERO */}
      <section className="hero">
        <div className="hero-tag">⭐ Rated #1 in the city</div>
        <h1>
          Taste the <span>Art</span> of<br />Fine Street Food
        </h1>
        <p>
          Handcrafted meals made with locally sourced ingredients — bold flavors,
          beautiful presentation, every single day.
        </p>
        <div className="hero-actions">
          <a href="#menu" className="btn btn-primary">🍴 Explore Menu</a>
          <Link href="/admin" className="btn btn-outline">+ Add New Meal</Link>
        </div>
        <div className="hero-stats">
          <div className="stat">
            <div className="stat-num">50+</div>
            <div className="stat-label">Dishes</div>
          </div>
          <div className="stat">
            <div className="stat-num">4.9★</div>
            <div className="stat-label">Rating</div>
          </div>
          <div className="stat">
            <div className="stat-num">8k+</div>
            <div className="stat-label">Happy Guests</div>
          </div>
          <div className="stat">
            <div className="stat-num">15min</div>
            <div className="stat-label">Avg. Wait</div>
          </div>
        </div>
      </section>

      {/* MENU */}
      <section id="menu" className="section">
        <div className="section-header">
          <h2 className="section-title">Our <span>Menu</span></h2>
          {!loading && !error && (
            <p style={{ color: 'var(--muted)', fontSize: '0.88rem' }}>
              {filtered.length} dish{filtered.length !== 1 ? 'es' : ''}
            </p>
          )}
        </div>

        {/* Category filters */}
        {categories.length > 0 && (
          <div className="filters">
            {categories.map((cat) => (
              <button
                key={cat}
                className={`filter-btn${activeCategory === cat ? ' active' : ''}`}
                onClick={() => filterBy(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
        )}

        {loading && (
          <div className="loading">
            <div className="spinner" />
            <span>Loading delicious meals…</span>
          </div>
        )}

        {error && (
          <div className="empty">
            <div className="empty-icon">⚠️</div>
            <p style={{ color: 'var(--muted)' }}>{error}</p>
            <p style={{ color: 'var(--muted)', fontSize: '0.8rem', marginTop: '0.5rem' }}>
              Make sure the backend is running at {config?.gateway}
            </p>
          </div>
        )}

        {!loading && !error && filtered.length === 0 && (
          <div className="empty">
            <div className="empty-icon">🍽️</div>
            <p>No meals found in this category.</p>
          </div>
        )}

        {!loading && !error && filtered.length > 0 && (
          <div className="meals-grid">
            {filtered.map((meal) => (
              <div key={meal.id} className="meal-card">
                <div className="meal-img">
                  <img
                    src={imgSrc(meal.imageUrl, config?.gateway ?? '')}
                    alt={meal.name}
                    onError={(e) => { (e.target as HTMLImageElement).src = FALLBACK_IMG; }}
                  />
                  <span className="meal-badge">{meal.category}</span>
                  <span className={`meal-avail${meal.available ? '' : ' unavail'}`} />
                </div>
                <div className="meal-body">
                  <div className="meal-name">{meal.name}</div>
                  <div className="meal-desc">{meal.description}</div>
                  <div className="meal-footer">
                    <span className="meal-price">${Number(meal.price).toFixed(2)}</span>
                    <button className="btn btn-primary btn-sm">Order Now</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ABOUT */}
      <section id="about" style={{ borderTop: '1px solid var(--border)', padding: '5rem 2rem', textAlign: 'center', background: 'var(--bg2)' }}>
        <div style={{ maxWidth: '640px', margin: '0 auto' }}>
          <h2 className="section-title" style={{ marginBottom: '1rem' }}>
            About <span>{config?.name ?? 'Us'}</span>
          </h2>
          <p style={{ color: 'var(--muted)', lineHeight: 1.8 }}>
            We believe great food is an experience. Every dish we create is a celebration of
            fresh, local produce and bold culinary creativity. From our kitchen to your table,
            we pour passion into every plate.
          </p>
        </div>
      </section>

      <footer>
        <p>© {new Date().getFullYear()} {config?.name ?? 'Restaurant'} — All rights reserved</p>
      </footer>
    </>
  );
}
