import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import styles from './LandingPage.module.css';

const DEFAULT_ROOMS = [
  { name: 'general', description: 'General discussion for everyone' },
  { name: 'tech', description: 'Programming, tools, and tech talk' },
  { name: 'random', description: 'Anything goes — off-topic chaos' },
  { name: 'design', description: 'UI, UX, and visual creativity' },
];

export default function LandingPage() {
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [customRoom, setCustomRoom] = useState('');
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('join'); // 'join' | 'create'
  const [error, setError] = useState('');

  useEffect(() => {
    const saved = localStorage.getItem('nexchat_username');
    if (saved) setUsername(saved);
    fetchRooms();
  }, []);

  async function fetchRooms() {
    try {
      const res = await axios.get('/api/rooms');
      const existing = res.data.map((r) => r.name);
      // Seed defaults if server has no rooms
      const all = [...res.data];
      if (res.data.length === 0) {
        setRooms(DEFAULT_ROOMS.map((r) => ({ ...r, _seed: true })));
      } else {
        setRooms(all);
      }
    } catch {
      setRooms(DEFAULT_ROOMS.map((r) => ({ ...r, _seed: true })));
    } finally {
      setLoading(false);
    }
  }

  function joinRoom(roomName) {
    const name = username.trim();
    if (!name) { setError('Enter a username first'); return; }
    if (name.length < 2) { setError('Username must be at least 2 chars'); return; }
    localStorage.setItem('nexchat_username', name);
    navigate(`/chat/${encodeURIComponent(roomName)}`);
  }

  async function createRoom() {
    const name = username.trim();
    const room = customRoom.trim().toLowerCase().replace(/\s+/g, '-');
    if (!name) { setError('Enter a username'); return; }
    if (!room) { setError('Enter a room name'); return; }
    if (room.length < 2) { setError('Room name too short'); return; }
    try {
      await axios.post('/api/rooms', { name: room, description: `Created by ${name}` });
    } catch { /* upsert is fine */ }
    localStorage.setItem('nexchat_username', name);
    navigate(`/chat/${encodeURIComponent(room)}`);
  }

  return (
    <div className={styles.page}>
      <div className={styles.bg}>
        <div className={styles.orb1} />
        <div className={styles.orb2} />
        <div className={styles.grid} />
      </div>

      <div className={styles.container}>
        {/* Header */}
        <header className={styles.header}>
          <div className={styles.logo}>
            <span className={styles.logoIcon}>⬡</span>
            <span className={styles.logoText}>NexChat</span>
          </div>
          <p className={styles.tagline}>Real-time messaging. No friction.</p>
        </header>

        {/* Identity */}
        <div className={styles.identityCard}>
          <label className={styles.label}>Your Username</label>
          <div className={styles.inputRow}>
            <span className={styles.inputIcon}>@</span>
            <input
              className={styles.input}
              placeholder="enter your handle..."
              value={username}
              onChange={(e) => { setUsername(e.target.value); setError(''); }}
              onKeyDown={(e) => e.key === 'Enter' && tab === 'create' && createRoom()}
              maxLength={24}
            />
          </div>
          {error && <p className={styles.error}>{error}</p>}
        </div>

        {/* Tabs */}
        <div className={styles.tabs}>
          <button
            className={`${styles.tab} ${tab === 'join' ? styles.tabActive : ''}`}
            onClick={() => setTab('join')}
          >
            Join a Room
          </button>
          <button
            className={`${styles.tab} ${tab === 'create' ? styles.tabActive : ''}`}
            onClick={() => setTab('create')}
          >
            Create Room
          </button>
        </div>

        {tab === 'join' ? (
          <div className={styles.roomGrid}>
            {loading ? (
              <div className={styles.loader}>
                <span className={styles.spinner} />
                Loading rooms…
              </div>
            ) : (
              rooms.slice(0, 8).map((room, i) => (
                <button
                  key={room.name}
                  className={styles.roomCard}
                  onClick={() => joinRoom(room.name)}
                  style={{ animationDelay: `${i * 60}ms` }}
                >
                  <div className={styles.roomTop}>
                    <span className={styles.roomHash}>#</span>
                    <span className={styles.roomName}>{room.name}</span>
                  </div>
                  <p className={styles.roomDesc}>{room.description || 'No description'}</p>
                  <span className={styles.roomJoin}>Join →</span>
                </button>
              ))
            )}
          </div>
        ) : (
          <div className={styles.createCard}>
            <label className={styles.label}>Room Name</label>
            <div className={styles.inputRow}>
              <span className={styles.inputIcon}>#</span>
              <input
                className={styles.input}
                placeholder="my-awesome-room"
                value={customRoom}
                onChange={(e) => { setCustomRoom(e.target.value); setError(''); }}
                onKeyDown={(e) => e.key === 'Enter' && createRoom()}
                maxLength={32}
              />
            </div>
            <button className={styles.createBtn} onClick={createRoom}>
              Create & Join
            </button>
          </div>
        )}

        <p className={styles.footer}>
          Built with MongoDB · Express · React · Node · Socket.io
        </p>
      </div>
    </div>
  );
}
