'use client';

import { useEffect, useState } from 'react';

export default function AdminPaymentsPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [sendingId, setSendingId] = useState(null);

  const loadPayments = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/orders', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      // Only show records that have a payment component
      const withPayments = (data.orders || []).filter(
        (o) =>
          o.amountPaid > 0 ||
          o.paystackReference ||
          ['paid', 'pending_review', 'pending_balance_review', 'failed'].includes(o.paymentStatus)
      );
      setOrders(withPayments);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPayments();
  }, []);

  const formatPhone = (phone) => {
    if (!phone) return '';
    let c = phone.replace(/\D/g, '');
    if (c.startsWith('0')) c = c.substring(1);
    if (!c.startsWith('234')) c = '234' + c;
    return c;
  };

  const sendWhatsApp = (order) => {
    const phone = order.user?.phone;
    if (!phone) return alert('No phone number on file');
    const clean = formatPhone(phone);
    const link = `${window.location.origin}/receipt/${order._id}`;
    const msg = encodeURIComponent(
      `Hello! Your payment for Order #${order._id.slice(-6).toUpperCase()} has been received.\n\nReceipt: ${link}\n\nThank you for shopping with Omegally!`
    );
    window.open(`https://wa.me/${clean}?text=${msg}`, '_blank');
  };

  const sendEmail = async (orderId) => {
    setSendingId(orderId);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/orders/${orderId}/send-receipt`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to send email');
      alert('✅ Receipt email sent!');
    } catch (err) {
      alert('❌ ' + err.message);
    } finally {
      setSendingId(null);
    }
  };

  const exportCSV = () => {
    if (orders.length === 0) return alert('No payments to export');
    const headers = ['Reference', 'Date', 'Customer', 'Email', 'Method', 'Amount Paid (₦)', 'Total (₦)', 'Status'];
    const rows = orders.map((o) => [
      o.paystackReference || `#${o._id.slice(-6).toUpperCase()}`,
      new Date(o.createdAt).toLocaleDateString(),
      o.user?.name || 'Guest',
      o.user?.email || 'N/A',
      o.paymentMethod || 'N/A',
      o.amountPaid || 0,
      o.totalAmount || 0,
      o.paymentStatus || 'N/A',
    ]);
    const csv = [headers, ...rows].map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `omegally-payments-${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
  };

  // --- Stats ---
  const totalReceived = orders
    .filter((o) => ['paid', 'delivered'].includes(o.paymentStatus))
    .reduce((sum, o) => sum + (o.amountPaid || 0), 0);

  const successfulCount = orders.filter((o) =>
    ['paid', 'delivered'].includes(o.paymentStatus)
  ).length;

  const pendingCount = orders.filter((o) =>
    ['pending_review', 'pending_balance_review'].includes(o.paymentStatus)
  ).length;

  const failedCount = orders.filter((o) =>
    ['failed', 'cancelled'].includes(o.paymentStatus)
  ).length;

  // --- Filter + Search ---
  const filtered = orders.filter((o) => {
    const matchesStatus =
      filter === 'all'
        ? true
        : filter === 'successful'
        ? ['paid', 'delivered'].includes(o.paymentStatus)
        : filter === 'pending'
        ? ['pending_review', 'pending_balance_review'].includes(o.paymentStatus)
        : filter === 'failed'
        ? ['failed', 'cancelled'].includes(o.paymentStatus)
        : true;

    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      (o.paystackReference || '').toLowerCase().includes(q) ||
      (o.user?.name || '').toLowerCase().includes(q) ||
      (o.user?.email || '').toLowerCase().includes(q);

    return matchesStatus && matchesSearch;
  });

  const statusStyle = (status) => {
    const base = {
      padding: '4px 12px',
      borderRadius: '100px',
      fontSize: '0.7rem',
      fontWeight: 800,
      textTransform: 'uppercase',
      letterSpacing: '0.5px',
      display: 'inline-block',
    };
    if (['paid', 'delivered'].includes(status)) return { ...base, background: 'rgba(16,185,129,0.1)', color: 'var(--success)' };
    if (['pending_review', 'pending_balance_review'].includes(status)) return { ...base, background: 'rgba(245,158,11,0.1)', color: 'var(--warning)' };
    if (['failed', 'cancelled'].includes(status)) return { ...base, background: 'rgba(239,68,68,0.1)', color: 'var(--danger)' };
    return { ...base, background: 'var(--border-light)', color: 'var(--text-secondary)' };
  };

  const methodLabel = (m) => {
    if (m === 'instant') return 'Full Payment';
    if (m === 'installment') return 'Installment';
    if (m === 'bank') return 'Bank Transfer';
    return m || 'N/A';
  };

  return (
    <main style={{ paddingTop: 'calc(var(--nav-height) + 40px)', paddingBottom: '80px', background: 'var(--bg)', minHeight: '100vh' }}>
      <div style={{ maxWidth: '1280px', margin: '0 auto', padding: '0 24px' }}>

        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <h1 style={{ fontSize: '2rem', fontWeight: 800, letterSpacing: '-0.02em', margin: 0 }}>Payments</h1>
            <p style={{ color: 'var(--text-secondary)', marginTop: '8px', fontSize: '0.95rem' }}>
              All customer payments received through Paystack and installments.
            </p>
          </div>
          <button onClick={exportCSV} style={{ padding: '10px 20px', background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: '100px', fontWeight: 600, fontSize: '0.9rem', cursor: 'pointer', color: 'var(--text)', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <i className="fas fa-download"></i> Export CSV
          </button>
        </div>

        {/* Stats */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '28px' }}>
          <div style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: '12px', padding: '20px', display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div style={{ width: '44px', height: '44px', borderRadius: '10px', background: 'rgba(16,185,129,0.1)', color: 'var(--success)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <i className="fas fa-naira-sign"></i>
            </div>
            <div>
              <div style={{ fontSize: '1.3rem', fontWeight: 800 }}>₦{totalReceived.toLocaleString()}</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Total Received</div>
            </div>
          </div>
          <div style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: '12px', padding: '20px', display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div style={{ width: '44px', height: '44px', borderRadius: '10px', background: 'rgba(37,99,235,0.1)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <i className="fas fa-check-circle"></i>
            </div>
            <div>
              <div style={{ fontSize: '1.3rem', fontWeight: 800 }}>{successfulCount}</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Successful</div>
            </div>
          </div>
          <div style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: '12px', padding: '20px', display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div style={{ width: '44px', height: '44px', borderRadius: '10px', background: 'rgba(245,158,11,0.1)', color: 'var(--warning)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <i className="fas fa-clock"></i>
            </div>
            <div>
              <div style={{ fontSize: '1.3rem', fontWeight: 800 }}>{pendingCount}</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Pending</div>
            </div>
          </div>
          <div style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: '12px', padding: '20px', display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div style={{ width: '44px', height: '44px', borderRadius: '10px', background: 'rgba(239,68,68,0.1)', color: 'var(--danger)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <i className="fas fa-times-circle"></i>
            </div>
            <div>
              <div style={{ fontSize: '1.3rem', fontWeight: 800 }}>{failedCount}</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Failed</div>
            </div>
          </div>
        </div>

        {/* Search + Filters */}
        <div style={{ display: 'flex', gap: '12px', marginBottom: '20px', flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: '240px' }}>
            <i className="fas fa-search" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)', fontSize: '0.85rem' }}></i>
            <input
              type="text"
              placeholder="Search by reference, customer name or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{
                width: '100%',
                padding: '12px 16px 12px 40px',
                borderRadius: '10px',
                border: '1px solid var(--border)',
                background: 'var(--bg-elevated)',
                color: 'var(--text)',
                fontSize: '0.9rem',
                outline: 'none',
              }}
            />
          </div>
          {[
            { id: 'all', label: 'All' },
            { id: 'successful', label: 'Successful' },
            { id: 'pending', label: 'Pending' },
            { id: 'failed', label: 'Failed' },
          ].map((f) => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              style={{
                padding: '10px 18px',
                borderRadius: '100px',
                border: filter === f.id ? '1px solid var(--primary)' : '1px solid var(--border)',
                background: filter === f.id ? 'var(--primary)' : 'var(--bg-elevated)',
                color: filter === f.id ? '#fff' : 'var(--text)',
                fontWeight: 600,
                fontSize: '0.85rem',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Payment Records */}
        {loading ? (
          <div style={{ textAlign: 'center', padding: '60px', color: 'var(--text-secondary)' }}>
            <i className="fas fa-spinner fa-spin" style={{ fontSize: '2rem', color: 'var(--primary)', marginBottom: '16px' }}></i>
            <p>Loading payments...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ background: 'var(--bg-elevated)', border: '1px dashed var(--border)', borderRadius: '16px', textAlign: 'center', padding: '60px 20px' }}>
            <i className="fas fa-credit-card" style={{ fontSize: '2.5rem', color: 'var(--text-tertiary)', marginBottom: '16px' }}></i>
            <h3 style={{ fontWeight: 700, marginBottom: '8px' }}>No payments found</h3>
            <p style={{ color: 'var(--text-secondary)' }}>Payments will appear here once customers start paying.</p>
          </div>
        ) : (
          <div style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: '12px', overflow: 'hidden' }}>
            {/* Desktop table */}
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '900px' }}>
                <thead>
                  <tr style={{ background: 'var(--bg)', borderBottom: '1px solid var(--border)' }}>
                    <th style={{ padding: '14px 16px', textAlign: 'left', fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Reference</th>
                    <th style={{ padding: '14px 16px', textAlign: 'left', fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Customer</th>
                    <th style={{ padding: '14px 16px', textAlign: 'left', fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Amount Paid</th>
                    <th style={{ padding: '14px 16px', textAlign: 'left', fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Method</th>
                    <th style={{ padding: '14px 16px', textAlign: 'left', fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Date</th>
                    <th style={{ padding: '14px 16px', textAlign: 'left', fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Status</th>
                    <th style={{ padding: '14px 16px', textAlign: 'right', fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Receipt</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((o) => (
                    <tr key={o._id} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={{ padding: '14px 16px', fontSize: '0.85rem', fontFamily: 'monospace', color: 'var(--text-secondary)' }}>
                        {o.paystackReference ? o.paystackReference.slice(0, 20) + (o.paystackReference.length > 20 ? '…' : '') : `#${o._id.slice(-6).toUpperCase()}`}
                      </td>
                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{o.user?.name || 'Guest'}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{o.user?.email || 'N/A'}</div>
                      </td>
                      <td style={{ padding: '14px 16px', fontWeight: 800, color: 'var(--primary)', fontSize: '0.95rem' }}>
                        ₦{(o.amountPaid || 0).toLocaleString()}
                      </td>
                      <td style={{ padding: '14px 16px', fontSize: '0.85rem' }}>{methodLabel(o.paymentMethod)}</td>
                      <td style={{ padding: '14px 16px', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                        {new Date(o.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                      </td>
                      <td style={{ padding: '14px 16px' }}>
                        <span style={statusStyle(o.paymentStatus)}>{o.paymentStatus.replace(/_/g, ' ')}</span>
                      </td>
                      <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                        <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end' }}>
                          <button
                            onClick={() => sendWhatsApp(o)}
                            title="Send WhatsApp receipt"
                            style={{ background: '#25D366', color: '#fff', border: 'none', width: '34px', height: '34px', borderRadius: '8px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                          >
                            <i className="fab fa-whatsapp" style={{ fontSize: '0.85rem' }}></i>
                          </button>
                          <button
                            onClick={() => sendEmail(o._id)}
                            disabled={sendingId === o._id}
                            title="Send Email receipt"
                            style={{ background: '#4F46E5', color: '#fff', border: 'none', width: '34px', height: '34px', borderRadius: '8px', cursor: sendingId === o._id ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: sendingId === o._id ? 0.6 : 1 }}
                          >
                            {sendingId === o._id ? (
                              <i className="fas fa-spinner fa-spin" style={{ fontSize: '0.8rem' }}></i>
                            ) : (
                              <i className="fas fa-envelope" style={{ fontSize: '0.85rem' }}></i>
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}