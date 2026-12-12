import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { ai, jobs as jobsApi } from '../services/api';
import RadarChart from '../components/RadarChart.jsx';

const SAMPLE_RESUME = `Priya Nair
priya.nair@c2c.io | +91 9876543210

Education
B.Tech Computer Science, CGPA: 8.4/10 (2022 - 2026)

Technical Skills
Java, Spring Boot, MySQL, REST API, React, Docker, Git

Experience
- Software Intern: Developed Spring Boot microservices and reduced API latency by 30%.

Projects
- Campus Placement Portal: Built REST APIs with Spring Boot and SQL serving 1,000+ users.
- Worked on website for college club.

Certifications
- AWS Cloud Practitioner`;

export default function ResumeAnalyzer() {
  const { jobId: paramJobId } = useParams();
  const [dbJobs, setDbJobs] = useState([]);
  const [selectedJobId, setSelectedJobId] = useState(paramJobId || '');
  const [customJd, setCustomJd] = useState('');
  const [targetRole, setTargetRole] = useState('');
  const [file, setFile] = useState(null);
  const [resumeText, setResumeText] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState(null);

  useEffect(() => {
    jobsApi.list()
      .then((list) => {
        setDbJobs(list || []);
        if (!paramJobId && list?.length) {
          setSelectedJobId(String(list[0].id));
        }
      })
      .catch(() => {
        ai.jobs()
          .then((d) => {
            const list = d.jobs || [];
            setDbJobs(list);
            if (!paramJobId && list.length) setSelectedJobId(String(list[0].id));
          })
          .catch(() => {});
      });
  }, [paramJobId]);

  useEffect(() => {
    if (paramJobId) setSelectedJobId(String(paramJobId));
  }, [paramJobId]);

  const selectedJob = dbJobs.find((j) => String(j.id) === String(selectedJobId));

  const submit = async (e) => {
    e.preventDefault();
    setErr(null);
    if (!file && !resumeText.trim()) {
      setErr('Please upload a resume (PDF/DOCX/TXT) or paste your resume text.');
      return;
    }

    const fd = new FormData();
    if (file) fd.append('file', file);
    if (resumeText.trim()) fd.append('resume_text', resumeText.trim());
    if (selectedJobId && selectedJobId !== 'custom') fd.append('job_id', selectedJobId);
    if (selectedJobId === 'custom' && customJd.trim()) fd.append('custom_jd', customJd.trim());
    if (targetRole) fd.append('target_role', targetRole);

    setLoading(true);
    try {
      const data = await ai.analyze(fd);
      setResult(data);
    } catch (ex) {
      setErr(ex.response?.data?.error || ex.response?.data?.detail || 'Could not analyze resume.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container">
      <h2>AI Resume Analyzer &amp; DB Job Matcher</h2>
      <p className="muted" style={{ marginBottom: 20 }}>
        Upload your resume and compare it directly against live job openings stored in the PlaceMe database.
      </p>

      <form className="card" onSubmit={submit}>
        <div className="grid-2">
          <div>
            <label className="muted">Select Job from PlaceMe DB</label>
            <select value={selectedJobId} onChange={(e) => setSelectedJobId(e.target.value)}>
              {dbJobs.map((j) => (
                <option key={j.id} value={j.id}>
                  #{j.id} · {j.title} — {j.company}
                </option>
              ))}
              <option value="custom">Custom Job Description…</option>
            </select>

            {selectedJob && (
              <div className="subcard">
                <strong>{selectedJob.title}</strong> · <span className="muted">{selectedJob.company}</span>
                <p style={{ margin: '6px 0' }}>{selectedJob.description}</p>
                <div>
                  {(selectedJob.skills || '').toString().split(',').filter(Boolean).map((s) => (
                    <span className="badge" key={s}>{s.trim()}</span>
                  ))}
                </div>
                <p className="muted" style={{ margin: '6px 0 0' }}>
                  Min CGPA: {selectedJob.minCgpa ?? selectedJob.min_cgpa ?? '-'} · CTC: ₹{selectedJob.ctcLakhs ?? selectedJob.ctc_lakhs ?? '-'}L
                </p>
              </div>
            )}

            {selectedJobId === 'custom' && (
              <textarea
                rows={4}
                placeholder="Paste custom job description or comma-separated skills..."
                value={customJd}
                onChange={(e) => setCustomJd(e.target.value)}
              />
            )}

            <label className="muted" style={{ display: 'block', marginTop: 12 }}>Target Role (Project Suggestions)</label>
            <select value={targetRole} onChange={(e) => setTargetRole(e.target.value)}>
              <option value="">Auto-detect from Job</option>
              <option>Backend Developer</option>
              <option>Frontend Developer</option>
              <option>Data Analyst</option>
              <option>ML Engineer</option>
            </select>
          </div>

          <div>
            <label className="muted">Upload Resume (PDF, DOCX, TXT)</label>
            <input type="file" accept=".pdf,.docx,.txt" onChange={(e) => setFile(e.target.files?.[0] || null)} />

            <div className="row" style={{ justifyContent: 'space-between', marginBottom: 6 }}>
              <label className="muted">Or Paste Resume Text</label>
              <button
                type="button"
                className="btn-secondary"
                style={{ padding: '4px 10px', fontSize: '0.8rem' }}
                onClick={() => setResumeText(SAMPLE_RESUME)}
              >
                Load sample resume
              </button>
            </div>
            <textarea
              rows={8}
              placeholder="Paste resume text if not uploading a file..."
              value={resumeText}
              onChange={(e) => setResumeText(e.target.value)}
            />
          </div>
        </div>

        {err && <p style={{ color: 'crimson' }}>{err}</p>}
        <button type="submit" disabled={loading}>
          {loading ? 'Analyzing...' : 'Analyze & Compare with DB Job'}
        </button>
      </form>

      {result && (
        <div style={{ marginTop: 24 }}>
          <div className="grid-3">
            <div className="card">
              <div className="muted">ATS Score</div>
              <h2 style={{ margin: '6px 0' }}>{result.ats_score.total_score}/100</h2>
              <span className="badge">{result.readiness_tier}</span>
            </div>

            <div className="card">
              <div className="muted">DB Job Match</div>
              <h2 style={{ margin: '6px 0' }}>
                {result.job_match ? `${result.job_match.match_percentage}%` : 'N/A'}
              </h2>
              <p className="muted" style={{ margin: 0 }}>
                {result.job_match?.cgpa_note || 'No job selected'}
              </p>
            </div>

            <div className="card">
              <div className="muted">Parsed Candidate</div>
              <h3 style={{ margin: '6px 0' }}>{result.parsed_resume.name}</h3>
              <p className="muted" style={{ margin: 0 }}>
                {result.parsed_resume.email || 'No email'} · {result.parsed_resume.phone || 'No phone'}
              </p>
              <p className="muted" style={{ margin: '4px 0 0' }}>
                CGPA: {result.parsed_resume.cgpa ?? '-'} · Words: {result.parsed_resume.word_count}
              </p>
            </div>
          </div>

          <div className="grid-2">
            <div className="card">
              <h3>Resume Strength Radar</h3>
              <RadarChart metrics={result.radar_metrics} />
            </div>

            <div className="card">
              <h3>ATS Score Breakdown</h3>
              {result.ats_score.criteria.map((c) => (
                <div key={c.name} style={{ marginBottom: 12 }}>
                  <div className="row" style={{ justifyContent: 'space-between', fontSize: '0.88rem' }}>
                    <strong>{c.name}</strong>
                    <span>{c.score}/{c.max_score}</span>
                  </div>
                  <div className="progress-track">
                    <div
                      className="progress-fill"
                      style={{ width: `${Math.round((100 * c.score) / c.max_score)}%` }}
                    />
                  </div>
                  <div className="muted" style={{ fontSize: '0.8rem' }}>{c.feedback}</div>
                </div>
              ))}
            </div>
          </div>

          {result.job_match && (
            <div className="card">
              <h3>
                Job Comparison: {result.job_match.job.title}{' '}
                <span className="muted">· {result.job_match.job.company} (source: {result.job_match.job.source})</span>
              </h3>
              <div className="grid-3">
                <div>
                  <strong>Matching Skills</strong>
                  <div style={{ marginTop: 6 }}>
                    {result.job_match.matching_skills.length
                      ? result.job_match.matching_skills.map((s) => <span className="badge badge-ok" key={s}>{s}</span>)
                      : <span className="muted">None</span>}
                  </div>
                </div>
                <div>
                  <strong>Missing Skills</strong>
                  <div style={{ marginTop: 6 }}>
                    {result.job_match.missing_skills.length
                      ? result.job_match.missing_skills.map((s) => <span className="badge badge-miss" key={s}>{s}</span>)
                      : <span className="muted">None</span>}
                  </div>
                </div>
                <div>
                  <strong>Important Keywords Absent</strong>
                  <div style={{ marginTop: 6 }}>
                    {result.job_match.absent_keywords.length
                      ? result.job_match.absent_keywords.map((s) => <span className="badge badge-warn" key={s}>{s}</span>)
                      : <span className="muted">None</span>}
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="grid-2">
            <div className="card">
              <h3>AI Resume Summary</h3>
              <p className="subcard">{result.generated_summary}</p>
              <h3 style={{ marginTop: 16 }}>Career Path Suggestions</h3>
              {result.career_paths.map((cp) => (
                <div key={cp.path} className="subcard" style={{ marginBottom: 8 }}>
                  <div className="row" style={{ justifyContent: 'space-between' }}>
                    <strong>{cp.path}</strong>
                    <span className="badge">{cp.fit_score}% fit</span>
                  </div>
                  {cp.next_skills_to_learn?.length > 0 && (
                    <div className="muted" style={{ fontSize: '0.82rem' }}>
                      Learn next: {cp.next_skills_to_learn.join(', ')}
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="card">
              <h3>Resume Improvement Suggestions</h3>
              {result.bullet_improvements.map((b, i) => (
                <div key={i} className="subcard" style={{ marginBottom: 10 }}>
                  <div style={{ color: '#b91c1c', textDecoration: 'line-through', fontSize: '0.86rem' }}>
                    {b.original}
                  </div>
                  <div style={{ color: '#15803d', fontWeight: 600, marginTop: 4 }}>
                    → {b.improved}
                  </div>
                  <div className="muted" style={{ fontSize: '0.8rem', marginTop: 2 }}>{b.reason}</div>
                </div>
              ))}

              <h3 style={{ marginTop: 16 }}>Skill Gap Action Plan</h3>
              {result.skill_gaps.map((g) => (
                <div key={g.skill} className="subcard" style={{ marginBottom: 8 }}>
                  <strong>{g.skill}</strong> <span className="badge badge-warn">{g.priority}</span>
                  <div className="muted" style={{ fontSize: '0.84rem', marginTop: 4 }}>{g.recommendation}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid-2">
            <div className="card">
              <h3>Recommended Projects</h3>
              {result.project_recommendations.map((p) => (
                <div key={p.title} className="subcard" style={{ marginBottom: 10 }}>
                  <strong>{p.title}</strong>
                  <div style={{ margin: '4px 0' }}>
                    {p.tech_stack.map((t) => <span className="badge" key={t}>{t}</span>)}
                  </div>
                  <div className="muted" style={{ fontSize: '0.85rem' }}>{p.impact_summary}</div>
                </div>
              ))}
            </div>

            <div className="card">
              <h3>Interview Question Generator</h3>
              <ul style={{ paddingLeft: 18, margin: 0 }}>
                {result.interview_questions.map((q, i) => (
                  <li key={i} style={{ marginBottom: 8 }}>{q}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="card">
            <h3>Parsed Resume Details</h3>
            <p><strong>Detected Skills:</strong> {result.parsed_resume.skills.join(', ') || 'None'}</p>
            <p><strong>Education:</strong> {result.parsed_resume.education.join(' | ') || 'Not detected'}</p>
            <p><strong>Certifications:</strong> {result.parsed_resume.certifications.join(' | ') || 'Not detected'}</p>
          </div>
        </div>
      )}
    </div>
  );
}
