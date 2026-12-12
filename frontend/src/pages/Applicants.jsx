import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { jobs as jobsApi, applications, ai } from '../services/api';

export default function Applicants() {
  const { jobId } = useParams();
  const [job, setJob] = useState(null);
  const [list, setList] = useState([]);
  const [err, setErr] = useState(null);
  const [files, setFiles] = useState([]);
  const [rankResult, setRankResult] = useState(null);
  const [rankErr, setRankErr] = useState(null);
  const [ranking, setRanking] = useState(false);

  useEffect(() => {
    jobsApi.get(jobId).then(setJob).catch(() => {});
    applications.forJob(jobId)
      .then(setList)
      .catch(e => {
        const msg = e.response?.data?.error;
        if (e.response?.status === 401 || e.response?.status === 403) {
          setErr(msg || 'Session expired or unauthorized. Please log in again as Recruiter/Admin.');
        } else {
          setErr(msg || 'Could not load applicants');
        }
      });
  }, [jobId]);

  const rankResumes = async (e) => {
    e.preventDefault();
    setRankErr(null);
    if (!files.length) {
      setRankErr('Select one or more resume files (PDF/DOCX/TXT) to rank.');
      return;
    }
    const fd = new FormData();
    fd.append('job_id', jobId);
    for (const f of files) fd.append('files', f);

    setRanking(true);
    try {
      const data = await ai.compareBatch(fd);
      setRankResult(data);
    } catch (ex) {
      setRankErr(ex.response?.data?.error || ex.response?.data?.detail || 'Resume ranking failed.');
    } finally {
      setRanking(false);
    }
  };

  return (
    <div className="container">
      <p><Link to="/jobs">← Back to jobs</Link></p>
      <h2>Applicants {job && <>· {job.title} <span className="muted">· {job.company}</span></>}</h2>
      {err && (
        <div className="card" style={{ borderColor: 'crimson' }}>
          <p style={{ color: 'crimson', marginTop: 0 }}>{err}</p>
          <Link to="/login" className="btn">Login again</Link>
        </div>
      )}
      {!err && list.length === 0 && <p className="muted">No one has applied yet.</p>}
      {list.map(a => (
        <div className="card" key={a.id}>
          <h3>{a.student?.fullName} <span className="muted">· {a.student?.email}</span></h3>
          <p>
            <span className="badge">{a.status}</span>
            <span className="muted" style={{ marginLeft: 8 }}>
              Applied: {new Date(a.appliedAt).toLocaleString()}
            </span>
          </p>
        </div>
      ))}

      <div className="card" style={{ marginTop: 28 }}>
        <h3>Multi-Resume Comparison &amp; Ranking</h3>
        <p className="muted">
          Upload candidate resumes to rank them against this job&apos;s DB skills and ATS quality.
        </p>
        <form onSubmit={rankResumes}>
          <input
            type="file"
            multiple
            accept=".pdf,.docx,.txt"
            onChange={(e) => setFiles(Array.from(e.target.files || []))}
          />
          {rankErr && <p style={{ color: 'crimson' }}>{rankErr}</p>}
          <button type="submit" disabled={ranking}>
            {ranking ? 'Ranking...' : 'Compare & Rank Resumes'}
          </button>
        </form>

        {rankResult && (
          <div style={{ marginTop: 18 }}>
            <div className="grid-2" style={{ marginBottom: 12 }}>
              {Object.entries(rankResult.comparison_highlights || {}).map(([k, v]) => (
                <div className="subcard" key={k}>
                  <div className="muted" style={{ textTransform: 'capitalize' }}>{k.replaceAll('_', ' ')}</div>
                  <strong>{v}</strong>
                </div>
              ))}
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table className="rank-table">
                <thead>
                  <tr>
                    <th>Rank</th>
                    <th>Candidate</th>
                    <th>Overall</th>
                    <th>JD Match</th>
                    <th>ATS</th>
                    <th>CGPA</th>
                    <th>Missing Skills</th>
                  </tr>
                </thead>
                <tbody>
                  {rankResult.rankings.map((r) => (
                    <tr key={`${r.rank}-${r.filename}`}>
                      <td><strong>#{r.rank}</strong></td>
                      <td>{r.candidate_name} <div className="muted">{r.filename}</div></td>
                      <td><span className="badge badge-ok">{r.overall_rank_score}%</span></td>
                      <td>{r.match_percentage}%</td>
                      <td>{r.ats_score}/100</td>
                      <td>{r.cgpa ?? '-'}</td>
                      <td>{r.missing_skills.join(', ') || 'None'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
