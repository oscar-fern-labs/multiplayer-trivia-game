import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../Layout/Layout';
import Button from '../UI/Button';
import Input from '../UI/Input';
import Card from '../UI/Card';
import { useAuth } from '../../contexts/AuthContext';
import { authAPI } from '../../services/api';

const Auth: React.FC = () => {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [formData, setFormData] = useState({
    username: '',
    password: '',
    email: '',
  });

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      if (isLogin) {
        const response = await authAPI.login({
          username: formData.username,
          password: formData.password,
        });
        
        if (response.success) {
          login(response.user, response.token);
          navigate('/');
        } else {
          setError('Login failed. Please check your credentials.');
        }
      } else {
        if (!formData.email) {
          setError('Email is required for registration.');
          setLoading(false);
          return;
        }

        const response = await authAPI.register({
          username: formData.username,
          password: formData.password,
          email: formData.email,
        });
        
        if (response.success) {
          login(response.user, response.token);
          navigate('/');
        } else {
          setError('Registration failed. Username may already exist.');
        }
      }
    } catch (err: any) {
      console.error('Auth error:', err);
      setError(
        err.response?.data?.message || 
        (isLogin ? 'Login failed. Please try again.' : 'Registration failed. Please try again.')
      );
    } finally {
      setLoading(false);
    }
  };

  const toggleMode = () => {
    setIsLogin(!isLogin);
    setError('');
    setFormData({ username: '', password: '', email: '' });
  };

  return (
    <Layout 
      title={isLogin ? 'Sign In' : 'Register'} 
      showBackButton 
      onBack={() => navigate('/')}
    >
      <Card>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-secondary-800 mb-2">
              {isLogin ? 'Welcome Back!' : 'Create Account'}
            </h2>
            <p className="text-secondary-600">
              {isLogin 
                ? 'Sign in to play multiplayer games' 
                : 'Join the trivia community'
              }
            </p>
          </div>

          <div className="space-y-4">
            <Input
              label="Username"
              name="username"
              type="text"
              value={formData.username}
              onChange={handleInputChange}
              required
              placeholder="Enter your username"
            />

            <Input
              label="Password"
              name="password"
              type="password"
              value={formData.password}
              onChange={handleInputChange}
              required
              placeholder="Enter your password"
            />

            {!isLogin && (
              <Input
                label="Email"
                name="email"
                type="email"
                value={formData.email}
                onChange={handleInputChange}
                required
                placeholder="Enter your email"
              />
            )}
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3">
              <p className="text-red-600 text-sm">{error}</p>
            </div>
          )}

          <Button
            type="submit"
            className="w-full"
            size="lg"
            loading={loading}
          >
            {isLogin ? 'Sign In' : 'Register'}
          </Button>

          <div className="text-center pt-4 border-t border-secondary-200">
            <p className="text-secondary-600 text-sm mb-3">
              {isLogin ? "Don't have an account?" : "Already have an account?"}
            </p>
            <Button
              type="button"
              variant="secondary"
              onClick={toggleMode}
              className="w-full"
            >
              {isLogin ? 'Create Account' : 'Sign In'}
            </Button>
          </div>
        </form>
      </Card>
    </Layout>
  );
};

export default Auth;
