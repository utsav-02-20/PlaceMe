import { Link } from 'react-router-dom';

export default function Home() {
  return (
    <div className="container">
      <div className="card" style={{ textAlign: 'center', padding: 40 }}>
        <img src="/seal.svg" alt="" height="80" />
        <h1>PlaceMe</h1>
        <p className="muted">Campus 2 Corporate · Training Placement Portal</p>
        <p>Browse open roles, apply with a click, and track your journey from campus to corporate.</p>
        <div className="row" style={{ justifyContent: 'center', marginTop: 14, flexWrap: 'wrap' }}>
          <Link to="/jobs" className="btn">
            View jobs
          </Link>
          <Link to="/analyzer" className="btn btn-secondary">
            AI Resume Analyzer
          </Link>
          <Link to="/readiness" className="btn btn-secondary">
            Placement Readiness
          </Link>
        </div>
      </div>
    </div>
  );
}
