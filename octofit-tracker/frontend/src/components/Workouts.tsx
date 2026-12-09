import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type Workout = {
  _id?: string;
  title: string;
  focus: string;
  minutes: number;
  difficulty: string;
  reason: string;
};

type ApiResponse = {
  suggestions: Workout[];
};

export default function Workouts() {
  const [userEmail, setUserEmail] = useState('mona@example.com');
  const [suggestions, setSuggestions] = useState<Workout[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    const encodedEmail = encodeURIComponent(userEmail);
    getJson<ApiResponse>(`/api/workouts/suggestions/${encodedEmail}`)
      .then((data) => {
        setSuggestions(data.suggestions);
        setError(null);
      })
      .catch((err) => {
        setError(err.message);
        setSuggestions([]);
      })
      .finally(() => setLoading(false));
  }, [userEmail]);

  return (
    <section className="card h-100">
      <div className="card-body">
        <h2 className="h4">Workout suggestions</h2>
        <p>Recommend workouts from activity patterns.</p>
        
        <div className="mb-3">
          <label htmlFor="userEmail" className="form-label">Select user email:</label>
          <input
            id="userEmail"
            type="email"
            className="form-control"
            value={userEmail}
            onChange={(e) => setUserEmail(e.target.value)}
            placeholder="user@example.com"
          />
        </div>
        
        {loading && <p role="status">Loading suggestions...</p>}
        
        {error && <div role="alert" className="alert alert-danger">Unable to load suggestions: {error}</div>}
        
        {!loading && !error && suggestions.length === 0 && (
          <p>No workout suggestions available for this user.</p>
        )}
        
        {!loading && !error && suggestions.length > 0 && (
          <div className="row g-3">
            {suggestions.map((workout, index) => (
              <div key={index} className="col-md-6">
                <div className="card">
                  <div className="card-body">
                    <h3 className="card-title">{workout.title}</h3>
                    <p className="card-text">
                      <strong>Focus:</strong> {workout.focus}<br />
                      <strong>Duration:</strong> {workout.minutes} min<br />
                      <strong>Difficulty:</strong> {workout.difficulty}
                    </p>
                    <p className="text-muted small">{workout.reason}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
