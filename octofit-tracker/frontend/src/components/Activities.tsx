import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type Activity = {
  _id: string;
  user: string;
  team: string;
  type: string;
  minutes: number;
  points: number;
  occurredAt: string;
};

type ApiResponse = {
  activities: Activity[];
};

export default function Activities() {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getJson<ApiResponse>('/api/activities')
      .then((data) => {
        setActivities(data.activities);
        setError(null);
      })
      .catch((err) => {
        setError(err.message);
        setActivities([]);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <section className="card h-100">
      <div className="card-body">
        <h2 className="h4">Activities</h2>
        <p>Track student activity minutes and points.</p>
        
        {loading && <p role="status">Loading activities...</p>}
        
        {error && <div role="alert" className="alert alert-danger">Unable to load activities: {error}</div>}
        
        {!loading && !error && activities.length === 0 && (
          <p>No activities found. Create one to get started!</p>
        )}
        
        {!loading && !error && activities.length > 0 && (
          <div className="table-responsive">
            <table className="table table-hover">
              <thead>
                <tr>
                  <th>Type</th>
                  <th>Minutes</th>
                  <th>Points</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {activities.map((activity) => (
                  <tr key={activity._id}>
                    <td className="text-capitalize">{activity.type}</td>
                    <td>{activity.minutes}</td>
                    <td>{activity.points}</td>
                    <td>{new Date(activity.occurredAt).toLocaleDateString()}</td>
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
