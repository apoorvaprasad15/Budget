import { useState, useEffect, useCallback } from 'react';

const CATEGORIES = [
  { name: 'Groceries', icon: '🛒', color: '#4ade80' },
  { name: 'Rent / Mortgage', icon: '🏠', color: '#60a5fa' },
  { name: 'Utilities', icon: '⚡', color: '#facc15' },
  { name: 'Dining Out', icon: '🍽️', color: '#f97316' },
  { name: 'Transport', icon: '🚗', color: '#a78bfa' },
  { name: 'Entertainment', icon: '🎬', color: '#f472b6' },
  { name: 'Health', icon: '💊', color: '#34d399' },
  { name: 'Shopping', icon: '🛍️', color: '#fb923c' },
];

const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const DEFAULT_BUDGETS = {
  Groceries: 15000,
  'Rent / Mortgage': 30000,
  Utilities: 5000,
  'Dining Out': 8000,
  Transport: 5000,
  Entertainment: 3000,
  Health: 3000,
  Shopping: 6000,
};

function generateId() {
  return Math.random().toString(36).substr(2, 9);
}

function formatCurrency(n) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(n);
}

const now = new Date();

export default function BudgetTracker() {
  const [expenses, setExpenses] = useState([]);
  const [budgets, setBudgets] = useState(DEFAULT_BUDGETS);
  const [view, setView] = useState('dashboard'); // dashboard | add | trends | budgets
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth());
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [loaded, setLoaded] = useState(false);

  // Form state
  const [form, setForm] = useState({
    amount: '',
    category: CATEGORIES[0].name,
    note: '',
    person: 'You',
    date: new Date().toISOString().split('T')[0],
  });
  const [budgetForm, setBudgetForm] = useState({ ...DEFAULT_BUDGETS });
  const [toast, setToast] = useState(null);

  // Load from storage
  useEffect(() => {
    async function load() {
      try {
        const expRes = await window.storage.get('hb-expenses');
        if (expRes) setExpenses(JSON.parse(expRes.value));
      } catch {}
      try {
        const budRes = await window.storage.get('hb-budgets');
        if (budRes) {
          const b = JSON.parse(budRes.value);
          setBudgets(b);
          setBudgetForm(b);
        }
      } catch {}
      setLoaded(true);
    }
    load();
  }, []);

  const saveExpenses = useCallback(async (data) => {
    try {
      await window.storage.set('hb-expenses', JSON.stringify(data));
    } catch {}
  }, []);

  const saveBudgets = useCallback(async (data) => {
    try {
      await window.storage.set('hb-budgets', JSON.stringify(data));
    } catch {}
  }, []);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2500);
  };

  const addExpense = () => {
    if (!form.amount || isNaN(parseFloat(form.amount))) return;
    const newExpense = {
      id: generateId(),
      ...form,
      amount: parseFloat(form.amount),
    };
    const updated = [newExpense, ...expenses];
    setExpenses(updated);
    saveExpenses(updated);
    setForm({
      amount: '',
      category: CATEGORIES[0].name,
      note: '',
      person: 'You',
      date: new Date().toISOString().split('T')[0],
    });
    showToast('Expense added!');
    setView('dashboard');
  };

  const deleteExpense = (id) => {
    const updated = expenses.filter((e) => e.id !== id);
    setExpenses(updated);
    saveExpenses(updated);
    showToast('Expense removed');
  };

  const saveBudgetSettings = () => {
    setBudgets(budgetForm);
    saveBudgets(budgetForm);
    showToast('Budgets saved!');
    setView('dashboard');
  };

  // Filtered expenses for selected month/year
  const monthExpenses = expenses.filter((e) => {
    const d = new Date(e.date);
    return d.getMonth() === selectedMonth && d.getFullYear() === selectedYear;
  });

  const spendByCategory = {};
  CATEGORIES.forEach((c) => {
    spendByCategory[c.name] = 0;
  });
  monthExpenses.forEach((e) => {
    spendByCategory[e.name] = (spendByCategory[e.name] || 0) + e.amount;
  });
  monthExpenses.forEach((e) => {
    spendByCategory[e.category] = (spendByCategory[e.category] || 0) + e.amount;
  });

  const totalSpent = monthExpenses.reduce((s, e) => s + e.amount, 0);
  const totalBudget = Object.values(budgets).reduce((s, v) => s + v, 0);

  // Trends: last 6 months
  const trendMonths = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(selectedYear, selectedMonth - i, 1);
    const m = d.getMonth();
    const y = d.getFullYear();
    const total = expenses
      .filter((e) => {
        const ed = new Date(e.date);
        return ed.getMonth() === m && ed.getFullYear() === y;
      })
      .reduce((s, e) => s + e.amount, 0);
    trendMonths.push({ label: MONTHS[m], total, m, y });
  }

  const maxTrend = Math.max(...trendMonths.map((t) => t.total), 1);

  if (!loaded)
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          height: '100vh',
          background: '#0f0f13',
          color: '#fff',
          fontFamily: 'sans-serif',
        }}
      >
        Loading...
      </div>
    );

  return (
    <div
      style={{
        minHeight: '100vh',
        background: '#0f0f13',
        fontFamily: "'DM Sans', 'Segoe UI', sans-serif",
        color: '#f0ede8',
        paddingBottom: 80,
      }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600&family=Syne:wght@700;800&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        input, select, button { font-family: inherit; }
        .card { background: #18181f; border: 1px solid #2a2a35; border-radius: 16px; }
        .btn-primary { background: #c8f060; color: #0f0f13; border: none; border-radius: 12px; padding: 12px 24px; font-weight: 600; font-size: 15px; cursor: pointer; transition: all 0.15s; }
        .btn-primary:hover { background: #d9ff70; transform: translateY(-1px); }
        .btn-ghost { background: transparent; border: 1px solid #2a2a35; color: #f0ede8; border-radius: 12px; padding: 10px 18px; font-size: 14px; cursor: pointer; transition: all 0.15s; }
        .btn-ghost:hover { border-color: #c8f060; color: #c8f060; }
        input[type="text"], input[type="number"], input[type="date"], select { background: #0f0f13; border: 1px solid #2a2a35; border-radius: 10px; padding: 10px 14px; color: #f0ede8; font-size: 15px; width: 100%; outline: none; transition: border 0.15s; }
        input:focus, select:focus { border-color: #c8f060; }
        select option { background: #18181f; }
        .progress-bar { background: #2a2a35; border-radius: 99px; height: 8px; overflow: hidden; }
        .progress-fill { height: 100%; border-radius: 99px; transition: width 0.5s ease; }
        .nav-item { display: flex; flex-direction: column; align-items: center; gap: 3px; font-size: 11px; cursor: pointer; padding: 8px 16px; border-radius: 12px; transition: all 0.15s; color: #666; }
        .nav-item.active { color: #c8f060; }
        .nav-item:hover { color: #c8f060; }
        .month-nav { display: flex; align-items: center; gap: 10px; }
        .month-btn { background: #18181f; border: 1px solid #2a2a35; color: #f0ede8; border-radius: 8px; padding: 4px 12px; cursor: pointer; font-size: 14px; }
        .month-btn:hover { border-color: #c8f060; }
        .expense-row:hover { background: #1e1e28 !important; }
        .toast { position: fixed; bottom: 90px; left: 50%; transform: translateX(-50%); background: #c8f060; color: #0f0f13; padding: 10px 24px; border-radius: 99px; font-weight: 600; font-size: 14px; z-index: 999; animation: fadeUp 0.3s ease; }
        @keyframes fadeUp { from { opacity: 0; transform: translateX(-50%) translateY(10px); } to { opacity: 1; transform: translateX(-50%) translateY(0); } }
        .tag { display: inline-flex; align-items: center; gap: 5px; background: #0f0f13; border: 1px solid #2a2a35; border-radius: 99px; padding: 3px 10px; font-size: 12px; }
      `}</style>

      {/* Header */}
      <div
        style={{
          padding: '24px 20px 12px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <div>
          <div
            style={{
              fontFamily: "'Syne', sans-serif",
              fontSize: 22,
              fontWeight: 800,
              letterSpacing: '-0.5px',
            }}
          >
            HomeBase <span style={{ color: '#c8f060' }}>💰</span>
          </div>
          <div style={{ fontSize: 12, color: '#666', marginTop: 2 }}>
            Household Budget Tracker
          </div>
        </div>
        <div className="month-nav">
          <button
            className="month-btn"
            onClick={() => {
              if (selectedMonth === 0) {
                setSelectedMonth(11);
                setSelectedYear((y) => y - 1);
              } else setSelectedMonth((m) => m - 1);
            }}
          >
            ‹
          </button>
          <span style={{ fontSize: 14, minWidth: 70, textAlign: 'center' }}>
            {MONTHS[selectedMonth]} {selectedYear}
          </span>
          <button
            className="month-btn"
            onClick={() => {
              if (selectedMonth === 11) {
                setSelectedMonth(0);
                setSelectedYear((y) => y + 1);
              } else setSelectedMonth((m) => m + 1);
            }}
          >
            ›
          </button>
        </div>
      </div>

      {/* Views */}
      <div style={{ padding: '0 20px' }}>
        {/* DASHBOARD */}
        {view === 'dashboard' && (
          <div>
            {/* Summary card */}
            <div className="card" style={{ padding: 20, marginBottom: 16 }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  marginBottom: 16,
                }}
              >
                <div>
                  <div style={{ fontSize: 12, color: '#666', marginBottom: 4 }}>
                    Total Spent
                  </div>
                  <div
                    style={{
                      fontFamily: "'Syne', sans-serif",
                      fontSize: 36,
                      fontWeight: 800,
                      color: totalSpent > totalBudget ? '#f87171' : '#c8f060',
                      letterSpacing: '-1px',
                    }}
                  >
                    {formatCurrency(totalSpent)}
                  </div>
                  <div style={{ fontSize: 13, color: '#666', marginTop: 3 }}>
                    of {formatCurrency(totalBudget)} budget
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: 12, color: '#666', marginBottom: 4 }}>
                    Remaining
                  </div>
                  <div
                    style={{
                      fontSize: 22,
                      fontWeight: 700,
                      color:
                        totalBudget - totalSpent >= 0 ? '#4ade80' : '#f87171',
                    }}
                  >
                    {formatCurrency(totalBudget - totalSpent)}
                  </div>
                  <div style={{ fontSize: 12, color: '#666', marginTop: 3 }}>
                    {monthExpenses.length} transactions
                  </div>
                </div>
              </div>
              <div className="progress-bar">
                <div
                  className="progress-fill"
                  style={{
                    width: `${Math.min(
                      100,
                      (totalSpent / totalBudget) * 100
                    )}%`,
                    background:
                      totalSpent > totalBudget ? '#f87171' : '#c8f060',
                  }}
                />
              </div>
              <div
                style={{
                  fontSize: 12,
                  color: '#666',
                  marginTop: 6,
                  textAlign: 'right',
                }}
              >
                {Math.round((totalSpent / totalBudget) * 100)}% used
              </div>
            </div>

            {/* Category breakdown */}
            <div
              style={{
                fontSize: 13,
                color: '#666',
                marginBottom: 10,
                fontWeight: 500,
                letterSpacing: '0.5px',
                textTransform: 'uppercase',
              }}
            >
              Categories
            </div>
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
                marginBottom: 20,
              }}
            >
              {CATEGORIES.map((cat) => {
                const spent = spendByCategory[cat.name] || 0;
                const budget = budgets[cat.name] || 0;
                const pct =
                  budget > 0 ? Math.min(100, (spent / budget) * 100) : 0;
                const over = spent > budget;
                return (
                  <div
                    key={cat.name}
                    className="card"
                    style={{ padding: '14px 16px' }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginBottom: 8,
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 8,
                        }}
                      >
                        <span style={{ fontSize: 18 }}>{cat.icon}</span>
                        <span style={{ fontSize: 14, fontWeight: 500 }}>
                          {cat.name}
                        </span>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <span
                          style={{
                            fontSize: 15,
                            fontWeight: 600,
                            color: over ? '#f87171' : '#f0ede8',
                          }}
                        >
                          {formatCurrency(spent)}
                        </span>
                        <span style={{ fontSize: 12, color: '#666' }}>
                          {' '}
                          / {formatCurrency(budget)}
                        </span>
                      </div>
                    </div>
                    <div className="progress-bar">
                      <div
                        className="progress-fill"
                        style={{
                          width: `${pct}%`,
                          background: over ? '#f87171' : cat.color,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Recent transactions */}
            <div
              style={{
                fontSize: 13,
                color: '#666',
                marginBottom: 10,
                fontWeight: 500,
                letterSpacing: '0.5px',
                textTransform: 'uppercase',
              }}
            >
              Recent
            </div>
            {monthExpenses.length === 0 ? (
              <div
                className="card"
                style={{ padding: 32, textAlign: 'center', color: '#444' }}
              >
                <div style={{ fontSize: 32, marginBottom: 8 }}>🧾</div>
                <div>No expenses this month yet</div>
                <div style={{ fontSize: 13, marginTop: 4 }}>
                  Tap + to add your first one
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {monthExpenses.slice(0, 8).map((e) => {
                  const cat = CATEGORIES.find((c) => c.name === e.category);
                  return (
                    <div
                      key={e.id}
                      className="card expense-row"
                      style={{
                        padding: '12px 16px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        transition: 'background 0.15s',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 12,
                        }}
                      >
                        <span style={{ fontSize: 22 }}>
                          {cat?.icon || '💸'}
                        </span>
                        <div>
                          <div style={{ fontSize: 14, fontWeight: 500 }}>
                            {e.note || e.category}
                          </div>
                          <div
                            style={{
                              fontSize: 12,
                              color: '#666',
                              marginTop: 2,
                              display: 'flex',
                              gap: 6,
                            }}
                          >
                            <span className="tag">{e.category}</span>
                            <span className="tag">👤 {e.person}</span>
                            <span style={{ color: '#555' }}>{e.date}</span>
                          </div>
                        </div>
                      </div>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 12,
                        }}
                      >
                        <span
                          style={{
                            fontSize: 16,
                            fontWeight: 600,
                            color: cat?.color || '#f0ede8',
                          }}
                        >
                          -{formatCurrency(e.amount)}
                        </span>
                        <button
                          onClick={() => deleteExpense(e.id)}
                          style={{
                            background: 'none',
                            border: 'none',
                            cursor: 'pointer',
                            color: '#444',
                            fontSize: 16,
                            padding: 4,
                          }}
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ADD EXPENSE */}
        {view === 'add' && (
          <div>
            <div
              style={{
                fontFamily: "'Syne', sans-serif",
                fontSize: 22,
                fontWeight: 800,
                marginBottom: 24,
              }}
            >
              Add Expense
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <div
                  style={{
                    fontSize: 12,
                    color: '#666',
                    marginBottom: 6,
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px',
                  }}
                >
                  Amount (₹)
                </div>
                <input
                  type="number"
                  placeholder="0.00"
                  value={form.amount}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, amount: e.target.value }))
                  }
                  style={{
                    fontSize: 28,
                    fontWeight: 700,
                    textAlign: 'center',
                    padding: '16px',
                    color: '#c8f060',
                  }}
                />
              </div>
              <div>
                <div
                  style={{
                    fontSize: 12,
                    color: '#666',
                    marginBottom: 6,
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px',
                  }}
                >
                  Category
                </div>
                <select
                  value={form.category}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, category: e.target.value }))
                  }
                >
                  {CATEGORIES.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.icon} {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <div
                  style={{
                    fontSize: 12,
                    color: '#666',
                    marginBottom: 6,
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px',
                  }}
                >
                  Note (optional)
                </div>
                <input
                  type="text"
                  placeholder="e.g. Weekly groceries"
                  value={form.note}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, note: e.target.value }))
                  }
                />
              </div>
              <div>
                <div
                  style={{
                    fontSize: 12,
                    color: '#666',
                    marginBottom: 6,
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px',
                  }}
                >
                  Who paid?
                </div>
                <div style={{ display: 'flex', gap: 10 }}>
                  {['You', 'Partner'].map((p) => (
                    <button
                      key={p}
                      onClick={() => setForm((f) => ({ ...f, person: p }))}
                      style={{
                        flex: 1,
                        padding: 12,
                        borderRadius: 12,
                        border: `2px solid ${
                          form.person === p ? '#c8f060' : '#2a2a35'
                        }`,
                        background: form.person === p ? '#c8f06022' : '#18181f',
                        color: form.person === p ? '#c8f060' : '#f0ede8',
                        cursor: 'pointer',
                        fontWeight: 600,
                        transition: 'all 0.15s',
                      }}
                    >
                      {p === 'You' ? '👤 You' : '👫 Partner'}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <div
                  style={{
                    fontSize: 12,
                    color: '#666',
                    marginBottom: 6,
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px',
                  }}
                >
                  Date
                </div>
                <input
                  type="date"
                  value={form.date}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, date: e.target.value }))
                  }
                />
              </div>
              <button
                className="btn-primary"
                onClick={addExpense}
                style={{
                  marginTop: 8,
                  width: '100%',
                  padding: 16,
                  fontSize: 16,
                }}
              >
                Add Expense
              </button>
            </div>
          </div>
        )}

        {/* TRENDS */}
        {view === 'trends' && (
          <div>
            <div
              style={{
                fontFamily: "'Syne', sans-serif",
                fontSize: 22,
                fontWeight: 800,
                marginBottom: 24,
              }}
            >
              Spending Trends
            </div>
            <div className="card" style={{ padding: 20, marginBottom: 20 }}>
              <div
                style={{
                  fontSize: 13,
                  color: '#666',
                  marginBottom: 16,
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px',
                }}
              >
                Last 6 Months
              </div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'flex-end',
                  gap: 8,
                  height: 120,
                }}
              >
                {trendMonths.map((t, i) => (
                  <div
                    key={i}
                    style={{
                      flex: 1,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 6,
                    }}
                  >
                    <div style={{ fontSize: 11, color: '#666' }}>
                      {t.total > 0 ? formatCurrency(t.total) : ''}
                    </div>
                    <div
                      style={{
                        width: '100%',
                        background:
                          t.m === selectedMonth && t.y === selectedYear
                            ? '#c8f060'
                            : '#2a2a35',
                        borderRadius: '6px 6px 0 0',
                        height: `${Math.max(4, (t.total / maxTrend) * 90)}px`,
                        transition: 'height 0.5s ease',
                      }}
                    />
                    <div
                      style={{
                        fontSize: 11,
                        color:
                          t.m === selectedMonth && t.y === selectedYear
                            ? '#c8f060'
                            : '#666',
                      }}
                    >
                      {t.label}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Per-person breakdown */}
            <div
              style={{
                fontSize: 13,
                color: '#666',
                marginBottom: 10,
                textTransform: 'uppercase',
                letterSpacing: '0.5px',
              }}
            >
              This Month by Person
            </div>
            <div style={{ display: 'flex', gap: 10, marginBottom: 20 }}>
              {['You', 'Partner'].map((person) => {
                const total = monthExpenses
                  .filter((e) => e.person === person)
                  .reduce((s, e) => s + e.amount, 0);
                return (
                  <div
                    key={person}
                    className="card"
                    style={{ flex: 1, padding: 16, textAlign: 'center' }}
                  >
                    <div style={{ fontSize: 22, marginBottom: 6 }}>
                      {person === 'You' ? '👤' : '👫'}
                    </div>
                    <div
                      style={{ fontSize: 13, color: '#666', marginBottom: 4 }}
                    >
                      {person}
                    </div>
                    <div
                      style={{
                        fontFamily: "'Syne', sans-serif",
                        fontSize: 22,
                        fontWeight: 800,
                        color: '#c8f060',
                      }}
                    >
                      {formatCurrency(total)}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Category breakdown for trends */}
            <div
              style={{
                fontSize: 13,
                color: '#666',
                marginBottom: 10,
                textTransform: 'uppercase',
                letterSpacing: '0.5px',
              }}
            >
              Top Categories
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {CATEGORIES.filter((c) => spendByCategory[c.name] > 0)
                .sort(
                  (a, b) => spendByCategory[b.name] - spendByCategory[a.name]
                )
                .map((cat) => {
                  const spent = spendByCategory[cat.name];
                  const pct =
                    totalSpent > 0 ? Math.round((spent / totalSpent) * 100) : 0;
                  return (
                    <div
                      key={cat.name}
                      className="card"
                      style={{
                        padding: '12px 16px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 10,
                        }}
                      >
                        <span style={{ fontSize: 20 }}>{cat.icon}</span>
                        <span style={{ fontSize: 14 }}>{cat.name}</span>
                      </div>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 12,
                        }}
                      >
                        <div
                          style={{
                            width: 60,
                            background: '#2a2a35',
                            borderRadius: 99,
                            height: 6,
                            overflow: 'hidden',
                          }}
                        >
                          <div
                            style={{
                              width: `${pct}%`,
                              height: '100%',
                              background: cat.color,
                              borderRadius: 99,
                            }}
                          />
                        </div>
                        <span
                          style={{
                            fontSize: 14,
                            fontWeight: 600,
                            minWidth: 60,
                            textAlign: 'right',
                          }}
                        >
                          {formatCurrency(spent)}
                        </span>
                        <span
                          style={{ fontSize: 12, color: '#666', minWidth: 32 }}
                        >
                          {pct}%
                        </span>
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        )}

        {/* BUDGETS */}
        {view === 'budgets' && (
          <div>
            <div
              style={{
                fontFamily: "'Syne', sans-serif",
                fontSize: 22,
                fontWeight: 800,
                marginBottom: 8,
              }}
            >
              Set Budgets
            </div>
            <div style={{ fontSize: 14, color: '#666', marginBottom: 24 }}>
              Set your monthly spending limit per category
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {CATEGORIES.map((cat) => (
                <div
                  key={cat.name}
                  className="card"
                  style={{
                    padding: '14px 16px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 14,
                  }}
                >
                  <span style={{ fontSize: 22 }}>{cat.icon}</span>
                  <div style={{ flex: 1 }}>
                    <div
                      style={{ fontSize: 13, fontWeight: 500, marginBottom: 6 }}
                    >
                      {cat.name}
                    </div>
                    <input
                      type="number"
                      value={budgetForm[cat.name] || ''}
                      onChange={(e) =>
                        setBudgetForm((f) => ({
                          ...f,
                          [cat.name]: parseFloat(e.target.value) || 0,
                        }))
                      }
                      style={{ padding: '8px 12px', fontSize: 15 }}
                    />
                  </div>
                </div>
              ))}
              <button
                className="btn-primary"
                onClick={saveBudgetSettings}
                style={{
                  marginTop: 8,
                  width: '100%',
                  padding: 16,
                  fontSize: 16,
                }}
              >
                Save Budgets
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Toast */}
      {toast && <div className="toast">{toast}</div>}

      {/* Bottom Nav */}
      <div
        style={{
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          background: '#0f0f13',
          borderTop: '1px solid #1e1e28',
          display: 'flex',
          justifyContent: 'space-around',
          alignItems: 'center',
          padding: '8px 0 12px',
          zIndex: 100,
        }}
      >
        <button
          className={`nav-item ${view === 'dashboard' ? 'active' : ''}`}
          onClick={() => setView('dashboard')}
          style={{ background: 'none', border: 'none' }}
        >
          <span style={{ fontSize: 20 }}>🏠</span>
          <span>Home</span>
        </button>
        <button
          onClick={() => setView('add')}
          style={{
            background: '#c8f060',
            border: 'none',
            borderRadius: '50%',
            width: 52,
            height: 52,
            fontSize: 28,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 0 20px #c8f06066',
            marginTop: -20,
            transition: 'all 0.15s',
          }}
        >
          +
        </button>
        <button
          className={`nav-item ${view === 'trends' ? 'active' : ''}`}
          onClick={() => setView('trends')}
          style={{ background: 'none', border: 'none' }}
        >
          <span style={{ fontSize: 20 }}>📈</span>
          <span>Trends</span>
        </button>
        <button
          className={`nav-item ${view === 'budgets' ? 'active' : ''}`}
          onClick={() => setView('budgets')}
          style={{ background: 'none', border: 'none' }}
        >
          <span style={{ fontSize: 20 }}>🎯</span>
          <span>Budgets</span>
        </button>
      </div>
    </div>
  );
}
