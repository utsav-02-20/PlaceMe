import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { jobs as jobsApi, applications } from '../services/api';

export default function Jobs() {
  const [list, setList] = useState([]);
  const [filter, setFilter] = useState('');
  const [msg, setMsg] = useState(null);
  const token = localStorage.getItem('token');
  const role = localStorage.getItem('role');

  useEffect(() => { jobsApi.list().then(setList); }, []);

  const apply = async (id) => {
    try {
      await applications.apply(id);
      setMsg('Applied!');
    } catch (e) {
      setMsg(e.response?.data?.error || 'Could not apply');
    }
  };

  const visible = list.filter(j =>
    (j.title + j.company + (j.skills || '')).toLowerCase().includes(filter.toLowerCase()));

  return (
    <div className="container">
      <h2>Open positions</h2>
      <input placeholder="Search by title, company, skill…"
             value={filter} onChange={e => setFilter(e.target.value)} />
      {msg && <p>{msg}</p>}
      {visible.map(j => (
        <div className="card" key={j.id}>
          <h3>{j.title} <span className="muted">· {j.company}</span></h3>
          <p>{j.description}</p>
          <p>
            {(j.skills || '').split(',').filter(Boolean).map(s =>
              <span className="badge" key={s}>{s.trim()}</span>)}
          </p>
          <p className="muted">
            Min CGPA: {j.minCgpa ?? '-'} · CTC: ₹{j.ctcLakhs ?? '-'}L
          </p>
          <div className="row" style={{ flexWrap: 'wrap' }}>
            {token && role === 'STUDENT' && (
              <button onClick={() => apply(j.id)}>Apply</button>
            )}
            <Link to={`/analyzer/${j.id}`} className="btn btn-secondary">
              Analyze Resume
            </Link>
            {token && (role === 'RECRUITER' || role === 'ADMIN') && (
              <Link to={`/jobs/${j.id}/applicants`} className="btn">
                View applicants
              </Link>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
