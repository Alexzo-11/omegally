'use client';

import { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import ProductCard from '@/components/ProductCard';

function ProductsContent() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get('q') || '';
  const initialCategory = searchParams.get('category') || 'All';

  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [activeCategory, setActiveCategory] = useState(initialCategory);
  const [allProducts, setAllProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filter States
  const [priceFilter, setPriceFilter] = useState('all');
  const [discountFilter, setDiscountFilter] = useState('all');
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  useEffect(() => {
    fetch('/api/products')
      .then((r) => r.json())
      .then((d) => setAllProducts(d.products || []))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    setSearchQuery(searchParams.get('q') || '');
    setActiveCategory(searchParams.get('category') || 'All');
  }, [searchParams]);

  const categories = ['All', ...new Set(allProducts.map((p) => p.category).filter(Boolean))];

  const filtered = allProducts.filter((p) => {
    const matchesSearch = searchQuery ? p.title.toLowerCase().includes(searchQuery.toLowerCase()) : true;
    const matchesCategory = activeCategory === 'All' ? true : p.category === activeCategory;
    
    let matchesPrice = true;
    if (priceFilter === 'under10k') matchesPrice = p.price < 10000;
    else if (priceFilter === '10k-50k') matchesPrice = p.price >= 10000 && p.price <= 50000;
    else if (priceFilter === '50k-100k') matchesPrice = p.price > 50000 && p.price <= 100000;
    else if (priceFilter === 'above100k') matchesPrice = p.price > 100000;

    let matchesDiscount = true;
    if (discountFilter === 'discounted') matchesDiscount = p.discountPrice > 0;
    else if (discountFilter === 'regular') matchesDiscount = !p.discountPrice || p.discountPrice === 0;

    return matchesSearch && matchesCategory && matchesPrice && matchesDiscount;
  });

  return (
    <main style={{ paddingTop: 'calc(var(--nav-height) + 40px)', paddingBottom: '60px', background: 'var(--bg)', minHeight: '100vh' }}>
      <div style={{ maxWidth: '1280px', margin: '0 auto', padding: '0 24px' }}>
        
        {/* Header & Mobile Filter Toggle */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <h1 className="section-title" style={{ fontSize: '2rem', fontWeight: 800 }}>
              {searchQuery ? `Search: "${searchQuery}"` : 'All Products'}
            </h1>
            <p className="section-subtitle">
              {filtered.length} item{filtered.length !== 1 ? 's' : ''} found
            </p>
          </div>
          
          {/* Mobile Filter Toggle Button */}
          <button 
            onClick={() => setShowMobileFilters(!showMobileFilters)}
            className="mobile-filter-toggle"
            style={{ display: 'none', padding: '10px 20px', background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: '100px', fontWeight: 600, cursor: 'pointer', color: 'var(--text)', alignItems: 'center', gap: '8px' }}
          >
            <i className="fas fa-filter"></i> {showMobileFilters ? 'Hide Filters' : 'Filters'}
          </button>
        </div>

        <div style={{ display: 'flex', gap: '32px', alignItems: 'flex-start' }}>
          
          {/* FILTER SIDEBAR */}
          <aside 
            className={`product-filters ${showMobileFilters ? 'show-mobile' : ''}`}
            style={{ width: '260px', flexShrink: 0, position: 'sticky', top: 'calc(var(--nav-height) + 40px)' }}
          >
            <div style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: '24px' }}>
              
              <div style={{ marginBottom: '24px' }}>
                <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '12px' }}>Categories</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setActiveCategory(cat)}
                      style={{ textAlign: 'left', background: 'transparent', border: 'none', padding: '4px 0', color: activeCategory === cat ? 'var(--primary)' : 'var(--text-secondary)', fontWeight: activeCategory === cat ? 700 : 500, fontSize: '0.9rem', cursor: 'pointer' }}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ marginBottom: '24px', paddingTop: '24px', borderTop: '1px solid var(--border)' }}>
                <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '12px' }}>Price</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {['all', 'under10k', '10k-50k', '50k-100k', 'above100k'].map((range) => (
                    <label key={range} style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', fontSize: '0.9rem' }}>
                      <input type="radio" name="price" value={range} checked={priceFilter === range} onChange={(e) => setPriceFilter(e.target.value)} style={{ accentColor: 'var(--primary)' }} /> 
                      {range === 'all' ? 'All Prices' : range === 'under10k' ? 'Under ₦10,000' : range === '10k-50k' ? '₦10k - ₦50k' : range === '50k-100k' ? '₦50k - ₦100k' : 'Above ₦100k'}
                    </label>
                  ))}
                </div>
              </div>

              <div style={{ paddingTop: '24px', borderTop: '1px solid var(--border)' }}>
                <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '12px' }}>Discount</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', fontSize: '0.9rem' }}>
                    <input type="radio" name="discount" value="all" checked={discountFilter === 'all'} onChange={(e) => setDiscountFilter(e.target.value)} style={{ accentColor: 'var(--primary)' }} /> All Items
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', fontSize: '0.9rem' }}>
                    <input type="radio" name="discount" value="discounted" checked={discountFilter === 'discounted'} onChange={(e) => setDiscountFilter(e.target.value)} style={{ accentColor: 'var(--primary)' }} /> On Sale Only
                  </label>
                </div>
              </div>

            </div>
          </aside>

          {/* PRODUCTS GRID */}
          <div style={{ flex: 1, minWidth: 0 }}>
            {loading ? (
              <div className="products-grid">
                {[...Array(10)].map((_, i) => <div key={i} className="skeleton-card" />)}
              </div>
            ) : filtered.length === 0 ? (
              <div className="empty-state">
                <i className="fas fa-search"></i>
                <h3>No products found</h3>
                <p>Try adjusting your filters.</p>
              </div>
            ) : (
              <div className="products-grid">
                {filtered.map((p) => <ProductCard key={p._id} product={p} />)}
              </div>
            )}
          </div>

        </div>
      </div>

      <style jsx global>{`
        @media (max-width: 768px) {
          .mobile-filter-toggle { display: flex !important; }
          .product-filters { display: none !important; width: 100% !important; position: static !important; }
          .product-filters.show-mobile { display: block !important; margin-bottom: 24px; }
        }
      `}</style>
    </main>
  );
}

export default function ProductsPage() {
  return (
    <>
      <Navbar />
      <Suspense fallback={<div style={{ paddingTop: '150px', textAlign: 'center' }}>Loading...</div>}>
        <ProductsContent />
      </Suspense>
      <Footer />
    </>
  );
}