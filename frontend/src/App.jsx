
import { useState, useRef, useEffect } from 'react'
import './App.css'

function App() {
  const [message, setMessage] = useState('')
  const [messages, setMessages] = useState([])
  const [loading, setLoading] = useState(false)

  const [activePage, setActivePage] = useState('chat')
  const [savedMemories, setSavedMemories] = useState([])
  const [memoryLoading, setMemoryLoading] = useState(false)

  const messagesEndRef = useRef(null)

  // Automatically scroll to the latest chat message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  // Load memories whenever the Memory page is opened
  useEffect(() => {
    if (activePage === 'memory') {
      fetchMemories()
    }
  }, [activePage])

  // Send a message to the backend
  async function sendMessage(text = message) {
    if (!text.trim() || loading) return

    const userMessage = text.trim()

    setMessages(prev => [
      ...prev,
      { role: 'user', content: userMessage }
    ])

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
          user_id: 'arshit'
        })
      })

      if (!response.ok) {
        throw new Error('Backend error')
      }

      const data = await response.json()

      setMessages(prev => [
        ...prev,
        { role: 'assistant', content: data.response }
      ])
    } catch (error) {
      console.error('Chat error:', error)

      setMessages(prev => [
        ...prev,
        {
          role: 'assistant',
          content: 'I could not connect to my backend. Please make sure Memora AI server is running.'
        }
      ])
    } finally {
      setLoading(false)
    }
  }

  // Start a new chat
  function newChat() {
    setMessages([])
    setMessage('')
    setActivePage('chat')
  }

  // Fetch saved memories from FastAPI
  async function fetchMemories() {
    setMemoryLoading(true)

    try {
      const response = await fetch(
        'http://localhost:8000/memories/arshit'
      )

      if (!response.ok) {
        throw new Error('Could not fetch memories')
      }

      const data = await response.json()

      const memories =
        data.memories?.results ||
        data.memories ||
        data.results ||
        []

      setSavedMemories(
        Array.isArray(memories) ? memories : []
      )
    } catch (error) {
      console.error('Memory loading error:', error)
      setSavedMemories([])
    } finally {
      setMemoryLoading(false)
    }
  }

  return (
    <div className="app">

      {/* Sidebar */}
      <aside className="sidebar">

        <div className="brand">
          <div className="brand-icon">M</div>
          <span>
            memora<span className="brand-light">.ai</span>
          </span>
        </div>

        <button className="new-chat" onClick={newChat}>
          <span>＋</span> New chat
        </button>

        <div className="sidebar-label">WORKSPACE</div>

        <button
          className={`nav-item ${activePage === 'chat' ? 'active' : ''}`}
          onClick={() => setActivePage('chat')}
        >
          ◈ &nbsp; Chat
        </button>

        <button
          className={`nav-item ${activePage === 'memory' ? 'active' : ''}`}
          onClick={() => setActivePage('memory')}
        >
          ◎ &nbsp; Memory
        </button>

        <button
          className={`nav-item ${activePage === 'history' ? 'active' : ''}`}
          onClick={() => setActivePage('history')}
        >
          ◷ &nbsp; History
        </button>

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

      {/* Main content */}
      <main className="main">

        <header className="topbar">
          <div className="breadcrumb">
            Workspace <span>/</span>{' '}
            {activePage === 'chat'
              ? 'Chat'
              : activePage === 'memory'
                ? 'Memory'
                : 'History'}
          </div>

          <div className="status">
            <span className="status-dot"></span>
            Local AI
          </div>
        </header>

        <section className="chat-area">

          {/* MEMORY PAGE */}
          {activePage === 'memory' && (
            <div className="memory-page">

              <h1>Your Memories</h1>

              <p>
                Things Memora has learned and remembered about you.
              </p>

              {memoryLoading ? (
                <p>Loading memories...</p>
              ) : savedMemories.length === 0 ? (
                <p>No memories found yet.</p>
              ) : (
                <div className="memory-list">

                  {savedMemories.map((item, index) => (
                    <div
                      className="memory-card"
                      key={item.id || index}
                    >
                      <p>
                        {typeof item === 'string'
                          ? item
                          : item.memory || 'Memory content unavailable'}
                      </p>
                    </div>
                  ))}

                </div>
              )}

            </div>
          )}

          {/* CHAT PAGE */}
          {activePage === 'chat' && (
            <>

              {messages.length === 0 ? (
                <div className="welcome">

                  <div className="welcome-icon">✳</div>

                  <p className="eyebrow">
                    YOUR PERSONAL AI ASSISTANT
                  </p>

                  <h1>
                    Think. Remember.<br />
                    <span>Grow with Memora.</span>
                  </h1>

                  <p className="welcome-description">
                    A little more personal. A little more intelligent.
                    An AI that remembers what matters to you.
                  </p>

                  <div className="suggestions">

                    <button
                      onClick={() => sendMessage('Introduce yourself')}
                    >
                      <span>✦</span>
                      Introduce yourself
                    </button>

                    <button
                      onClick={() =>
                        sendMessage('What can you remember about me?')
                      }
                    >
                      <span>◈</span>
                      Explore your memory
                    </button>

                    <button
                      onClick={() => sendMessage('Help me plan my day')}
                    >
                      <span>⌁</span>
                      Plan my day
                    </button>

                  </div>
                </div>
              ) : (
                <div className="messages">

                  {messages.map((item, index) => (
                    <div
                      className={`message ${item.role}`}
                      key={index}
                    >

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

                  <div ref={messagesEndRef} />

                </div>
              )}

              {/* Message composer */}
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

            </>
          )}

          {/* HISTORY PAGE */}
          {activePage === 'history' && (
            <div className="memory-page">
              <h1>Chat History</h1>
              <p>Chat history will be available here soon.</p>
            </div>
          )}

        </section>

      </main>

    </div>
  )
}

export default App
