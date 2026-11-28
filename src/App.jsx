import { useState, useEffect, useMemo } from 'react'
import { onAuthStateChanged, signOut } from 'firebase/auth'
import {
  addDoc, collection, deleteDoc, doc, updateDoc, setDoc,
  onSnapshot, orderBy, query
} from 'firebase/firestore'
import { auth, db } from './firebase'
import Login from './Login'
import Signup from './Signup'

const money = (amount = 0) => '₹' + Number(amount || 0).toLocaleString('en-IN')
const categories = ['Food', 'Shopping', 'Travel', 'Education', 'Bills', 'Other']

function transactionDate(t) {
  if (!t?.createdAt) return null
  const date = t.createdAt?.toDate ? t.createdAt.toDate() : new Date(t.createdAt)
  return Number.isNaN(date.getTime()) ? null : date
}

function MonthlyReport({ transactions }) {
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  })

  const monthTransactions = useMemo(() => transactions.filter(t => {
    const date = transactionDate(t)
    if (!date || !selectedMonth) return false
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
    return key === selectedMonth
  }), [transactions, selectedMonth])

  const income = monthTransactions.filter(t => t.type === 'income')
    .reduce((sum, t) => sum + Number(t.amount || 0), 0)
  const expenses = monthTransactions.filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + Number(t.amount || 0), 0)
  const balance = income - expenses

  const categoryTotals = useMemo(() => {
    const totals = {}
    monthTransactions.filter(t => t.type === 'expense').forEach(t => {
      const name = t.category || 'Other'
      totals[name] = (totals[name] || 0) + Number(t.amount || 0)
    })
    return Object.entries(totals).sort((a, b) => b[1] - a[1])
  }, [monthTransactions])

  const monthLabel = selectedMonth
    ? new Date(`${selectedMonth}-01T12:00:00`).toLocaleString('en-IN', { month: 'long', year: 'numeric' })
    : ''

  return <div className="page-card print-report">
    <style>{`
      .report-controls{display:flex;gap:12px;align-items:end;flex-wrap:wrap;margin:18px 0 22px}
      .report-controls label{display:block;color:#aaa6bd;font-size:12px}
      .report-controls input{display:block;margin-top:7px;background:#151422;border:1px solid #45405e;border-radius:9px;color:white;padding:12px}
      .report-summary{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;margin:20px 0}
      .report-stat{background:#211f32;border:1px solid #38334e;border-radius:12px;padding:17px}
      .report-stat small{color:#aaa6bd}.report-stat h2{margin:10px 0 0;font-size:23px}
      .report-table{width:100%;border-collapse:collapse;margin-top:12px;font-size:13px}
      .report-table th,.report-table td{text-align:left;padding:12px 9px;border-bottom:1px solid #38334e}
      .report-table th{color:#bdb6d0}.report-empty{color:#aaa6bd;padding:18px 0}
      @media(max-width:600px){.report-summary{grid-template-columns:1fr}.report-table{font-size:11px}.report-table th,.report-table td{padding:9px 5px}}
      @media print{
        body *{visibility:hidden!important}
        .print-report,.print-report *{visibility:visible!important}
        .print-report{position:absolute!important;left:0!important;top:0!important;width:100%!important;margin:0!important;padding:20px!important;background:white!important;color:#111!important;border:0!important}
        .print-report h2,.print-report h3,.print-report strong,.print-report td,.print-report th,.print-report p{color:#111!important}
        .print-report .report-stat{background:white!important;border:1px solid #bbb!important}
        .print-report .report-stat small{color:#444!important}
        .print-report .green,.print-report .red{color:#111!important}
        .print-report .report-table th,.print-report .report-table td{border-bottom:1px solid #bbb!important}
        .no-print{display:none!important}
      }
    `}</style>
    <h2>Monthly Transaction Report</h2>
    <p style={{ color: '#aaa6bd' }}>Review and download your monthly money summary.</p>
    <div className="report-controls no-print">
      <label>Select month<input type="month" value={selectedMonth} onChange={e => setSelectedMonth(e.target.value)} /></label>
      <button className="primary" onClick={() => window.print()} disabled={!selectedMonth}>Download PDF</button>
    </div>
    <h3>{monthLabel}</h3>
    <section className="report-summary">
      <div className="report-stat"><small>Total Income</small><h2 className="green">{money(income)}</h2></div>
      <div className="report-stat"><small>Total Expenses</small><h2 className="red">{money(expenses)}</h2></div>
      <div className="report-stat"><small>Balance</small><h2>{money(balance)}</h2></div>
    </section>
    <h3>Expenses by Category</h3>
    {categoryTotals.length ? <table className="report-table">
      <thead><tr><th>Category</th><th>Total Expense</th></tr></thead>
      <tbody>{categoryTotals.map(([name, total]) => <tr key={name}><td>{name}</td><td>{money(total)}</td></tr>)}</tbody>
    </table> : <p className="report-empty">No expenses recorded for this month.</p>}
    <h3 style={{ marginTop: 26 }}>Transactions</h3>
    {monthTransactions.length ? <table className="report-table">
      <thead><tr><th>Date</th><th>Name</th><th>Category</th><th>Type</th><th>Amount</th></tr></thead>
      <tbody>{monthTransactions.slice().sort((a, b) =>
        (transactionDate(b)?.getTime() || 0) - (transactionDate(a)?.getTime() || 0)
      ).map(t => <tr key={t.id}>
        <td>{transactionDate(t)?.toLocaleDateString('en-IN') || '-'}</td>
        <td>{t.title || '-'}</td><td>{t.category || '-'}</td>
        <td>{t.type === 'income' ? 'Income' : 'Expense'}</td><td>{money(t.amount)}</td>
      </tr>)}</tbody>
    </table> : <p className="report-empty">No transactions recorded for this month.</p>}
    <p style={{ color: '#aaa6bd', fontSize: 11, marginTop: 24 }}>Generated by MoneyMate.</p>
  </div>
}

function App() {
  const [user, setUser] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [authPage, setAuthPage] = useState('login')
  const [page, setPage] = useState('Dashboard')
  const [transactions, setTransactions] = useState([])
  const [transactionsLoading, setTransactionsLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [title, setTitle] = useState('')
  const [amount, setAmount] = useState('')
  const [category, setCategory] = useState('Food')
  const [type, setType] = useState('expense')
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [monthlyBudget, setMonthlyBudget] = useState(10000)
  const [budgetInput, setBudgetInput] = useState('10000')
  const [budgetSaving, setBudgetSaving] = useState(false)
  const currentMonthKey = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, currentUser => {
      setUser(currentUser)
      setAuthLoading(false)
    })
    return () => unsubscribe()
  }, [])

  useEffect(() => {
    if (!user) {
      setTransactions([])
      setTransactionsLoading(false)
      return
    }
    setTransactionsLoading(true)
    const ref = collection(db, 'users', user.uid, 'transactions')
    const q = query(ref, orderBy('createdAt', 'desc'))
    const unsubscribe = onSnapshot(q, snapshot => {
      const allItems = snapshot.docs.map(item => ({ id: item.id, ...item.data() }))
      const savedBudget = allItems.find(item => item.type === 'budget-setting' && item.monthKey === currentMonthKey)
      if (savedBudget) setMonthlyBudget(Number(savedBudget.amount) || 10000)
      setTransactions(allItems.filter(item => item.type !== 'budget-setting'))
      setTransactionsLoading(false)
    }, error => {
      console.error('Error loading transactions:', error)
      alert('Could not load transactions. Please check your Firebase Firestore rules.')
      setTransactionsLoading(false)
    })
    return () => unsubscribe()
  }, [user, currentMonthKey])

  const income = transactions.filter(t => t.type === 'income').reduce((sum, t) => sum + Number(t.amount || 0), 0)
  const expenses = transactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + Number(t.amount || 0), 0)
  const balance = income - expenses
  const monthlyExpenses = transactions.filter(t => {
    if (t.type !== 'expense') return false
    const date = transactionDate(t)
    return !date || (date.getFullYear() === new Date().getFullYear() && date.getMonth() === new Date().getMonth())
  }).reduce((sum, t) => sum + Number(t.amount || 0), 0)
  const budgetRemaining = monthlyBudget - monthlyExpenses
  const budgetPercent = monthlyBudget > 0 ? Math.round(monthlyExpenses / monthlyBudget * 100) : 0

  useEffect(() => { setBudgetInput(String(monthlyBudget)) }, [monthlyBudget])

  async function saveMonthlyBudget(e) {
    e.preventDefault()
    const value = Number(budgetInput)
    if (!user || !Number.isFinite(value) || value <= 0) {
      alert('Please enter a budget amount greater than zero.')
      return
    }
    setBudgetSaving(true)
    try {
      await setDoc(doc(db, 'users', user.uid, 'transactions', `monthly-budget-${currentMonthKey}`), {
        type: 'budget-setting', amount: value, monthKey: currentMonthKey, createdAt: Date.now()
      }, { merge: true })
      setMonthlyBudget(value)
      alert('Monthly budget saved successfully!')
    } catch (error) {
      console.error('Error saving monthly budget:', error)
      alert('Budget could not be saved. Please try again.')
    } finally { setBudgetSaving(false) }
  }

  const filteredTransactions = useMemo(() => {
    const term = search.trim().toLowerCase()
    return transactions.filter(t => {
      const matchesSearch = !term || (t.title || '').toLowerCase().includes(term) || (t.category || '').toLowerCase().includes(term)
      const matchesType = typeFilter === 'all' || t.type === typeFilter
      const matchesCategory = categoryFilter === 'all' || t.category === categoryFilter
      return matchesSearch && matchesType && matchesCategory
    })
  }, [transactions, search, typeFilter, categoryFilter])

  async function addTransaction(e) {
    e.preventDefault()
    if (!user || !title.trim() || !amount || Number(amount) <= 0) return
    try {
      await addDoc(collection(db, 'users', user.uid, 'transactions'), {
        title: title.trim(), amount: Number(amount), category: type === 'income' ? 'Income' : category,
        date: 'Today', type, createdAt: Date.now()
      })
      closeTransactionForm()
    } catch (error) {
      console.error('Error adding transaction:', error)
      alert('Transaction could not be saved. Please try again.')
    }
  }

  async function deleteTransaction(id) {
    if (!user || !window.confirm('Delete this transaction?')) return
    try { await deleteDoc(doc(db, 'users', user.uid, 'transactions', id)) }
    catch (error) {
      console.error('Error deleting transaction:', error)
      alert('Transaction could not be deleted. Please try again.')
    }
  }

  function openEditTransaction(t) {
    setEditingId(t.id); setTitle(t.title || ''); setAmount(String(t.amount ?? ''))
    setCategory(categories.includes(t.category) ? t.category : 'Food')
    setType(t.type || 'expense'); setShowForm(true)
  }

  async function updateTransaction(e) {
    e.preventDefault()
    if (!user || !editingId || !title.trim() || !amount || Number(amount) <= 0) return
    try {
      await updateDoc(doc(db, 'users', user.uid, 'transactions', editingId), {
        title: title.trim(), amount: Number(amount), category: type === 'income' ? 'Income' : category, type
      })
      closeTransactionForm()
    } catch (error) {
      console.error('Error updating transaction:', error)
      alert('Transaction could not be updated. Please try again.')
    }
  }

  function closeTransactionForm() {
    setShowForm(false); setEditingId(null); setTitle(''); setAmount(''); setCategory('Food'); setType('expense')
  }
  function newTransaction() {
    setEditingId(null); setTitle(''); setAmount(''); setCategory('Food'); setType('expense'); setShowForm(true)
  }
  async function logout() {
    try { await signOut(auth); setAuthPage('login'); setPage('Dashboard') }
    catch { alert('Logout failed. Please try again.') }
  }

  const navItems = [
    { name: 'Dashboard', icon: '⌂' },
    { name: 'Transactions', icon: '⇄' },
    { name: 'Budget', icon: '◷' },
    { name: 'Analytics', icon: '▥' },
    { name: 'Report', icon: '📄' },
    { name: 'Profile', icon: '♙' }
  ]
  const displayName = user?.displayName || user?.email || 'User'
  const avatarLetter = displayName.charAt(0).toUpperCase()
  const expenseByCategory = categories.map(name => ({
    name, total: transactions.filter(t => t.type === 'expense' && t.category === name)
      .reduce((sum, t) => sum + Number(t.amount || 0), 0)
  })).filter(item => item.total > 0)
  const maxCategoryExpense = Math.max(...expenseByCategory.map(x => x.total), 1)
  const maxOverview = Math.max(income, expenses, 1)

  if (authLoading) return <div className="loading-screen">MoneyMate. Loading...</div>
  if (!user) return authPage === 'login'
    ? <Login onLogin={() => {}} onSignup={() => setAuthPage('signup')} />
    : <Signup onSignup={() => {}} onLogin={() => setAuthPage('login')} />

  function TransactionRow({ t }) {
    return <div className="transaction" key={t.id}>
      <div className="tx-icon">{t.type === 'income' ? '↗' : '🛍'}</div>
      <div className="tx-info"><strong>{t.title}</strong><small>{t.category} · {t.date || 'Saved transaction'}</small></div>
      <span className={`tx-amount ${t.type === 'income' ? 'green' : 'red'}`}>{t.type === 'income' ? '+' : '-'}{money(t.amount)}</span>
      <button className="edit" onClick={() => openEditTransaction(t)} title="Edit transaction">✏️</button>
      <button className="delete" onClick={() => deleteTransaction(t.id)} title="Delete transaction">✕</button>
    </div>
  }

  return <div className="app">
    <style>{`
      *{box-sizing:border-box}body{margin:0;font-family:Inter,Arial,sans-serif;background:#10101b;color:#f5f3ff}
      button,input,select{font:inherit}button{cursor:pointer}.app{min-height:100vh;display:flex}
      .sidebar{width:245px;background:#171626;border-right:1px solid #29273c;padding:28px 18px;display:flex;flex-direction:column;flex-shrink:0}
      .logo{font-size:25px;font-weight:800;color:#b69aff;margin:0 0 42px 8px}.logo span{color:white}
      .nav-label{color:#77758d;font-size:11px;letter-spacing:2px;margin:0 10px 15px}
      .nav-btn{border:0;background:transparent;color:#aaa8bd;width:100%;padding:14px 13px;text-align:left;border-radius:11px;margin-bottom:7px;font-size:14px;display:flex;gap:13px;align-items:center}
      .nav-btn:hover,.nav-btn.active{background:#30264d;color:#c5aaff}.nav-icon{font-size:20px;width:22px;text-align:center}
      .side-bottom{margin-top:auto;padding:15px 10px;color:#8e8ba5;font-size:12px;line-height:1.7}
      .main{flex:1;min-width:0;padding:32px 38px;max-width:1500px}.topbar{display:flex;justify-content:space-between;align-items:center;gap:15px;margin-bottom:32px}
      .welcome h1{font-size:27px;margin:0 0 7px}.welcome p{margin:0;color:#9693aa;font-size:13px}
      .user{background:#242138;border:1px solid #38334e;border-radius:30px;padding:9px 15px;display:flex;align-items:center;gap:10px;font-size:13px;max-width:100%}
      .user-email{max-width:160px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.avatar{width:31px;height:31px;border-radius:50%;background:#8b5cf6;display:grid;place-items:center;font-weight:bold;flex-shrink:0}
      .summary{display:grid;grid-template-columns:repeat(3,1fr);gap:17px;margin-bottom:24px}
      .card{background:#1b1a2b;border:1px solid #302d44;border-radius:17px;padding:22px;min-width:0}
      .card-top{display:flex;justify-content:space-between;align-items:center;color:#a6a2ba;font-size:13px}.card-icon{width:38px;height:38px;border-radius:12px;display:grid;place-items:center;font-size:19px;background:#30264d;color:#c4a6ff}
      .card h2{font-size:27px;margin:19px 0 7px}.card small{color:#88859c;font-size:12px}.green{color:#54d6a0!important}.red{color:#ff8299!important}
      .section-head{display:flex;justify-content:space-between;align-items:center;gap:12px;margin:28px 0 16px}.section-head h2{font-size:18px;margin:0}
      .primary{background:#895cf5;color:white;border:0;border-radius:10px;padding:12px 17px;font-weight:600}.primary:hover{background:#7547df}
      .content-grid{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(230px,1fr);gap:18px}
      .transactions,.page-card{background:#1b1a2b;border:1px solid #302d44;border-radius:16px;padding:20px;min-width:0}
      .transaction{display:flex;align-items:center;gap:12px;padding:15px 0;border-bottom:1px solid #302d40;min-width:0}.transaction:last-child{border:0}
      .tx-icon{width:40px;height:40px;display:grid;place-items:center;background:#30264d;border-radius:12px;font-size:18px;flex-shrink:0}
      .tx-info{flex:1;min-width:0}.tx-info strong{display:block;font-size:13px;margin-bottom:5px}.tx-info small{color:#89869e;font-size:11px}
      .tx-amount{font-size:13px;font-weight:700;white-space:nowrap}.delete,.edit{background:transparent;border:0;padding:6px}.delete{color:#77738d}.delete:hover{color:#ff8299}.edit{color:#b69aff}
      .budget-card{background:linear-gradient(145deg,#332454,#211d37);border:1px solid #49366d;border-radius:16px;padding:22px}
      .budget-card h3{margin:0 0 7px;font-size:16px}.budget-card p{color:#aaa2c2;font-size:12px}
      .progress{height:9px;background:#171426;border-radius:20px;overflow:hidden;margin:18px 0 10px}.progress div{height:100%;background:#b18bff;border-radius:20px}
      .budget-numbers{display:flex;justify-content:space-between;font-size:12px;color:#c8c0df}.budget-form{display:flex;align-items:end;gap:12px;max-width:560px}.budget-form .field{flex:1}.budget-form button{height:44px;white-space:nowrap}.empty{color:#9693aa;text-align:center;padding:25px 5px;font-size:13px}
      .page-card h2{margin-top:0}.modal-bg{position:fixed;inset:0;background:#000a;display:grid;place-items:center;padding:15px;z-index:5}
      .modal{width:100%;max-width:420px;max-height:90vh;overflow-y:auto;background:#211f32;border:1px solid #45405e;border-radius:18px;padding:25px}
      .modal h2{margin:0 0 20px}.field{display:block;margin:14px 0;color:#aaa6bd;font-size:12px}
      .field input,.field select,.filter-control,.search-input{width:100%;margin-top:8px;background:#151422;border:1px solid #45405e;border-radius:9px;color:white;padding:12px;outline:none}
      .field input:focus,.field select:focus,.filter-control:focus,.search-input:focus{border-color:#a17aff}
      .form-actions{display:flex;gap:10px;margin-top:20px}.secondary{background:#353147;color:white;border:0;border-radius:10px;padding:12px 17px}.form-actions button{flex:1}
      .logout-btn{background:transparent;color:#ff8299;border:1px solid #594052;border-radius:8px;padding:7px 10px;font-size:12px}
      .filter-panel{display:grid;grid-template-columns:2fr 1fr 1fr;gap:12px;margin:15px 0 20px}.filter-label{font-size:11px;color:#aaa6bd}
      .search-input,.filter-control{margin-top:7px}.filter-summary{color:#9693aa;font-size:12px;margin:0 0 8px}
      .chart-box{background:#211f32;border:1px solid #38334e;border-radius:13px;padding:18px;margin:18px 0}.chart-box h3{margin:0 0 18px;font-size:15px}
      .bar-line{display:grid;grid-template-columns:95px 1fr 90px;align-items:center;gap:10px;margin:13px 0;font-size:12px;color:#c8c3d8}
      .bar-track{height:13px;background:#151422;border-radius:20px;overflow:hidden}.bar-fill{height:100%;border-radius:20px;background:#8b65e9}.bar-fill.income-bar{background:#39b98a}.bar-fill.expense-bar{background:#e66e89}
      .chart-legend{display:flex;gap:18px;color:#aaa6bd;font-size:12px;flex-wrap:wrap}.legend-dot{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:6px}
      .mobile-nav{display:none}.loading-screen{min-height:100vh;background:#10101b;color:#b69aff;display:grid;place-items:center;font:bold 22px Arial}
      @media(max-width:850px){.sidebar{width:190px}.main{padding:25px 20px}.content-grid{grid-template-columns:1fr}}
      @media(max-width:600px){.budget-form{display:block}.budget-form button{width:100%;margin-top:10px}.app{display:block;padding-bottom:75px}.sidebar{display:none}.main{padding:22px 15px}.topbar{margin-bottom:23px}.welcome h1{font-size:22px}.user{padding:6px 9px;font-size:11px}.user-email{max-width:90px}.summary{grid-template-columns:1fr;gap:11px}.card{padding:17px}.card h2{font-size:23px;margin:12px 0 5px}.section-head h2{font-size:16px}
      .mobile-nav{display:flex;position:fixed;bottom:0;left:0;right:0;background:#1b1a2b;border-top:1px solid #38344d;justify-content:space-around;padding:9px 3px;z-index:3}
      .mobile-nav button{background:transparent;border:0;color:#9995ae;font-size:10px;display:grid;justify-items:center;gap:4px}.mobile-nav button.active{color:#c5aaff}.mobile-nav span{font-size:19px}
      .filter-panel{grid-template-columns:1fr}.transaction{gap:7px}.tx-amount{font-size:11px}.bar-line{grid-template-columns:72px 1fr 75px;gap:7px}}
    `}</style>

    <aside className="sidebar">
      <div className="logo">Money<span>Mate.</span></div><p className="nav-label">MENU</p>
      {navItems.map(item => <button key={item.name} className={`nav-btn ${page === item.name ? 'active' : ''}`} onClick={() => setPage(item.name)}>
        <span className="nav-icon">{item.icon}</span>{item.name}
      </button>)}
      <div className="side-bottom"><strong>MoneyMate</strong><br />Smart money management</div>
    </aside>

    <main className="main">
      <header className="topbar">
        <div className="welcome"><h1>{page}</h1><p>Welcome back! Here's your financial overview.</p></div>
        <div className="user"><div className="avatar">{avatarLetter}</div><span className="user-email">{displayName}</span><button className="logout-btn" onClick={logout}>Logout</button></div>
      </header>

      {page === 'Dashboard' && <>
        <section className="summary">
          <div className="card"><div className="card-top">Total Balance <span className="card-icon">₹</span></div><h2>{money(balance)}</h2><small>Your available balance</small></div>
          <div className="card"><div className="card-top">Total Income <span className="card-icon">↗</span></div><h2 className="green">{money(income)}</h2><small>Money received</small></div>
          <div className="card"><div className="card-top">Total Expenses <span className="card-icon">↘</span></div><h2 className="red">{money(expenses)}</h2><small>Money spent</small></div>
        </section>
        <div className="section-head"><h2>Recent Transactions</h2><button className="primary" onClick={newTransaction}>+ Add New</button></div>
        <section className="content-grid">
          <div className="transactions">{transactionsLoading ? <div className="empty">Loading transactions...</div> :
            transactions.length === 0 ? <div className="empty">No transactions yet. Add your first one!</div> :
            transactions.slice(0, 5).map(t => <TransactionRow key={t.id} t={t} />)}</div>
          <div className="budget-card"><h3>Monthly Budget</h3><p>This month's spending</p><h2>{money(monthlyExpenses)} <small style={{fontSize:12,color:'#aaa2c2'}}>/ {money(monthlyBudget)}</small></h2>
            <div className="progress"><div style={{width:`${Math.min(budgetPercent, 100)}%`}} /></div>
            <div className="budget-numbers"><span>Spent</span><span>{budgetPercent}%</span></div>
          </div>
        </section>
      </>}

      {page === 'Transactions' && <div className="page-card">
        <div className="section-head" style={{marginTop:0}}><h2>All Transactions</h2><button className="primary" onClick={newTransaction}>+ Add New</button></div>
        <div className="filter-panel">
          <label className="filter-label">Search transaction<input className="search-input" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search name or category..." /></label>
          <label className="filter-label">Transaction type<select className="filter-control" value={typeFilter} onChange={e => setTypeFilter(e.target.value)}><option value="all">All Types</option><option value="income">Income</option><option value="expense">Expense</option></select></label>
          <label className="filter-label">Category<select className="filter-control" value={categoryFilter} onChange={e => setCategoryFilter(e.target.value)}><option value="all">All Categories</option>{categories.map(c => <option key={c} value={c}>{c}</option>)}<option value="Income">Income</option></select></label>
        </div>
        <p className="filter-summary">Showing {filteredTransactions.length} of {transactions.length} transactions</p>
        {transactionsLoading ? <p className="empty">Loading transactions...</p> :
          filteredTransactions.length ? filteredTransactions.map(t => <TransactionRow key={t.id} t={t} />) :
          <p className="empty">No matching transactions found. Try changing your search or filters.</p>}
        <button className="secondary" style={{marginTop:12}} onClick={() => {setSearch('');setTypeFilter('all');setCategoryFilter('all')}}>Clear Filters</button>
      </div>}

      {page === 'Budget' && <div className="page-card">
        <h2>Monthly Budget</h2>
        <p style={{color:'#aaa6bd'}}>Set your spending limit for {new Date().toLocaleString('en-IN', { month: 'long', year: 'numeric' })}.</p>
        <form onSubmit={saveMonthlyBudget} className="budget-form">
          <label className="field">Your monthly budget (₹)<input type="number" min="1" value={budgetInput} onChange={e => setBudgetInput(e.target.value)} placeholder="Enter monthly budget" required /></label>
          <button className="primary" type="submit" disabled={budgetSaving}>{budgetSaving ? 'Saving...' : 'Save Budget'}</button>
        </form>
        <section className="summary" style={{marginTop:22}}>
          <div className="card"><div className="card-top">Monthly Budget</div><h2>{money(monthlyBudget)}</h2></div>
          <div className="card"><div className="card-top">Spent This Month</div><h2 className="red">{money(monthlyExpenses)}</h2></div>
          <div className="card"><div className="card-top">Remaining</div><h2 className={budgetRemaining < 0 ? 'red' : 'green'}>{money(Math.max(budgetRemaining, 0))}</h2></div>
        </section>
        <div className="chart-box"><div className="budget-numbers"><strong>Budget used</strong><strong>{budgetPercent}%</strong></div>
          <div className="progress"><div style={{width:`${Math.min(budgetPercent, 100)}%`,background:budgetPercent >= 100 ? '#ff8299' : '#b18bff'}} /></div>
          {budgetRemaining < 0 ? <p className="red">You are over your monthly budget by {money(Math.abs(budgetRemaining))}.</p> :
            <p style={{color:'#aaa6bd'}}>You have {money(budgetRemaining)} left for this month.</p>}
        </div>
      </div>}

      {page === 'Analytics' && <div className="page-card">
        <h2>Analytics Overview</h2><p style={{color:'#aaa6bd'}}>Visual summary of your recorded transactions</p>
        <section className="summary" style={{marginTop:20}}>
          <div className="card"><div className="card-top">Income</div><h2 className="green">{money(income)}</h2></div>
          <div className="card"><div className="card-top">Expenses</div><h2 className="red">{money(expenses)}</h2></div>
          <div className="card"><div className="card-top">Balance</div><h2>{money(balance)}</h2></div>
        </section>
        <div className="chart-box"><h3>Income vs Expenses</h3>
          <div className="bar-line"><span>Income</span><div className="bar-track"><div className="bar-fill income-bar" style={{width:`${income / maxOverview * 100}%`}} /></div><strong className="green">{money(income)}</strong></div>
          <div className="bar-line"><span>Expenses</span><div className="bar-track"><div className="bar-fill expense-bar" style={{width:`${expenses / maxOverview * 100}%`}} /></div><strong className="red">{money(expenses)}</strong></div>
          <div className="chart-legend"><span><i className="legend-dot" style={{background:'#39b98a'}} />Income</span><span><i className="legend-dot" style={{background:'#e66e89'}} />Expenses</span></div>
        </div>
        <div className="chart-box"><h3>Expenses by Category</h3>
          {expenseByCategory.length ? expenseByCategory.map(item => <div className="bar-line" key={item.name}>
            <span>{item.name}</span><div className="bar-track"><div className="bar-fill" style={{width:`${item.total / maxCategoryExpense * 100}%`}} /></div><strong>{money(item.total)}</strong>
          </div>) : <p className="empty">Add expense transactions to see your category chart.</p>}
        </div>
      </div>}

      {page === 'Report' && <MonthlyReport transactions={transactions} />}

      {page === 'Profile' && <div className="page-card"><h2>My Profile</h2><div className="avatar" style={{width:60,height:60,fontSize:25}}>{avatarLetter}</div>
        <h3>{displayName}</h3><p style={{color:'#aaa6bd'}}>Personal Finance Account</p><p>Manage your income and expenses in one place.</p><button className="primary" onClick={logout}>Logout</button>
      </div>}
    </main>

    <nav className="mobile-nav">{navItems.map(item => <button key={item.name} className={page === item.name ? 'active' : ''} onClick={() => setPage(item.name)}><span>{item.icon}</span>{item.name}</button>)}</nav>

    {showForm && <div className="modal-bg" onClick={closeTransactionForm}>
      <form className="modal" onSubmit={editingId ? updateTransaction : addTransaction} onClick={e => e.stopPropagation()}>
        <h2>{editingId ? 'Edit Transaction' : 'Add Transaction'}</h2>
        <label className="field">Transaction Name<input value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Grocery shopping" required /></label>
        <label className="field">Amount (₹)<input type="number" min="1" value={amount} onChange={e => setAmount(e.target.value)} placeholder="Enter amount" required /></label>
        <label className="field">Type<select value={type} onChange={e => setType(e.target.value)}><option value="expense">Expense</option><option value="income">Income</option></select></label>
        {type === 'expense' && <label className="field">Category<select value={category} onChange={e => setCategory(e.target.value)}>{categories.map(c => <option key={c}>{c}</option>)}</select></label>}
        <div className="form-actions"><button type="button" className="secondary" onClick={closeTransactionForm}>Cancel</button><button type="submit" className="primary">{editingId ? 'Update Transaction' : 'Save Transaction'}</button></div>
      </form>
    </div>}
  </div>
}

export default App
