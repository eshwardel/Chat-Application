import styles from './UserList.module.css';

function colorFor(name) {
  const colors = [
    '#7c6dfa', '#e879f9', '#34d399', '#60a5fa',
    '#f59e0b', '#f87171', '#a78bfa', '#38bdf8',
  ];
  let h = 0;
  for (let c of name) h = (h * 31 + c.charCodeAt(0)) % colors.length;
  return colors[h];
}

export default function UserList({ users, currentUser }) {
  if (!users.length) {
    return <p className={styles.empty}>No users online</p>;
  }

  return (
    <ul className={styles.list}>
      {users.map((u) => (
        <li key={u} className={styles.user}>
          <span className={styles.avatar} style={{ background: colorFor(u) }}>
            {u[0].toUpperCase()}
          </span>
          <span className={styles.name}>
            {u}
            {u === currentUser && <span className={styles.you}> (you)</span>}
          </span>
          <span className={styles.dot} />
        </li>
      ))}
    </ul>
  );
}
