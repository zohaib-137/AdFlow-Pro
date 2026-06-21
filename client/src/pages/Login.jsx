import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const DEMO = [
  { email: 'client@adflow.test', role: 'Client' },
  { email: 'mod@adflow.test', role: 'Moderator' },
  { email: 'admin@adflow.test', role: 'Admin' },
];

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('password123');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const user = await login(email, password);
      if (user.role === 'moderator') navigate('/moderator');
      else if (user.role === 'admin' || user.role === 'super_admin') navigate('/admin');
      else navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <section className="max-w-md mx-auto px-4 py-16">
      <h1 className="text-2xl font-bold">Sign in</h1>
      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <input
          type="email"
          required
          placeholder="Email"
          className="w-full border rounded-lg px-3 py-2"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <input
          type="password"
          required
          className="w-full border rounded-lg px-3 py-2"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {error && <p className="text-red-600 text-sm">{error}</p>}
        <button type="submit" className="w-full py-2 bg-brand-600 text-white rounded-lg font-medium">
          Login
        </button>
      </form>
      <p className="mt-4 text-sm text-slate-500">
        No account? <Link to="/register" className="text-brand-600">Register</Link>
      </p>
      <aside className="mt-8 p-4 bg-slate-100 rounded-lg text-sm">
        <p className="font-medium">Demo accounts (password: password123)</p>
        <ul className="mt-2 space-y-1">
          {DEMO.map((d) => (
            <li key={d.email}>
              <button type="button" className="text-brand-600 underline" onClick={() => setEmail(d.email)}>
                {d.email}
              </button>{' '}
              — {d.role}
            </li>
          ))}
        </ul>
      </aside>
    </section>
  );
}
