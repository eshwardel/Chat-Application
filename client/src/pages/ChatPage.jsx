import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useSocket } from '../context/SocketContext';
import MessageBubble from '../components/MessageBubble';
import UserList from '../components/UserList';
import styles from './ChatPage.module.css';

export default function ChatPage() {
  const { room } = useParams();
  const navigate = useNavigate();
  const { socket, connected } = useSocket();

  const username = localStorage.getItem('nexchat_username') || 'Guest';

  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [typingUsers, setTypingUsers] = useState([]);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [joined, setJoined] = useState(false);

  const messagesEndRef = useRef(null);
  const typingTimerRef = useRef(null);
  const isTypingRef = useRef(false);

  // Scroll to bottom
  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  // Load history & join room
  useEffect(() => {
    if (!socket) return;

    async function init() {
      try {
        const res = await axios.get(`/api/messages/${encodeURIComponent(room)}`);
        setMessages(res.data);
      } catch {
        setMessages([]);
      }

      socket.emit('join_room', { room, username });
      setJoined(true);
    }

    init();

    return () => {
      if (socket) socket.emit('leave_room', { room, username });
    };
  }, [socket, room, username]);

  // Socket event listeners
  useEffect(() => {
    if (!socket) return;

    const onMessage = (msg) => {
      setMessages((prev) => [...prev, msg]);
    };

    const onUserJoined = ({ username: u, onlineUsers: ou }) => {
      setOnlineUsers(ou);
    };

    const onUserLeft = ({ username: u, onlineUsers: ou }) => {
      setOnlineUsers(ou);
    };

    const onTyping = ({ username: u, isTyping }) => {
      setTypingUsers((prev) =>
        isTyping ? [...new Set([...prev, u])] : prev.filter((x) => x !== u)
      );
    };

    socket.on('receive_message', onMessage);
    socket.on('user_joined', onUserJoined);
    socket.on('user_left', onUserLeft);
    socket.on('user_typing', onTyping);

    return () => {
      socket.off('receive_message', onMessage);
      socket.off('user_joined', onUserJoined);
      socket.off('user_left', onUserLeft);
      socket.off('user_typing', onTyping);
    };
  }, [socket]);

  function sendMessage() {
    const msg = input.trim();
    if (!msg || !socket) return;

    socket.emit('send_message', { room, username, message: msg });
    setInput('');

    // Stop typing
    if (isTypingRef.current) {
      socket.emit('typing', { room, username, isTyping: false });
      isTypingRef.current = false;
    }
  }

  function handleInputChange(e) {
    setInput(e.target.value);

    if (!socket) return;

    if (!isTypingRef.current) {
      isTypingRef.current = true;
      socket.emit('typing', { room, username, isTyping: true });
    }

    clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => {
      socket.emit('typing', { room, username, isTyping: false });
      isTypingRef.current = false;
    }, 1500);
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  }

  function leaveRoom() {
    navigate('/');
  }

  return (
    <div className={styles.layout}>
      {/* Sidebar */}
      <aside className={`${styles.sidebar} ${sidebarOpen ? styles.sidebarOpen : ''}`}>
        <div className={styles.sidebarHeader}>
          <div className={styles.roomInfo}>
            <span className={styles.roomHash}>#</span>
            <span className={styles.roomTitle}>{room}</span>
          </div>
          <button className={styles.leaveBtn} onClick={leaveRoom} title="Leave room">
            ←
          </button>
        </div>

        <div className={styles.sidebarSection}>
          <p className={styles.sectionLabel}>Online — {onlineUsers.length}</p>
          <UserList users={onlineUsers} currentUser={username} />
        </div>

        <div className={styles.selfInfo}>
          <span className={styles.selfDot} />
          <span className={styles.selfName}>@{username}</span>
        </div>
      </aside>

      {/* Main */}
      <main className={styles.main}>
        {/* Top bar */}
        <header className={styles.topbar}>
          <button
            className={styles.menuBtn}
            onClick={() => setSidebarOpen((v) => !v)}
          >
            ☰
          </button>

          <div className={styles.topbarTitle}>
            <span className={styles.topbarHash}>#</span>
            <span>{room}</span>
          </div>

          <div className={styles.connectionStatus}>
            <span className={`${styles.dot} ${connected ? styles.dotOnline : styles.dotOffline}`} />
            <span className={styles.statusText}>{connected ? 'Live' : 'Reconnecting…'}</span>
          </div>
        </header>

        {/* Messages */}
        <div className={styles.messages}>
          {messages.length === 0 && joined && (
            <div className={styles.emptyState}>
              <p className={styles.emptyIcon}>💬</p>
              <p className={styles.emptyTitle}>No messages yet</p>
              <p className={styles.emptyDesc}>Be the first to say something in #{room}</p>
            </div>
          )}

          {messages.map((msg, i) => (
            <MessageBubble
              key={msg._id || i}
              msg={msg}
              isOwn={msg.username === username}
              prevMsg={messages[i - 1]}
            />
          ))}

          {typingUsers.length > 0 && (
            <div className={styles.typingIndicator}>
              <span className={styles.typingDots}>
                <span /><span /><span />
              </span>
              <span className={styles.typingText}>
                {typingUsers.slice(0, 2).join(', ')}
                {typingUsers.length > 2 ? ` +${typingUsers.length - 2}` : ''}
                {' '}{typingUsers.length === 1 ? 'is' : 'are'} typing
              </span>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <div className={styles.inputArea}>
          <div className={styles.inputWrapper}>
            <textarea
              className={styles.textarea}
              placeholder={`Message #${room}…`}
              value={input}
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
              rows={1}
              maxLength={2000}
            />
            <button
              className={`${styles.sendBtn} ${input.trim() ? styles.sendBtnActive : ''}`}
              onClick={sendMessage}
              disabled={!input.trim()}
            >
              ↑
            </button>
          </div>
          <p className={styles.hint}>Enter to send · Shift+Enter for newline</p>
        </div>
      </main>

      {/* Sidebar overlay for mobile */}
      {sidebarOpen && (
        <div className={styles.overlay} onClick={() => setSidebarOpen(false)} />
      )}
    </div>
  );
}
