import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type LeaderboardEntry = {
  teamName: string;
  totalPoints: number;
  rank: number;
};

type ApiResponse = {
  leaderboard: LeaderboardEntry[];
};

export default function Leaderboard() {
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getJson<ApiResponse>('/api/leaderboard')
      .then((data) => {
        setLeaderboard(data.leaderboard);
        setError(null);
      })
      .catch((err) => {
        setError(err.message);
        setLeaderboard([]);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <section className="card h-100">
      <div className="card-body">
        <h2 className="h4">Leaderboard</h2>
        <p>Compare team point totals.</p>
        
        {loading && <p role="status">Loading leaderboard...</p>}
        
        {error && <div role="alert" className="alert alert-danger">Unable to load leaderboard: {error}</div>}
        
        {!loading && !error && leaderboard.length === 0 && (
          <p>No leaderboard rankings yet. Teams need activities to appear here!</p>
        )}
        
        {!loading && !error && leaderboard.length > 0 && (
          <div className="table-responsive">
            <table className="table table-hover">
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Team</th>
                  <th>Total Points</th>
                </tr>
              </thead>
              <tbody>
                {leaderboard.map((entry) => (
                  <tr key={entry.rank}>
                    <td><strong>#{entry.rank}</strong></td>
                    <td>{entry.teamName}</td>
                    <td>{entry.totalPoints}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
