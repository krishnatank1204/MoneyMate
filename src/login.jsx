import { useState } from 'react'
import { signInWithEmailAndPassword } from 'firebase/auth'
import { auth } from './firebase'
import './Login.css'

function Login({ onLogin, onSignup }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')

  async function handleLogin(e) {
    e.preventDefault()
    setError('')

    try {
      await signInWithEmailAndPassword(auth, email, password)
      onLogin()
    } catch (error) {
      setError('Invalid email or password. Please try again.')
    }
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-logo">M</div>

        <h1>MoneyMate<span>.</span></h1>
        <p className="login-subtitle">
          Welcome back! Manage your money smarter.
        </p>

        <form onSubmit={handleLogin}>
          <label>Email Address</label>
          <input
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            required
          />

          <label>Password</label>
          <div className="password-box">
            <input
              type={showPassword ? 'text' : 'password'}
              placeholder="Enter your password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
            />

            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? 'Hide' : 'Show'}
            </button>
          </div>

          {error && <p style={{ color: '#ff8299' }}>{error}</p>}

          <button className="login-button" type="submit">
            Login to Account →
          </button>
        </form>

        <p className="signup-text">
          Don't have an account?
          <button type="button" onClick={onSignup}>
            Create Account
          </button>
        </p>

        <p className="login-footer">
          Securely manage your finances with MoneyMate.
        </p>
      </div>
    </div>
  )
}

export default Login