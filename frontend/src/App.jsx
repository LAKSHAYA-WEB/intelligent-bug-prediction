import { useEffect, useState } from "react";
import { Navigate, Route, Routes, Link, useNavigate } from "react-router-dom";
import api from "./api";

function Protected({ children }) {
  return localStorage.getItem("predictivebug_token")
    ? children
    : <Navigate to="/login" replace />;
}

function AuthCard({ mode }) {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const register = mode === "register";

  async function submit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const endpoint = register ? "/auth/register" : "/auth/login";
      const payload = register
        ? form
        : { email: form.email, password: form.password };

      const response = await api.post(endpoint, payload);
      localStorage.setItem("predictivebug_token", response.data.access_token);
      localStorage.setItem("predictivebug_user", JSON.stringify(response.data.user));
      navigate("/dashboard");
    } catch (err) {
      setError(err.response?.data?.detail || "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="card auth-card">
        <div className="brand">PredictiveBug</div>
        <h1>{register ? "Create account" : "Welcome back"}</h1>
        <p className="muted">
          {register
            ? "Start your software defect prediction project."
            : "Sign in to your project workspace."}
        </p>

        <form onSubmit={submit}>
          {register && (
            <label>
              Name
              <input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
            </label>
          )}

          <label>
            Email
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
            />
          </label>

          <label>
            Password
            <input
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              required
              minLength={6}
            />
          </label>

          {error && <div className="error">{error}</div>}

          <button className="primary" disabled={loading}>
            {loading ? "Please wait..." : register ? "Register" : "Login"}
          </button>
        </form>

        <p className="switch">
          {register ? "Already have an account?" : "Don't have an account?"}{" "}
          <Link to={register ? "/login" : "/register"}>
            {register ? "Login" : "Register"}
          </Link>
        </p>
      </div>
    </div>
  );
}

function Dashboard() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("predictivebug_user") || "{}");
  const [projects, setProjects] = useState([]);
  const [form, setForm] = useState({
    name: "",
    description: "",
    repository_url: ""
  });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [validating, setValidating] = useState(null);
  const [details, setDetails] = useState(null);

  async function loadProjects() {
    try {
      const response = await api.get("/projects/");
      setProjects(response.data);
    } catch (err) {
      if (err.response?.status === 401) logout();
    }
  }

  useEffect(() => {
    loadProjects();
  }, []);

  function logout() {
    localStorage.removeItem("predictivebug_token");
    localStorage.removeItem("predictivebug_user");
    navigate("/login");
  }

  async function createProject(e) {
    e.preventDefault();
    setMessage("");
    setError("");

    try {
      await api.post("/projects/", form);
      setForm({ name: "", description: "", repository_url: "" });
      setMessage("Project created successfully.");
      loadProjects();
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to create project");
    }
  }

  async function validate(projectId) {
    setMessage("");
    setError("");
    setDetails(null);
    setValidating(projectId);

    try {
      const response = await api.post(`/github/validate/${projectId}`);
      setDetails(response.data.repository);
      setMessage("Repository is valid and connected.");
      loadProjects();
    } catch (err) {
      setError(err.response?.data?.detail || "Repository validation failed");
      loadProjects();
    } finally {
      setValidating(null);
    }
  }

  return (
    <div>
      <header className="topbar">
        <div className="brand">PredictiveBug</div>
        <div className="top-actions">
          <span>Hi, {user.name || "User"}</span>
          <button className="secondary" onClick={logout}>Logout</button>
        </div>
      </header>

      <main className="container">
        <section className="hero">
          <div>
            <p className="eyebrow">SPRINT 1 • FOUNDATION</p>
            <h1>Software Defect Risk Platform</h1>
            <p>
              Connect a GitHub repository now. Commit analysis and ML prediction
              will be added in future sprints.
            </p>
          </div>
          <div className="sprint-badge">Sprint 1</div>
        </section>

        <div className="grid">
          <section className="card">
            <h2>Create Project</h2>
            <form onSubmit={createProject}>
              <label>
                Project Name
                <input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="PredictiveBug"
                  required
                />
              </label>

              <label>
                Description
                <textarea
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="AI-based software defect risk and impact prediction"
                />
              </label>

              <label>
                GitHub Repository URL
                <input
                  type="url"
                  value={form.repository_url}
                  onChange={(e) => setForm({ ...form, repository_url: e.target.value })}
                  placeholder="https://github.com/username/repository"
                  required
                />
              </label>

              <button className="primary">Create Project</button>
            </form>
          </section>

          <section className="card">
            <h2>Sprint 1 Scope</h2>
            <div className="scope-item">✓ User Registration</div>
            <div className="scope-item">✓ User Login</div>
            <div className="scope-item">✓ Project Creation</div>
            <div className="scope-item">✓ GitHub Integration</div>
            <div className="scope-item">✓ Repository Validation</div>
            <div className="future">
              <strong>Next sprints:</strong>
              commit history, code metrics, ML prediction and impact propagation.
            </div>
          </section>
        </div>

        {message && <div className="success">{message}</div>}
        {error && <div className="error">{error}</div>}

        {details && (
          <section className="card repo-details">
            <h2>Repository Details</h2>
            <div className="details-grid">
              <div><span>Repository</span><strong>{details.full_name}</strong></div>
              <div><span>Language</span><strong>{details.language || "Not detected"}</strong></div>
              <div><span>Branch</span><strong>{details.default_branch}</strong></div>
              <div><span>Stars</span><strong>{details.stars}</strong></div>
              <div><span>Forks</span><strong>{details.forks}</strong></div>
              <div><span>Access</span><strong>{details.private ? "Private" : "Public"}</strong></div>
            </div>
          </section>
        )}

        <section className="card">
          <div className="section-title">
            <div>
              <h2>Your Projects</h2>
              <p className="muted">Projects created during Sprint 1.</p>
            </div>
            <span className="count">{projects.length}</span>
          </div>

          {projects.length === 0 ? (
            <p className="muted">No projects yet.</p>
          ) : (
            <div className="project-list">
              {projects.map((project) => (
                <div className="project-row" key={project.id}>
                  <div>
                    <h3>{project.name}</h3>
                    <p>{project.description || "No description"}</p>
                    <small>{project.repository_url}</small>
                  </div>
                  <div className="project-actions">
                    <span className={project.repository_valid ? "status valid" : "status pending"}>
                      {project.repository_valid ? "✓ Valid" : "Not validated"}
                    </span>
                    <button
                      className="secondary"
                      onClick={() => validate(project.id)}
                      disabled={validating === project.id}
                    >
                      {validating === project.id ? "Checking..." : "Validate Repository"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

function App() {
  return (
    <Routes>
      <Route path="/register" element={<AuthCard mode="register" />} />
      <Route path="/login" element={<AuthCard mode="login" />} />
      <Route
        path="/dashboard"
        element={
          <Protected>
            <Dashboard />
          </Protected>
        }
      />
      <Route
        path="/"
        element={
          localStorage.getItem("predictivebug_token")
            ? <Navigate to="/dashboard" replace />
            : <Navigate to="/login" replace />
        }
      />
    </Routes>
  );
}

export default App;
