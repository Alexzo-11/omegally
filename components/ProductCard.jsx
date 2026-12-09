'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';

export default function ProductCard({ product }) {
  const { addToCart } = useCart();
  const { user } = useAuth();
  const router = useRouter();
  
  const [isWishlisted, setIsWishlisted] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = JSON.parse(localStorage.getItem('wishlist') || '[]');
      return saved.includes(product._id);
    }
    return false;
  });

  const hasVariants = product.variants && product.variants.length > 0;
  
  const displayPrice = hasVariants 
    ? Math.min(...product.variants.map(v => v.price)) 
    : (product.discountPrice > 0 ? product.discountPrice : product.price);
  
  const hasDiscount = !hasVariants && product.discountPrice > 0;
  
  const currentStock = hasVariants 
    ? product.variants.reduce((sum, v) => sum + (v.stock || 0), 0) 
    : product.stock;

  const sizes = Array.isArray(product.sizes) ? product.sizes : [];
  const colors = Array.isArray(product.colors) ? product.colors : [];

  const handleWishlist = (e) => {
    e.preventDefault();
    if (typeof window === 'undefined') return;
    
    let saved = JSON.parse(localStorage.getItem('wishlist') || '[]');
    if (saved.includes(product._id)) {
      saved = saved.filter(id => id !== product._id);
      setIsWishlisted(false);
    } else {
      saved.push(product._id);
      setIsWishlisted(true);
    }
    localStorage.setItem('wishlist', JSON.stringify(saved));
  };

  const handleAddToCart = (e) => {
    e.preventDefault();
    if (!user) {
      alert('Please login to add items to cart');
      return router.push('/login');
    }
    
    // ✅ AUTO-SELECT THE CHEAPEST VARIANT (if any)
    let finalPrice = displayPrice;
    let finalSize = '';
    let finalColor = '';

    if (hasVariants) {
      const cheapest = product.variants.reduce((min, v) => v.price < min.price ? v : min, product.variants[0]);
      finalPrice = cheapest.price;
      finalSize = cheapest.size;
      finalColor = cheapest.color;
    }
    
    addToCart({
      id: product._id,
      title: product.title,
      price: finalPrice,
      image: product.images?.[0] || '',
      qty: 1,
      size: finalSize,
      color: finalColor,
      deliveryFee: product.deliveryFee || 0,
    });
  };

  return (
    <div className="product-card" style={{ display: 'flex', flexDirection: 'column', height: '100%', borderRadius: '12px', overflow: 'hidden' }}>
      <Link href={`/products/${product._id}`} style={{ flex: 1, textDecoration: 'none', color: 'inherit', display: 'flex', flexDirection: 'column' }}>
        
        {/* Square Image */}
        <div style={{ position: 'relative', aspectRatio: '1/1', background: 'var(--border-light)', overflow: 'hidden' }}>
          <img 
            src={product.images?.[0] || '/placeholder.png'} 
            alt={product.title} 
            style={{ width: '100%', height: '100%', objectFit: 'cover' }} 
          />
          {hasDiscount && (
            <span style={{ position: 'absolute', top: '8px', left: '8px', background: 'var(--danger)', color: '#fff', padding: '3px 8px', borderRadius: '100px', fontSize: '0.65rem', fontWeight: 700 }}>
              SALE
            </span>
          )}
          {currentStock <= 0 && (
            <span style={{ position: 'absolute', top: '8px', left: '8px', background: '#000', color: '#fff', padding: '3px 8px', borderRadius: '100px', fontSize: '0.65rem', fontWeight: 700 }}>
              OUT OF STOCK
            </span>
          )}

          {/* Wishlist Icon */}
          <button
            onClick={handleWishlist}
            style={{
              position: 'absolute', top: '8px', right: '8px',
              width: '32px', height: '32px', borderRadius: '50%',
              background: 'rgba(255,255,255,0.95)', border: 'none',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              cursor: 'pointer', boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
              transition: 'transform 0.2s',
            }}
            title={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
          >
            <i className={`${isWishlisted ? 'fas' : 'far'} fa-heart`} style={{ color: isWishlisted ? 'var(--danger)' : 'var(--text-secondary)', fontSize: '0.9rem' }}></i>
          </button>
        </div>

        {/* Info */}
        <div style={{ padding: '10px 10px 6px', flex: 1 }}>
          <h3 style={{ fontSize: '0.8rem', fontWeight: 600, marginBottom: '6px', lineHeight: 1.3, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', minHeight: '2.1em' }}>
            {product.title}
          </h3>
          
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px', marginBottom: '6px' }}>
            {hasVariants && (
              <span style={{ fontSize: '0.6rem', color: 'var(--text-secondary)' }}>From</span>
            )}
            <span style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--primary)' }}>₦{displayPrice.toLocaleString()}</span>
            {hasDiscount && (
              <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', textDecoration: 'line-through' }}>₦{product.price.toLocaleString()}</span>
            )}
          </div>

          {/* Size & Color Chips (only if no variants) */}
          {!hasVariants && (sizes.length > 0 || colors.length > 0) && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginTop: '4px' }}>
              {sizes.slice(0, 2).map(s => (
                <span key={s} style={{ fontSize: '0.65rem', padding: '2px 6px', borderRadius: '4px', background: 'var(--bg)', border: '1px solid var(--border)', color: 'var(--text-secondary)' }}>{s}</span>
              ))}
              {sizes.length > 2 && <span style={{ fontSize: '0.65rem', color: 'var(--text-secondary)' }}>+{sizes.length - 2}</span>}
              {colors.slice(0, 1).map(c => (
                <span key={c} style={{ fontSize: '0.65rem', padding: '2px 6px', borderRadius: '4px', background: 'var(--bg)', border: '1px solid var(--border)', color: 'var(--text-secondary)' }}>{c}</span>
              ))}
            </div>
          )}
        </div>
      </Link>

      {/* Add to Cart Icon Button — Always "Add" */}
      <div style={{ padding: '0 10px 10px' }}>
        <button 
          onClick={handleAddToCart}
          disabled={currentStock <= 0}
          style={{ 
            width: '100%', padding: '8px', borderRadius: '8px',
            background: currentStock <= 0 ? 'var(--border)' : 'var(--primary)',
            color: currentStock <= 0 ? 'var(--text-tertiary)' : '#fff',
            border: 'none', fontWeight: 600, fontSize: '0.8rem',
            cursor: currentStock <= 0 ? 'not-allowed' : 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px',
            transition: 'all 0.2s'
          }}
        >
          <i className="fas fa-shopping-cart"></i>
          {currentStock <= 0 ? 'Out of Stock' : 'Add'}
        </button>
      </div>
    </div>
  );
}