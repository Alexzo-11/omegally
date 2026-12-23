'use client';

import { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend,
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  AreaChart, Area,
} from 'recharts';

const COLORS = ['#2563EB', '#06B6D4', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899'];

const statCardStyle = {
  background: 'var(--bg-elevated)',
  padding: '20px',
  display: 'flex',
  alignItems: 'center',
  gap: '14px',
  borderRadius: '16px',
  border: '1px solid var(--border)',
  boxShadow: 'var(--shadow-sm)',
};

const chartCardStyle = {
  background: 'var(--bg-elevated)',
  padding: '24px',
  borderRadius: '16px',
  border: '1px solid var(--border)',
  boxShadow: 'var(--shadow-sm)',
};

export default function AdminDashboardPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchData = async () => {
    setLoading(true);
    setError('');
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/orders', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load analytics');
      setOrders(data.orders || []);
    } catch (err) {
      console.error(err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // ============================================================
  // REAL-TIME CALCULATIONS FROM DATABASE
  // ============================================================

  const stats = useMemo(() => {
    const totalRevenue = orders.reduce((sum, o) => sum + (Number(o.amountPaid) || 0), 0);
    const totalGrossValue = orders.reduce((sum, o) => sum + (Number(o.totalAmount) || 0), 0);

    const outstandingBalance = orders.reduce((sum, o) => {
      if (o.paymentMethod === 'installment' && o.paymentStatus !== 'paid') {
        return sum + Math.max(0, (Number(o.totalAmount) || 0) - (Number(o.amountPaid) || 0));
      }
      return sum;
    }, 0);

    const totalItemsSold = orders.reduce(
      (sum, o) =>
        sum +
        (o.items || []).reduce((iSum, i) => iSum + (Number(i.qty || i.quantity) || 1), 0),
      0
    );

    const uniqueCustomers = new Set(
      orders.map((o) => (o.user && typeof o.user === 'object' ? o.user._id : o.user)).filter(Boolean)
    ).size;

    const avgOrderValue = orders.length > 0 ? totalGrossValue / orders.length : 0;

    // Payment method revenue (actual paid amount)
    const methodTotals = {
      instant: 0,
      installment: 0,
      bank: 0,
    };
    orders.forEach((o) => {
      const paid = Number(o.amountPaid) || 0;
      if (o.paymentMethod === 'installment') methodTotals.installment += paid;
      else if (o.paymentMethod === 'bank') methodTotals.bank += paid;
      else methodTotals.instant += paid;
    });

    const paymentMethodData = [
      { name: 'Full Payment', value: methodTotals.instant },
      { name: 'Installment', value: methodTotals.installment },
      { name: 'Bank Transfer', value: methodTotals.bank },
    ].filter((d) => d.value > 0);

    // Revenue by Product Category
    const categoryMap = {};
    orders.forEach((o) => {
      (o.items || []).forEach((item) => {
        const category =
          (item.product && typeof item.product === 'object' && item.product.category) ||
          item.category ||
          'Uncategorized';
        const qty = Number(item.qty || item.quantity) || 1;
        const lineRevenue = (Number(item.price) || 0) * qty;
        if (!categoryMap[category]) categoryMap[category] = 0;
        categoryMap[category] += lineRevenue;
      });
    });

    const categoryData = Object.keys(categoryMap)
      .map((name) => ({ name, revenue: categoryMap[name] }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 8);

    // Order Status Breakdown
    const statusCounts = {
      paid: 0,
      delivered: 0,
      pending_review: 0,
      pending_balance_review: 0,
      failed: 0,
      cancelled: 0,
    };
    orders.forEach((o) => {
      const st = o.paymentStatus || 'pending_review';
      if (statusCounts[st] !== undefined) statusCounts[st] += 1;
      else statusCounts[st] = 1;
    });

    const statusData = [
      { name: 'Paid', value: statusCounts.paid, color: '#10B981' },
      { name: 'Delivered', value: statusCounts.delivered, color: '#2563EB' },
      { name: 'Pending Review', value: statusCounts.pending_review, color: '#F59E0B' },
      { name: 'Balance Pending', value: statusCounts.pending_balance_review, color: '#8B5CF6' },
      { name: 'Failed', value: statusCounts.failed, color: '#EF4444' },
      { name: 'Cancelled', value: statusCounts.cancelled, color: '#64748B' },
    ].filter((d) => d.value > 0);

    // Last 7 days revenue trend
const days = [];
for (let i = 6; i >= 0; i--) {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - i);
  days.push({
    date: d,
    label: d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
    key: d.toISOString().split('T')[0],
    revenue: 0,
    orders: 0,
  });
}
const dayMap = Object.fromEntries(days.map((d) => [d.key, d]));

orders.forEach((o) => {
  const raw = o.createdAt || o.paidAt || o.updatedAt;
  const parsed = raw ? new Date(raw) : null;

  // ✅ Skip records with missing or invalid dates
  if (!parsed || isNaN(parsed.getTime())) {
    console.warn('Skipping order with invalid createdAt:', o._id, raw);
    return;
  }

  const normalized = new Date(parsed);
  normalized.setHours(0, 0, 0, 0);
  const key = normalized.toISOString().split('T')[0];

  if (dayMap[key]) {
    dayMap[key].revenue += Number(o.amountPaid) || 0;
    dayMap[key].orders += 1;
  }
});

const trendData = days.map((d) => ({
  name: d.label,
  revenue: d.revenue,
  orders: d.orders,
}));

    // Recent orders (for quick view table)
    const recentOrders = [...orders]
  .sort((a, b) => {
    const da = new Date(a.createdAt || 0).getTime();
    const db = new Date(b.createdAt || 0).getTime();
    return (isNaN(db) ? 0 : db) - (isNaN(da) ? 0 : da);
  })
  .slice(0, 6);

    return {
      totalRevenue,
      totalGrossValue,
      outstandingBalance,
      totalItemsSold,
      uniqueCustomers,
      avgOrderValue,
      paymentMethodData,
      categoryData,
      statusData,
      trendData,
      recentOrders,
    };
  }, [orders]);

  if (loading) {
    return (
      <main style={{ paddingTop: 'calc(var(--nav-height) + 80px)', minHeight: '80vh', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
        <div style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>
          <i className="fas fa-spinner fa-spin" style={{ fontSize: '2rem', color: 'var(--primary)', marginBottom: '16px' }}></i>
          <p>Loading live analytics...</p>
        </div>
      </main>
    );
  }

  const statusStyle = (status) => {
    const base = {
      padding: '4px 10px',
      borderRadius: '100px',
      fontSize: '0.68rem',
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

  return (
    <main style={{ paddingTop: 'calc(var(--nav-height) + 40px)', paddingBottom: '80px', background: 'var(--bg)', minHeight: '100vh' }}>
      <div style={{ maxWidth: '1280px', margin: '0 auto', padding: '0 24px' }}>

        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '28px', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <h1 style={{ fontSize: '2rem', fontWeight: 800, letterSpacing: '-0.02em', margin: 0 }}>Store Analytics</h1>
            <p style={{ color: 'var(--text-secondary)', marginTop: '8px', fontSize: '0.95rem' }}>
              Live insights from your database — payments, revenue, orders and inventory.
            </p>
          </div>
          <div style={{ display: 'flex', gap: '10px' }}>
            <button
              onClick={fetchData}
              style={{
                padding: '10px 18px',
                background: 'var(--bg-elevated)',
                border: '1px solid var(--border)',
                borderRadius: '100px',
                fontWeight: 600,
                fontSize: '0.85rem',
                cursor: 'pointer',
                color: 'var(--text)',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <i className="fas fa-sync-alt"></i> Refresh
            </button>
            <Link
              href="/admin/payments"
              style={{
                padding: '10px 18px',
                background: 'var(--primary)',
                border: 'none',
                borderRadius: '100px',
                fontWeight: 600,
                fontSize: '0.85rem',
                color: '#fff',
                textDecoration: 'none',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <i className="fas fa-credit-card"></i> View Payments
            </Link>
          </div>
        </div>

        {error && (
          <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid var(--danger)', color: 'var(--danger)', padding: '14px 16px', borderRadius: '10px', marginBottom: '24px' }}>
            <i className="fas fa-exclamation-circle"></i> {error}
          </div>
        )}

        {/* Stats Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '16px', marginBottom: '28px' }}>
          <div style={statCardStyle}>
            <div style={{ width: '46px', height: '46px', borderRadius: '12px', background: 'rgba(16,185,129,0.1)', color: 'var(--success)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.15rem' }}>
              <i className="fas fa-naira-sign"></i>
            </div>
            <div>
              <div style={{ fontSize: '1.35rem', fontWeight: 800 }}>₦{stats.totalRevenue.toLocaleString()}</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Total Revenue Received</div>
            </div>
          </div>

          <div style={statCardStyle}>
            <div style={{ width: '46px', height: '46px', borderRadius: '12px', background: 'rgba(245,158,11,0.1)', color: 'var(--warning)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.15rem' }}>
              <i className="fas fa-clock"></i>
            </div>
            <div>
              <div style={{ fontSize: '1.35rem', fontWeight: 800 }}>₦{stats.outstandingBalance.toLocaleString()}</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Outstanding Balance</div>
            </div>
          </div>

          <div style={statCardStyle}>
            <div style={{ width: '46px', height: '46px', borderRadius: '12px', background: 'rgba(37,99,235,0.1)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.15rem' }}>
              <i className="fas fa-shopping-bag"></i>
            </div>
            <div>
              <div style={{ fontSize: '1.35rem', fontWeight: 800 }}>{orders.length}</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Total Orders</div>
            </div>
          </div>

          <div style={statCardStyle}>
            <div style={{ width: '46px', height: '46px', borderRadius: '12px', background: 'rgba(139,92,246,0.1)', color: '#8B5CF6', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.15rem' }}>
              <i className="fas fa-box"></i>
            </div>
            <div>
              <div style={{ fontSize: '1.35rem', fontWeight: 800 }}>{stats.totalItemsSold}</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Items Sold</div>
            </div>
          </div>

          <div style={statCardStyle}>
            <div style={{ width: '46px', height: '46px', borderRadius: '12px', background: 'rgba(6,182,212,0.1)', color: '#06B6D4', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.15rem' }}>
              <i className="fas fa-users"></i>
            </div>
            <div>
              <div style={{ fontSize: '1.35rem', fontWeight: 800 }}>{stats.uniqueCustomers}</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Customers</div>
            </div>
          </div>

          <div style={statCardStyle}>
            <div style={{ width: '46px', height: '46px', borderRadius: '12px', background: 'rgba(236,72,153,0.1)', color: '#EC4899', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.15rem' }}>
              <i className="fas fa-chart-line"></i>
            </div>
            <div>
              <div style={{ fontSize: '1.35rem', fontWeight: 800 }}>₦{Math.round(stats.avgOrderValue).toLocaleString()}</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Avg Order Value</div>
            </div>
          </div>
        </div>

        {/* Charts Row 1 */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '20px', marginBottom: '24px' }}>
          
          {/* Revenue by Payment Method */}
          <div style={chartCardStyle}>
            <h3 style={{ fontWeight: 700, fontSize: '1.05rem', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <i className="fas fa-credit-card" style={{ color: 'var(--primary)' }}></i> Revenue by Payment Method
            </h3>
            <div style={{ width: '100%', height: 280 }}>
              {stats.paymentMethodData.length > 0 ? (
                <ResponsiveContainer>
                  <PieChart>
                    <Pie data={stats.paymentMethodData} cx="50%" cy="50%" innerRadius={55} outerRadius={95} paddingAngle={5} dataKey="value">
                      {stats.paymentMethodData.map((entry, index) => (
                        <Cell key={index} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value) => `₦${Number(value).toLocaleString()}`}
                      contentStyle={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: '8px', color: 'var(--text)' }}
                      itemStyle={{ color: 'var(--text)' }}
                    />
                    <Legend verticalAlign="bottom" wrapperStyle={{ fontSize: '0.8rem' }} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                  No payment data yet
                </div>
              )}
            </div>
          </div>

          {/* Order Status Breakdown */}
          <div style={chartCardStyle}>
            <h3 style={{ fontWeight: 700, fontSize: '1.05rem', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <i className="fas fa-list-check" style={{ color: 'var(--primary)' }}></i> Order Status Breakdown
            </h3>
            <div style={{ width: '100%', height: 280 }}>
              {stats.statusData.length > 0 ? (
                <ResponsiveContainer>
                  <PieChart>
                    <Pie data={stats.statusData} cx="50%" cy="50%" innerRadius={55} outerRadius={95} paddingAngle={4} dataKey="value">
                      {stats.statusData.map((entry, index) => (
                        <Cell key={index} fill={entry.color || COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value, name) => [`${value} orders`, name]}
                      contentStyle={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: '8px', color: 'var(--text)' }}
                      itemStyle={{ color: 'var(--text)' }}
                    />
                    <Legend verticalAlign="bottom" wrapperStyle={{ fontSize: '0.8rem' }} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                  No order data yet
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Charts Row 2 */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '20px', marginBottom: '24px' }}>
          
          {/* Revenue by Category */}
          <div style={chartCardStyle}>
            <h3 style={{ fontWeight: 700, fontSize: '1.05rem', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <i className="fas fa-chart-bar" style={{ color: 'var(--primary)' }}></i> Revenue by Product Category
            </h3>
            <div style={{ width: '100%', height: 300 }}>
              {stats.categoryData.length > 0 ? (
                <ResponsiveContainer>
                  <BarChart data={stats.categoryData} layout="vertical" margin={{ left: 10, right: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="var(--border)" />
                    <XAxis type="number" hide />
                    <YAxis dataKey="name" type="category" width={110} tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} axisLine={false} tickLine={false} />
                    <Tooltip
                      formatter={(value) => `₦${Number(value).toLocaleString()}`}
                      contentStyle={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: '8px', color: 'var(--text)' }}
                      itemStyle={{ color: 'var(--text)' }}
                    />
                    <Bar dataKey="revenue" fill="var(--primary)" radius={[0, 8, 8, 0]} barSize={18} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                  No category sales yet
                </div>
              )}
            </div>
          </div>

          {/* Revenue Trend – Last 7 Days */}
          <div style={chartCardStyle}>
            <h3 style={{ fontWeight: 700, fontSize: '1.05rem', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <i className="fas fa-chart-area" style={{ color: 'var(--primary)' }}></i> Revenue Trend (Last 7 Days)
            </h3>
            <div style={{ width: '100%', height: 300 }}>
              <ResponsiveContainer>
                <AreaChart data={stats.trendData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563EB" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#2563EB" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} axisLine={false} tickLine={false} tickFormatter={(v) => `₦${v >= 1000 ? Math.round(v / 1000) + 'k' : v}`} />
                  <Tooltip
                    formatter={(value) => [`₦${Number(value).toLocaleString()}`, 'Revenue']}
                    contentStyle={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: '8px', color: 'var(--text)' }}
                    itemStyle={{ color: 'var(--text)' }}
                  />
                  <Area type="monotone" dataKey="revenue" stroke="#2563EB" strokeWidth={2.5} fill="url(#revenueGradient)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Recent Payments / Orders */}
        <div style={chartCardStyle}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
            <h3 style={{ fontWeight: 700, fontSize: '1.05rem', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
              <i className="fas fa-receipt" style={{ color: 'var(--primary)' }}></i> Recent Payments & Orders
            </h3>
            <div style={{ display: 'flex', gap: '10px' }}>
              <Link href="/admin/orders" style={{ color: 'var(--primary)', fontSize: '0.85rem', fontWeight: 600, textDecoration: 'none' }}>
                View All Orders <i className="fas fa-arrow-right"></i>
              </Link>
            </div>
          </div>

          {stats.recentOrders.length === 0 ? (
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', textAlign: 'center', padding: '20px' }}>No orders yet.</p>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '700px' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)' }}>
                    <th style={{ padding: '10px 8px', textAlign: 'left', fontSize: '0.72rem', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Order</th>
                    <th style={{ padding: '10px 8px', textAlign: 'left', fontSize: '0.72rem', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Customer</th>
                    <th style={{ padding: '10px 8px', textAlign: 'left', fontSize: '0.72rem', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Amount Paid</th>
                    <th style={{ padding: '10px 8px', textAlign: 'left', fontSize: '0.72rem', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Method</th>
                    <th style={{ padding: '10px 8px', textAlign: 'left', fontSize: '0.72rem', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Status</th>
                    <th style={{ padding: '10px 8px', textAlign: 'left', fontSize: '0.72rem', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.recentOrders.map((o) => (
                    <tr key={o._id} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={{ padding: '12px 8px', fontSize: '0.85rem', fontWeight: 600 }}>
                        #{o._id.slice(-6).toUpperCase()}
                      </td>
                      <td style={{ padding: '12px 8px', fontSize: '0.85rem' }}>
                        {o.user?.name || 'Guest'}
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>{o.user?.phone || ''}</div>
                      </td>
                      <td style={{ padding: '12px 8px', fontWeight: 800, color: 'var(--primary)', fontSize: '0.9rem' }}>
                        ₦{Number(o.amountPaid || 0).toLocaleString()}
                      </td>
                      <td style={{ padding: '12px 8px', fontSize: '0.82rem', textTransform: 'capitalize' }}>
                        {o.paymentMethod || 'N/A'}
                      </td>
                      <td style={{ padding: '12px 8px' }}>
                        <span style={statusStyle(o.paymentStatus)}>{String(o.paymentStatus || '').replace(/_/g, ' ')}</span>
                      </td>
                      <td style={{ padding: '12px 8px', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                        {new Date(o.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

      </div>

      {/* Mobile Responsiveness */}
      <style jsx global>{`
        @media (max-width: 768px) {
          div[style*="grid-template-columns"] {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </main>
  );
}