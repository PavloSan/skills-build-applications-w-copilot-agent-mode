import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type Suggestion = {
  title: string;
  focus: string;
  difficulty: string;
  minutes: number;
  reason: string;
};

export default function Workouts() {
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState('mona@example.com');

  const fetchSuggestions = (email: string) => {
    setLoading(true);
    setError(null);
    const encoded = encodeURIComponent(email);
    getJson<{ suggestions: Suggestion[] }>(`/api/workouts/suggestions/${encoded}`)
      .then((data) => {
        setSuggestions(data.suggestions);
        setLoading(false);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Failed to load suggestions');
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchSuggestions(userEmail);
  }, []);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    fetchSuggestions(userEmail);
  };

  if (loading && suggestions.length === 0) {
    return (
      <section className="card h-100">
        <div className="card-body">
          <h2 className="h4">Workout suggestions</h2>
          <p>Recommend workouts from activity patterns.</p>
          <p role="status">Loading...</p>
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="card h-100">
        <div className="card-body">
          <h2 className="h4">Workout suggestions</h2>
          <p>Recommend workouts from activity patterns.</p>
          <form onSubmit={handleSubmit} className="mb-3">
            <div className="mb-2">
              <label htmlFor="email" className="form-label">
                User email:
              </label>
              <input
                id="email"
                type="email"
                className="form-control"
                value={userEmail}
                onChange={(e) => setUserEmail(e.target.value)}
              />
            </div>
            <button type="submit" className="btn btn-primary">
              Get suggestions
            </button>
          </form>
          <div role="alert" className="alert alert-danger">
            Unable to load suggestions: {error}
          </div>
        </div>
      </section>
    );
  }

  if (suggestions.length === 0) {
    return (
      <section className="card h-100">
        <div className="card-body">
          <h2 className="h4">Workout suggestions</h2>
          <p>Recommend workouts from activity patterns.</p>
          <form onSubmit={handleSubmit} className="mb-3">
            <div className="mb-2">
              <label htmlFor="email" className="form-label">
                User email:
              </label>
              <input
                id="email"
                type="email"
                className="form-control"
                value={userEmail}
                onChange={(e) => setUserEmail(e.target.value)}
              />
            </div>
            <button type="submit" className="btn btn-primary">
              Get suggestions
            </button>
          </form>
          <p>No suggestions available for this user.</p>
        </div>
      </section>
    );
  }

  return (
    <section className="card h-100">
      <div className="card-body">
        <h2 className="h4">Workout suggestions</h2>
        <p>Recommend workouts from activity patterns.</p>
        <form onSubmit={handleSubmit} className="mb-3">
          <div className="mb-2">
            <label htmlFor="email" className="form-label">
              User email:
            </label>
            <input
              id="email"
              type="email"
              className="form-control"
              value={userEmail}
              onChange={(e) => setUserEmail(e.target.value)}
            />
          </div>
          <button type="submit" className="btn btn-primary">
            Get suggestions
          </button>
        </form>
        <ul className="list-unstyled">
          {suggestions.map((suggestion, idx) => (
            <li key={idx} className="mb-3 p-2 border-start ps-3">
              <strong>{suggestion.title}</strong> ({suggestion.focus})
              <br />
              <small>{suggestion.minutes} min | Difficulty: {suggestion.difficulty}</small>
              <br />
              <em>{suggestion.reason}</em>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
