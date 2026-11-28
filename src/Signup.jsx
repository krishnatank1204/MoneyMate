import { useState } from 'react'
import {
  createUserWithEmailAndPassword,
  updateProfile
} from 'firebase/auth'
import { auth } from './firebase'
import './Signup.css'

function Signup({ onSignup, onLogin }) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')

  async function handleSignup(e) {
    e.preventDefault()
    setError('')

    if (password !== confirmPassword) {
      setError('Passwords do not match!')
      return
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters.')
      return
    }

    try {
      const result = await createUserWithEmailAndPassword(
        auth,
        email,
        password
      )

      await updateProfile(result.user, {
        displayName: name
      })

      onSignup()
    } catch (error) {
      setError(error.message)
    }
  }

  return (
    <div className="signup-page">
      <div className="signup-card">
        <div className="signup-logo">M</div>

        <h1>Create Account<span>.</span></h1>
        <p className="signup-subtitle">
          Start managing your money smarter.
        </p>

        <form onSubmit={handleSignup}>
          <label>Full Name</label>
          <input
            type="text"
            placeholder="Enter your name"
            value={name}
            onChange={e => setName(e.target.value)}
            required
          />

          <label>Email Address</label>
          <input
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            required
          />

          <label>Password</label>
          <input
            type="password"
            placeholder="Create password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            minLength={6}
            required
          />

          <label>Confirm Password</label>
          <input
            type="password"
            placeholder="Confirm password"
            value={confirmPassword}
            onChange={e => setConfirmPassword(e.target.value)}
            required
          />

          {error && <p style={{ color: '#ff8299' }}>{error}</p>}

          <button className="signup-button" type="submit">
            Create Account →
          </button>
        </form>

        <p className="signup-text">
          Already have an account?
          <button type="button" onClick={onLogin}> Login</button>
        </p>

        <p className="signup-footer">
          Your smarter money journey starts here.
        </p>
      </div>
    </div>
  )
}

export default Signup