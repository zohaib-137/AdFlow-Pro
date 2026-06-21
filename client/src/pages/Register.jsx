import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', displayName: '' });
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await register(form);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <section className="max-w-md mx-auto px-4 py-16">
      <h1 className="text-2xl font-bold">Create account</h1>
      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        {['name', 'displayName', 'email', 'password'].map((field) => (
          <input
            key={field}
            type={field === 'password' ? 'password' : field === 'email' ? 'email' : 'text'}
            required={field !== 'displayName'}
            placeholder={field}
            className="w-full border rounded-lg px-3 py-2 capitalize"
            value={form[field]}
            onChange={(e) => setForm({ ...form, [field]: e.target.value })}
          />
        ))}
        {error && <p className="text-red-600 text-sm">{error}</p>}
        <button type="submit" className="w-full py-2 bg-brand-600 text-white rounded-lg font-medium">
          Register
        </button>
      </form>
      <p className="mt-4 text-sm">
        <Link to="/login">Back to login</Link>
      </p>
    </section>
  );
}
