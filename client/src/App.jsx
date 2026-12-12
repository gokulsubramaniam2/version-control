
import { useState } from 'react'
import './App.css'

function App() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')

  async function handleLogin(event) {
    event.preventDefault()

    if (!email || !password) {
      setMessage('Please enter your email and password.')
      return
    }

    try {
      const response = await fetch('http://localhost:3000/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email, password })
      })

      const data = await response.json()

      if (!response.ok) {
        setMessage(data.message || 'Invalid email or password.')
        return
      }

      localStorage.setItem('token', data.token)
      localStorage.setItem('role', data.role)

      setMessage('Login successful!')
    } catch (error) {
      setMessage('Unable to connect to the server.')
    }
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="brand">
          <div className="brand-icon">RV</div>
          <h1>RecordVault</h1>
        </div>

        <h2>Welcome back</h2>
        <p className="subtitle">Sign in to manage your records.</p>

        <form onSubmit={handleLogin}>
          <label htmlFor="email">Email address</label>
          <input
            id="email"
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />

          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            placeholder="Enter your password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />

          <button type="submit">Sign in</button>
        </form>

        {message && <p className="message">{message}</p>}

        <p className="register-text">
          Don't have an account? <span>Register</span>
        </p>

        <p className="footer-text">
          Version-Controlled Record Management System
        </p>
      </div>
    </div>
  )
}

export default App
