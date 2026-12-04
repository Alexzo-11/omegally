'use client';

import { useEffect, useState } from 'react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';

const COLORS = ['#2563EB', '#06B6D4', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899'];

const statCardStyle = {
  background: 'var(--bg-elevated)', padding: '24px', display: 'flex', alignItems: 'center', gap: '16px',
  borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)', boxShadow: 'var(--shadow-sm)'
};

const chartCardStyle = {
  background: 'var(--bg-elevated)', padding: '24px', borderRadius: 'var(--radius-lg)',
  border: '1px solid var(--border)', boxShadow: 'var(--shadow-sm)'
};

export default function AdminDashboardPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      try {
        const token = localStorage.getItem('token');
        const res = await fetch('/api/orders', { headers: { Authorization: `Bearer ${token}` } });
        const data = await res.json();
        setOrders(data.orders || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  // --- CALCULATIONS ---
  
  // 1. Total Revenue (Only count what was actually paid via Paystack)
  const totalRevenue = orders.reduce((sum, o) => sum + (o.amountPaid || 0), 0);
  
  // 2. Outstanding Balance (For installment plans)
  const totalOutstanding = orders.reduce((sum, o) => {
    if (o.paymentMethod === 'installment' && o.paymentStatus !== 'paid') {
      return sum + (o.totalAmount - (o.amountPaid || 0));
    }
    return sum;
  }, 0);

  // 3. Payment Method Breakdown (Paystack vs Installments)
  const paystackRevenue = orders.filter(o => o.paymentMethod === 'instant').reduce((sum, o) => sum + (o.amountPaid || 0), 0);
  const installmentRevenue = orders.filter(o => o.paymentMethod === 'installment').reduce((sum, o) => sum + (o.amountPaid || 0), 0);
  
  const paymentData = [
    { name: 'Instant (Paystack)', value: paystackRevenue },
    { name: 'Installments', value: installmentRevenue },
  ].filter(d => d.value > 0);

  // 4. Revenue by Product Category
  const revenueByCategory = {};
  orders.forEach(order => {
    order.items.forEach(item => {
      const category = item.product?.category || 'Other';
      const itemRevenue = item.price * (item.qty || 1);
      
      if (!revenueByCategory[category]) revenueByCategory[category] = 0;
      revenueByCategory[category] += itemRevenue;
    });
  });
  
  const categoryRevenueData = Object.keys(revenueByCategory).map(key => ({
    name: key,
    revenue: revenueByCategory[key]
  })).sort((a, b) => b.revenue - a.revenue);

  // 5. Order Status Breakdown
  const paidOrders = orders.filter(o => o.paymentStatus === 'paid').length;
  const pendingOrders = orders.filter(o => o.paymentStatus === 'pending_review').length;
  const deliveredOrders = orders.filter(o => o.paymentStatus === 'delivered').length;

  if (loading) {
    return (
      <main style={{ paddingTop: 'calc(var(--nav-height) + 80px)', minHeight: '80vh', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
        <div style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>
          <i className="fas fa-spinner fa-spin" style={{ fontSize: '2rem', color: 'var(--primary)', marginBottom: '16px' }}></i>
          <p>Loading Analytics...</p>
        </div>
      </main>
    );
  }

  return (
    <main style={{ paddingTop: 'calc(var(--nav-height) + 40px)', paddingBottom: '80px', background: 'var(--bg)', minHeight: '100vh' }}>
      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '0 24px' }}>
        
        {/* Header */}
        <div style={{ marginBottom: '32px' }}>
          <h1 style={{ fontSize: '2rem', fontWeight: 800, letterSpacing: '-0.02em', margin: 0 }}>Store Analytics</h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: '8px' }}>Real-time insights from your Paystack payments.</p>
        </div>

        {/* Top Stats - Real Paystack Data */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '20px', marginBottom: '40px' }}>
          
          <div style={statCardStyle}>
            <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'rgba(16,185,129,0.1)', color: 'var(--success)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem' }}>
              <i className="fas fa-naira-sign"></i>
            </div>
            <div>
              <div style={{ fontSize: '1.4rem', fontWeight: 800 }}>₦{totalRevenue.toLocaleString()}</div>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Total Revenue Received</div>
            </div>
          </div>

          <div style={statCardStyle}>
            <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'rgba(245,158,11,0.1)', color: 'var(--warning)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem' }}>
              <i className="fas fa-clock"></i>
            </div>
            <div>
              <div style={{ fontSize: '1.4rem', fontWeight: 800 }}>₦{totalOutstanding.toLocaleString()}</div>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Outstanding (Installments)</div>
            </div>
          </div>

          <div style={statCardStyle}>
            <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'rgba(37,99,235,0.1)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem' }}>
              <i className="fas fa-check-circle"></i>
            </div>
            <div>
              <div style={{ fontSize: '1.4rem', fontWeight: 800 }}>{paidOrders}</div>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Paid Orders</div>
            </div>
          </div>

          <div style={statCardStyle}>
            <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'rgba(139,92,246,0.1)', color: '#8B5CF6', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem' }}>
              <i className="fas fa-hourglass-half"></i>
            </div>
            <div>
              <div style={{ fontSize: '1.4rem', fontWeight: 800 }}>{pendingOrders}</div>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Pending Review</div>
            </div>
          </div>

        </div>

        {/* Charts Section */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '24px' }}>
          
          {/* Revenue by Payment Method */}
          <div style={chartCardStyle}>
            <h3 style={{ fontWeight: 700, fontSize: '1.1rem', marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <i className="fas fa-credit-card" style={{ color: 'var(--primary)' }}></i> Revenue by Payment Method
            </h3>
            <div style={{ width: '100%', height: 300 }}>
              {paymentData.length > 0 ? (
                <ResponsiveContainer>
                  <PieChart>
                    <Pie data={paymentData} cx="50%" cy="50%" innerRadius={60} outerRadius={100} paddingAngle={5} dataKey="value">
                      {paymentData.map((entry, index) => <Cell key={index} fill={COLORS[index % COLORS.length]} />)}
                    </Pie>
                    <Tooltip 
                      formatter={(value) => `₦${value.toLocaleString()}`}
                      contentStyle={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: '8px', color: 'var(--text)' }}
                      itemStyle={{ color: 'var(--text)' }}
                    />
                    <Legend verticalAlign="bottom" wrapperStyle={{ fontSize: '0.85rem' }} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)' }}>No payment data yet</div>
              )}
            </div>
          </div>

          {/* Revenue by Category */}
          <div style={chartCardStyle}>
            <h3 style={{ fontWeight: 700, fontSize: '1.1rem', marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <i className="fas fa-chart-bar" style={{ color: 'var(--primary)' }}></i> Revenue by Product Category
            </h3>
            <div style={{ width: '100%', height: 300 }}>
              {categoryRevenueData.length > 0 ? (
                <ResponsiveContainer>
                  <BarChart data={categoryRevenueData} layout="vertical" margin={{ left: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="var(--border)" />
                    <XAxis type="number" hide />
                    <YAxis dataKey="name" type="category" width={100} tick={{ fontSize: 12, fill: 'var(--text-secondary)' }} axisLine={false} tickLine={false} />
                    <Tooltip 
                      formatter={(value) => `₦${value.toLocaleString()}`} 
                      contentStyle={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: '8px', color: 'var(--text)' }}
                      itemStyle={{ color: 'var(--text)' }}
                    />
                    <Bar dataKey="revenue" fill="var(--primary)" radius={[0, 8, 8, 0]} barSize={20} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)' }}>No category data yet</div>
              )}
            </div>
          </div>

        </div>
      </div>
    </main>
  );
}