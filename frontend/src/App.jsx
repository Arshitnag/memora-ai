
import { useState } from 'react'
import './App.css'

function App() {
  const [message, setMessage] = useState('')
  const [messages, setMessages] = useState([])
  const [loading, setLoading] = useState(false)

  async function sendMessage(text = message) {
    if (!text.trim() || loading) return

    const userMessage = text.trim()

    setMessages(prev => [...prev, {
      role: 'user',
      content: userMessage
    }])

    setMessage('')
    setLoading(true)

    try {
      const response = await fetch('http://localhost:8000/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          message: userMessage,
          user_id: 'demo-user'
        })
      })

      if (!response.ok) {
        throw new Error('Backend error')
      }

      const data = await response.json()

      setMessages(prev => [...prev, {
        role: 'assistant',
        content: data.response
      }])
    } catch (error) {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: 'I could not connect to my backend. Please make sure Memora AI server is running.'
      }])
    } finally {
      setLoading(false)
    }
  }

  function newChat() {
    setMessages([])
    setMessage('')
  }

  return (
    <div className="app">

      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">M</div>
          <span>memora<span className="brand-light">.ai</span></span>
        </div>

        <button className="new-chat" onClick={newChat}>
          <span>＋</span> New chat
        </button>

        <div className="sidebar-label">WORKSPACE</div>

        <div className="nav-item active">◈ &nbsp; Chat</div>
        <div className="nav-item">◎ &nbsp; Memory</div>
        <div className="nav-item">◷ &nbsp; History</div>

        <div className="sidebar-bottom">
          <div className="profile">
            <div className="avatar">A</div>
            <div>
              <strong>My Account</strong>
              <small>Personal workspace</small>
            </div>
            <span className="profile-menu">···</span>
          </div>
        </div>
      </aside>

      <main className="main">

        <header className="topbar">
          <div className="breadcrumb">Workspace <span>/</span> Chat</div>
          <div className="status">
            <span className="status-dot"></span>
            Local AI
          </div>
        </header>

        <section className="chat-area">

          {messages.length === 0 ? (
            <div className="welcome">
              <div className="welcome-icon">✳</div>

              <p className="eyebrow">YOUR PERSONAL AI ASSISTANT</p>

              <h1>Think. Remember.<br />
                <span>Grow with Memora.</span>
              </h1>

              <p className="welcome-description">
                A little more personal. A little more intelligent.
                An AI that remembers what matters to you.
              </p>

              <div className="suggestions">
                <button onClick={() => sendMessage('Introduce yourself')}>
                  <span>✦</span>
                  Introduce yourself
                </button>

                <button onClick={() => sendMessage('What can you remember about me?')}>
                  <span>◈</span>
                  Explore your memory
                </button>

                <button onClick={() => sendMessage('Help me plan my day')}>
                  <span>⌁</span>
                  Plan my day
                </button>
              </div>
            </div>
          ) : (
            <div className="messages">
              {messages.map((item, index) => (
                <div className={`message ${item.role}`} key={index}>
                  <div className="message-avatar">
                    {item.role === 'user' ? 'A' : 'M'}
                  </div>
                  <div className="message-content">
                    <strong>
                      {item.role === 'user' ? 'You' : 'Memora'}
                    </strong>
                    <p>{item.content}</p>
                  </div>
                </div>
              ))}

              {loading && (
                <div className="message assistant">
                  <div className="message-avatar">M</div>
                  <div className="message-content">
                    <strong>Memora</strong>
                    <p className="typing">Thinking...</p>
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="composer">
            <textarea
              placeholder="Ask Memora anything..."
              value={message}
              onChange={e => setMessage(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  sendMessage()
                }
              }}
              rows="1"
            />

            <div className="composer-bottom">
              <span>✳ Memory-enabled AI</span>
              <button
                className="send-button"
                onClick={() => sendMessage()}
                disabled={!message.trim() || loading}
              >
                ↑
              </button>
            </div>
          </div>

          <p className="disclaimer">
            Memora can make mistakes. Verify important information.
          </p>

        </section>
      </main>
    </div>
  )
}

export default App
