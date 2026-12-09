'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';

export default function ProductDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const { addToCart } = useCart();
  const { user } = useAuth();
  
  const [reviews, setReviews] = useState([]);
  const [newReview, setNewReview] = useState({ rating: 5, comment: '' });
  const [submittingReview, setSubmittingReview] = useState(false);
  const [hasReviewed, setHasReviewed] = useState(false);

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);
  const [activeMedia, setActiveMedia] = useState({ type: 'image', url: '' });

  // ✅ Separated selectors (AliExpress style)
  const [selectedColor, setSelectedColor] = useState('');
  const [selectedSize, setSelectedSize] = useState('');

  const isAdmin = user?.role === 'admin';

  useEffect(() => {
    fetch(`/api/products/${id}`)
      .then((res) => res.json())
      .then((data) => {
        setProduct(data);
        if (data.images?.length > 0) setActiveMedia({ type: 'image', url: data.images[0] });
        
        // Auto-select first variant combination
        if (data.variants?.length > 0) {
          setSelectedColor(data.variants[0].color);
          setSelectedSize(data.variants[0].size);
        }
      })
      .catch(() => router.push('/products'))
      .finally(() => setLoading(false));
  }, [id, router]);

  useEffect(() => {
    if (!id) return;
    fetch(`/api/products/${id}/reviews`)
      .then(res => res.json())
      .then(data => setReviews(data.reviews || []))
      .catch(console.error);
  }, [id]);

  // ✅ Find current variant based on both selections
  const currentVariant = product?.variants?.find(
    v => v.color === selectedColor && v.size === selectedSize
  );

  // ✅ Extract unique colors & sizes from variants
  const uniqueColors = [...new Set(product?.variants?.map(v => v.color) || [])];
  const uniqueSizes = [...new Set(product?.variants?.map(v => v.size) || [])];

  // ✅ Dynamic price & stock
  const displayPrice = currentVariant 
    ? currentVariant.price 
    : (product?.discountPrice > 0 ? product.discountPrice : product?.price || 0);
  
  const currentStock = currentVariant 
    ? currentVariant.stock 
    : (product?.stock || 0);
  
  const hasDiscount = !currentVariant && product?.discountPrice > 0;
  const isOutOfStock = currentStock <= 0;

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!user) return alert('Please login to review');
    setSubmittingReview(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/products/${id}/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(newReview)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setReviews([data, ...reviews]);
      setNewReview({ rating: 5, comment: '' });
      setHasReviewed(true);
      alert('Review submitted!');
    } catch (err) {
      alert(err.message);
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleAddToCart = () => {
    if (!user) {
      alert('Please login to add items to cart');
      return router.push('/login');
    }

    if (product?.variants?.length > 0 && (!selectedColor || !selectedSize)) {
      return alert('Please select a color and size first');
    }
    
    setAdding(true);
    addToCart({
      id: product._id, 
      title: product.title, 
      price: displayPrice,
      image: product.images?.[0] || '', 
      qty: quantity,
      deliveryFee: product.deliveryFee || 0,
      size: selectedSize,
      color: selectedColor
    });
    setTimeout(() => setAdding(false), 1000);
  };

  if (loading) return (
    <div style={{ paddingTop: 'calc(var(--nav-height) + 80px)', textAlign: 'center', minHeight: '60vh', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
      <i className="fas fa-spinner fa-spin" style={{ fontSize: '2rem', color: 'var(--primary)' }}></i>
    </div>
  );
  
  if (!product) return null;

  return (
    <>
      <Navbar />
      <main style={{ paddingTop: 'calc(var(--nav-height) + 32px)', paddingBottom: '80px', background: 'var(--bg)' }}>
        <div style={{ maxWidth: '1280px', margin: '0 auto', padding: '0 24px' }}>
          
          {/* Breadcrumbs */}
          <div style={{ marginBottom: '24px', fontSize: '0.85rem', color: 'var(--text-secondary)', display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
            <Link href="/" style={{ color: 'var(--text-secondary)' }}>Home</Link> 
            <i className="fas fa-chevron-right" style={{ fontSize: '0.6rem' }}></i>
            <Link href="/products" style={{ color: 'var(--text-secondary)' }}>Products</Link> 
            <i className="fas fa-chevron-right" style={{ fontSize: '0.6rem' }}></i>
            <span style={{ color: 'var(--text)', fontWeight: 600 }}>{product.title}</span>
          </div>

          <div className="product-detail-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '48px', alignItems: 'start' }}>
            
            {/* LEFT: Media Gallery */}
            <div>
              <div style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: '16px', overflow: 'hidden', marginBottom: '16px', aspectRatio: '1/1', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {activeMedia.type === 'video' ? (
                  activeMedia.url.endsWith('.mp4') ? (
                    <video src={activeMedia.url} style={{ width: '100%', height: '100%', objectFit: 'contain' }} controls playsInline />
                  ) : (
                    <img src={activeMedia.url} style={{ width: '100%', height: '100%', objectFit: 'contain' }} alt="Media" />
                  )
                ) : (
                  <img src={activeMedia.url} style={{ width: '100%', height: '100%', objectFit: 'contain' }} alt={product.title} />
                )}
              </div>

              <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '4px' }}>
                {product.images?.map((img, i) => (
                  <button 
                    key={i} 
                    onClick={() => setActiveMedia({ type: 'image', url: img })} 
                    style={{ 
                      width: '64px', height: '64px', borderRadius: '8px', overflow: 'hidden', 
                      border: activeMedia.url === img ? '2px solid var(--primary)' : '1px solid var(--border)', 
                      flexShrink: 0, cursor: 'pointer', background: 'var(--bg-elevated)', padding: 0, 
                      opacity: activeMedia.url === img ? 1 : 0.6 
                    }}
                  >
                    <img src={img} style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt={`Thumb ${i}`} />
                  </button>
                ))}
                {product.videoUrl && (
                  <button 
                    onClick={() => setActiveMedia({ type: 'video', url: product.videoUrl })} 
                    style={{ 
                      width: '64px', height: '64px', borderRadius: '8px', overflow: 'hidden', 
                      border: activeMedia.url === product.videoUrl ? '2px solid var(--primary)' : '1px solid var(--border)', 
                      flexShrink: 0, cursor: 'pointer', background: 'var(--bg-elevated)', 
                      display: 'flex', alignItems: 'center', justifyContent: 'center', 
                      opacity: activeMedia.url === product.videoUrl ? 1 : 0.6 
                    }}
                  >
                    <i className="fas fa-play" style={{ color: 'var(--primary)', fontSize: '1rem' }}></i>
                  </button>
                )}
              </div>
            </div>

            {/* RIGHT: Details */}
            <div>
              <div style={{ display: 'flex', gap: '8px', marginBottom: '12px', flexWrap: 'wrap' }}>
                <span style={{ background: 'rgba(37,99,235,0.1)', color: 'var(--primary)', padding: '4px 12px', borderRadius: '100px', fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase' }}>{product.category}</span>
                {product.brand && <span style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', color: 'var(--text-secondary)', padding: '4px 12px', borderRadius: '100px', fontSize: '0.7rem', fontWeight: 600 }}>{product.brand}</span>}
              </div>
              
              <h1 style={{ fontSize: '2rem', fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1.2, marginBottom: '16px', color: 'var(--text)' }}>{product.title}</h1>

              {/* Price Display */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
                <span style={{ fontSize: '2rem', fontWeight: 900, color: 'var(--primary)' }}>₦{displayPrice.toLocaleString()}</span>
                {hasDiscount && (
                  <>
                    <span style={{ fontSize: '1rem', color: 'var(--text-tertiary)', textDecoration: 'line-through' }}>₦{product.price.toLocaleString()}</span>
                    <span style={{ background: 'var(--danger)', color: '#fff', padding: '3px 8px', borderRadius: '4px', fontSize: '0.7rem', fontWeight: 700 }}>SALE</span>
                  </>
                )}
              </div>

              {/* Stock */}
              <div style={{ marginBottom: '24px' }}>
                {isOutOfStock ? (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: 'var(--danger)', fontWeight: 600, background: 'rgba(239,68,68,0.1)', padding: '6px 12px', borderRadius: '8px', fontSize: '0.85rem' }}><i className="fas fa-times-circle"></i> Out of Stock</span>
                ) : (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: 'var(--success)', fontWeight: 600, background: 'rgba(16,185,129,0.1)', padding: '6px 12px', borderRadius: '8px', fontSize: '0.85rem' }}><i className="fas fa-check-circle"></i> In Stock ({currentStock})</span>
                )}
              </div>

              {/* ✅ COLOR SELECTOR (AliExpress Style) */}
              {uniqueColors.length > 0 && (
                <div style={{ marginBottom: '24px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                    <h3 style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Color:</h3>
                    <span style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text)' }}>{selectedColor}</span>
                  </div>
                  <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                    {uniqueColors.map(color => (
                      <button
                        key={color}
                        onClick={() => setSelectedColor(color)}
                        style={{
                          padding: '8px 16px', borderRadius: '100px', fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer',
                          border: selectedColor === color ? '2px solid var(--primary)' : '1px solid var(--border)',
                          background: selectedColor === color ? 'rgba(37,99,235,0.08)' : 'var(--bg-elevated)',
                          color: selectedColor === color ? 'var(--primary)' : 'var(--text)',
                          position: 'relative'
                        }}
                      >
                        {color}
                        {selectedColor === color && (
                          <span style={{ position: 'absolute', bottom: '-4px', right: '-4px', background: 'var(--primary)', color: '#fff', width: '14px', height: '14px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.5rem' }}>
                            <i className="fas fa-check"></i>
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* ✅ SIZE SELECTOR (AliExpress Style) */}
              {uniqueSizes.length > 0 && (
                <div style={{ marginBottom: '24px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                    <h3 style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Size:</h3>
                    <span style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text)' }}>{selectedSize}</span>
                  </div>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    {uniqueSizes.map(size => (
                      <button
                        key={size}
                        onClick={() => setSelectedSize(size)}
                        style={{
                          padding: '10px 20px', borderRadius: '8px', fontWeight: 600, fontSize: '0.9rem', cursor: 'pointer',
                          border: selectedSize === size ? '2px solid var(--primary)' : '1px solid var(--border)',
                          background: selectedSize === size ? 'rgba(37,99,235,0.08)' : 'var(--bg-elevated)',
                          color: selectedSize === size ? 'var(--primary)' : 'var(--text)',
                          minWidth: '60px'
                        }}
                      >
                        {size}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Description */}
              <div style={{ background: 'var(--bg-elevated)', padding: '20px', borderRadius: '12px', border: '1px solid var(--border)', marginBottom: '24px' }}>
                <h3 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <i className="fas fa-align-left" style={{ color: 'var(--primary)' }}></i> Description
                </h3>
                <p style={{ color: 'var(--text-secondary)', lineHeight: 1.7, fontSize: '0.9rem', whiteSpace: 'pre-line' }}>{product.description || 'No description available.'}</p>
              </div>

              {/* Quantity + Add to Cart */}
              {!isAdmin && (
                <div style={{ display: 'flex', gap: '12px', alignItems: 'stretch', flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', alignItems: 'center', border: '1px solid var(--border)', borderRadius: '10px', overflow: 'hidden', height: '52px', background: 'var(--bg-elevated)' }}>
                    <button onClick={() => setQuantity(Math.max(1, quantity - 1))} style={{ width: '44px', height: '100%', border: 'none', background: 'transparent', fontSize: '1.1rem', cursor: quantity <= 1 ? 'not-allowed' : 'pointer' }} disabled={quantity <= 1}>−</button>
                    <span style={{ width: '44px', textAlign: 'center', fontWeight: 700, fontSize: '1rem' }}>{quantity}</span>
                    <button onClick={() => setQuantity(Math.min(currentStock, quantity + 1))} style={{ width: '44px', height: '100%', border: 'none', background: 'transparent', fontSize: '1.1rem', cursor: quantity >= currentStock ? 'not-allowed' : 'pointer' }} disabled={quantity >= currentStock}>+</button>
                  </div>
                  <button onClick={handleAddToCart} disabled={isOutOfStock || adding} className="btn-primary" style={{ flex: 1, minWidth: '180px', height: '52px', borderRadius: '10px', justifyContent: 'center', fontSize: '1rem' }}>
                    {adding ? <><i className="fas fa-check"></i> Added!</> : isOutOfStock ? 'Out of Stock' : <><i className="fas fa-shopping-cart"></i> Add to Cart</>}
                  </button>
                </div>
              )}

              {isAdmin && (
                <div style={{ background: 'rgba(245,158,11,0.1)', color: 'var(--warning)', padding: '14px', borderRadius: '10px', display: 'flex', alignItems: 'center', gap: '10px', fontWeight: 600, fontSize: '0.9rem' }}>
                  <i className="fas fa-shield-alt"></i> You are viewing this as an Admin. Cart is disabled.
                </div>
              )}
            </div>
          </div>

          {/* Reviews */}
          <div style={{ marginTop: '60px', paddingTop: '40px', borderTop: '1px solid var(--border)' }}>
            <h2 style={{ fontSize: '1.4rem', fontWeight: 800, marginBottom: '24px' }}>Customer Reviews</h2>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: '32px' }} className="reviews-grid">
              <div>
                {reviews.length === 0 ? (
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>No reviews yet. Be the first!</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    {reviews.map(r => (
                      <div key={r._id} style={{ paddingBottom: '16px', borderBottom: '1px solid var(--border)' }}>
                        <div style={{ display: 'flex', gap: '3px', color: 'var(--warning)', marginBottom: '6px' }}>
                          {[...Array(5)].map((_, i) => <i key={i} className={`fas fa-star ${i >= r.rating ? 'far' : ''}`} style={{ fontSize: '0.8rem' }}></i>)}
                        </div>
                        <p style={{ fontSize: '0.9rem', marginBottom: '6px' }}>{r.comment}</p>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{r.name} · {new Date(r.createdAt).toLocaleDateString()}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div style={{ background: 'var(--bg-elevated)', padding: '24px', borderRadius: '12px', border: '1px solid var(--border)', alignSelf: 'start' }}>
                <h3 style={{ fontWeight: 700, marginBottom: '16px', fontSize: '1rem' }}>Write a Review</h3>
                {!user ? (
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}><Link href="/login" style={{ color: 'var(--primary)' }}>Login</Link> to write a review.</p>
                ) : hasReviewed ? (
                  <p style={{ color: 'var(--success)', fontWeight: 600, fontSize: '0.9rem' }}>Thank you for your review!</p>
                ) : (
                  <form onSubmit={handleSubmitReview}>
                    <div style={{ marginBottom: '12px' }}>
                      <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: '6px' }}>Rating</label>
                      <select value={newReview.rating} onChange={(e) => setNewReview({ ...newReview, rating: Number(e.target.value) })} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text)' }}>
                        <option value={5}>5 Stars - Excellent</option>
                        <option value={4}>4 Stars - Good</option>
                        <option value={3}>3 Stars - Average</option>
                        <option value={2}>2 Stars - Poor</option>
                        <option value={1}>1 Star - Terrible</option>
                      </select>
                    </div>
                    <div style={{ marginBottom: '16px' }}>
                      <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: '6px' }}>Review</label>
                      <textarea rows="3" required value={newReview.comment} onChange={(e) => setNewReview({ ...newReview, comment: e.target.value })} placeholder="What did you like or dislike?" style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text)', resize: 'vertical' }} />
                    </div>
                    <button type="submit" className="btn-primary" style={{ width: '100%', justifyContent: 'center', padding: '12px' }} disabled={submittingReview}>
                      {submittingReview ? 'Submitting...' : 'Submit Review'}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>

        </div>
      </main>
      <Footer />

      <style jsx global>{`
        @media (max-width: 900px) {
          .product-detail-grid { grid-template-columns: 1fr !important; gap: 24px !important; }
          .reviews-grid { grid-template-columns: 1fr !important; gap: 24px !important; }
        }
        @media (max-width: 768px) {
          .product-detail-grid img { max-height: 400px !important; }
        }
      `}</style>
    </>
  );
}