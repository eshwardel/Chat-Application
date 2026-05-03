import styles from './MessageBubble.module.css';

function formatTime(ts) {
  return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function getInitial(name) {
  return (name || '?')[0].toUpperCase();
}

function colorFor(name) {
  const colors = [
    '#7c6dfa', '#e879f9', '#34d399', '#60a5fa',
    '#f59e0b', '#f87171', '#a78bfa', '#38bdf8',
  ];
  let h = 0;
  for (let c of name) h = (h * 31 + c.charCodeAt(0)) % colors.length;
  return colors[h];
}

export default function MessageBubble({ msg, isOwn, prevMsg }) {
  if (msg.type === 'system') {
    return (
      <div className={styles.system}>
        <span>{msg.message}</span>
      </div>
    );
  }

  const showAvatar = !prevMsg || prevMsg.username !== msg.username || prevMsg.type === 'system';
  const showName = showAvatar;
  const color = colorFor(msg.username);

  return (
    <div className={`${styles.bubble} ${isOwn ? styles.own : ''} ${!showAvatar ? styles.continued : ''}`}>
      {!isOwn && (
        <div className={styles.avatar} style={{ background: color, visibility: showAvatar ? 'visible' : 'hidden' }}>
          {getInitial(msg.username)}
        </div>
      )}

      <div className={styles.content}>
        {showName && !isOwn && (
          <div className={styles.meta}>
            <span className={styles.name} style={{ color }}>{msg.username}</span>
            <span className={styles.time}>{formatTime(msg.timestamp)}</span>
          </div>
        )}
        <div className={`${styles.text} ${isOwn ? styles.textOwn : styles.textOther}`}>
          {msg.message}
        </div>
        {(!showName || isOwn) && (
          <span className={`${styles.timeSmall} ${isOwn ? styles.timeRight : ''}`}>
            {formatTime(msg.timestamp)}
          </span>
        )}
      </div>

      {isOwn && (
        <div className={styles.avatar} style={{ background: color, visibility: showAvatar ? 'visible' : 'hidden' }}>
          {getInitial(msg.username)}
        </div>
      )}
    </div>
  );
}
