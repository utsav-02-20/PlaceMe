import { useEffect, useState } from 'react';
import { ai } from '../services/api';
import RadarChart from '../components/RadarChart.jsx';

const DEFAULT_COMPANIES = ['Amazon', 'Microsoft', 'TCS', 'Infosys', 'ZS Associates', 'Deloitte'];

export default function PlacementReadiness() {
  const [companies, setCompanies] = useState(DEFAULT_COMPANIES);
  const [company, setCompany] = useState('Infosys');
  const [file, setFile] = useState(null);
  const [resumeText, setResumeText] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState(null);

  useEffect(() => {
    ai.companies()
      .then((d) => {
        if (d.companies?.length) {
          setCompanies(d.companies);
          setCompany(d.companies[0]);
        }
      })
      .catch(() => {});
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    setErr(null);
    if (!file && !resumeText.trim()) {
      setErr('Upload a resume or paste resume text.');
      return;
    }
    const fd = new FormData();
    fd.append('company', company);
    if (file) fd.append('file', file);
    if (resumeText.trim()) fd.append('resume_text', resumeText.trim());

    setLoading(true);
    try {
      const data = await ai.readiness(fd);
      setResult(data);
    } catch (ex) {
      setErr(ex.response?.data?.error || ex.response?.data?.detail || 'Readiness analysis failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container">
      <h2>Placement Readiness Analyzer</h2>
      <p className="muted" style={{ marginBottom: 20 }}>
        Pick your target company to check readiness %, skill gaps, missing projects, and a 4-week prep roadmap.
      </p>

      <form className="card" onSubmit={submit}>
        <div className="grid-2">
          <div>
            <label className="muted">Target Company</label>
            <select value={company} onChange={(e) => setCompany(e.target.value)}>
              {companies.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>

            <label className="muted">Upload Resume (PDF, DOCX, TXT)</label>
            <input type="file" accept=".pdf,.docx,.txt" onChange={(e) => setFile(e.target.files?.[0] || null)} />
          </div>

          <div>
            <label className="muted">Or Paste Resume Text</label>
            <textarea
              rows={6}
              placeholder="Paste resume text..."
              value={resumeText}
              onChange={(e) => setResumeText(e.target.value)}
            />
          </div>
        </div>
        {err && <p style={{ color: 'crimson' }}>{err}</p>}
        <button type="submit" disabled={loading}>
          {loading ? 'Evaluating...' : 'Check Placement Readiness'}
        </button>
      </form>

      {result && (
        <div style={{ marginTop: 24 }}>
          <div className="grid-3">
            <div className="card">
              <div className="muted">Estimated Readiness ({result.company})</div>
              <h2 style={{ margin: '6px 0' }}>{result.estimated_readiness_percentage}%</h2>
              <span className="badge">{result.readiness_tier}</span>
            </div>
            <div className="card">
              <div className="muted">ATS Score</div>
              <h2 style={{ margin: '6px 0' }}>{result.ats_score}/100</h2>
              <div className="muted">Candidate: {result.parsed_resume.name}</div>
            </div>
            <div className="card">
              <div className="muted">Live DB Jobs Matched</div>
              <h2 style={{ margin: '6px 0' }}>{result.matched_db_jobs.length}</h2>
              <div className="muted">
                {result.matched_db_jobs.map((j) => j.title).join(', ') || 'Company profile rubric'}
              </div>
            </div>
          </div>

          <div className="grid-2">
            <div className="card">
              <h3>Resume Strength Radar</h3>
              <RadarChart metrics={result.radar_metrics} />
            </div>

            <div className="card">
              <h3>Skill Gap ({result.company})</h3>
              <div style={{ marginBottom: 10 }}>
                <strong>Matching:</strong>{' '}
                {result.matching_skills.map((s) => <span className="badge badge-ok" key={s}>{s}</span>)}
              </div>
              {result.skill_gap.length === 0 ? (
                <p className="muted">No major skill gaps detected!</p>
              ) : (
                result.skill_gap.map((g) => (
                  <div key={g.skill} className="subcard" style={{ marginBottom: 8 }}>
                    <strong>{g.skill}</strong> <span className="badge badge-miss">{g.priority}</span>
                    <div className="muted" style={{ fontSize: '0.84rem', marginTop: 4 }}>{g.recommendation}</div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="card">
            <h3>4-Week Interview Preparation Roadmap</h3>
            <div className="grid-2">
              {result.interview_roadmap.map((w) => (
                <div key={w.week} className="subcard">
                  <strong>{w.week}: {w.focus}</strong>
                  <ul style={{ paddingLeft: 18, margin: '8px 0 0' }}>
                    {w.tasks.map((t, i) => <li key={i}>{t}</li>)}
                  </ul>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <h3>Recommended Projects for {result.company}</h3>
            <div className="grid-2">
              {result.missing_projects.map((p) => (
                <div key={p.title} className="subcard">
                  <strong>{p.title}</strong>
                  <div style={{ margin: '6px 0' }}>
                    {p.tech_stack.map((t) => <span className="badge" key={t}>{t}</span>)}
                  </div>
                  <div className="muted" style={{ fontSize: '0.85rem' }}>{p.impact_summary}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
