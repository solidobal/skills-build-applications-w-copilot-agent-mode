import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type Team = {
  _id: string;
  name: string;
  mascot: string;
  members: string[];
};

type ApiResponse = {
  teams: Team[];
};

export default function Teams() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getJson<ApiResponse>('/api/teams')
      .then((data) => {
        setTeams(data.teams);
        setError(null);
      })
      .catch((err) => {
        setError(err.message);
        setTeams([]);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <section className="card h-100">
      <div className="card-body">
        <h2 className="h4">Teams</h2>
        <p>Manage teams and members.</p>
        
        {loading && <p role="status">Loading teams...</p>}
        
        {error && <div role="alert" className="alert alert-danger">Unable to load teams: {error}</div>}
        
        {!loading && !error && teams.length === 0 && (
          <p>No teams found. Create one to get started!</p>
        )}
        
        {!loading && !error && teams.length > 0 && (
          <div className="row g-3">
            {teams.map((team) => (
              <div key={team._id} className="col-md-6">
                <div className="card">
                  <div className="card-body">
                    <h3 className="card-title">{team.name}</h3>
                    <p className="card-text">Mascot: {team.mascot}</p>
                    <div>
                      <strong>Members ({team.members.length}):</strong>
                      {team.members.length > 0 ? (
                        <ul className="mb-0">
                          {team.members.map((member, index) => (
                            <li key={index}>{member}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-muted">No members yet</p>
                      )}
                    </div>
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
