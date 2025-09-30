import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../Layout/Layout';
import Button from '../UI/Button';
import Input from '../UI/Input';
import Card from '../UI/Card';
import { useAuth } from '../../contexts/AuthContext';
import { lobbyAPI } from '../../services/api';

const JoinLobby: React.FC = () => {
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();
  const [lobbyCode, setLobbyCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  React.useEffect(() => {
    if (!isAuthenticated || !user) {
      navigate('/login');
    }
  }, [isAuthenticated, user, navigate]);

  if (!isAuthenticated || !user) {
    return null;
  }

  const joinLobby = async () => {
    if (!lobbyCode.trim()) {
      setError('Please enter a lobby code.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const lobby = await lobbyAPI.join({ code: lobbyCode.trim().toUpperCase() });
      navigate(`/lobby/${lobby.id}`);
    } catch (err: any) {
      console.error('Join lobby error:', err);
      const message = err.response?.data?.message || 'Failed to join lobby.';
      if (message.includes('not found')) {
        setError('Lobby not found. Please check the code and try again.');
      } else if (message.includes('full')) {
        setError('This lobby is full. Maximum 6 players allowed.');
      } else if (message.includes('progress') || message.includes('completed')) {
        setError('This lobby has already started or finished.');
      } else {
        setError(message);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (value.length <= 6) {
      setLobbyCode(value);
      setError('');
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      joinLobby();
    }
  };

  return (
    <Layout 
      title="Join Lobby" 
      showBackButton 
      onBack={() => navigate('/')}
    >
      <div className="space-y-6">
        {/* Join Form */}
        <Card>
          <div className="text-center mb-6">
            <h2 className="text-2xl font-bold text-secondary-800 mb-2">
              Join Lobby
            </h2>
            <p className="text-secondary-600">
              Enter the 6-digit code shared by the lobby creator
            </p>
          </div>

          <div className="space-y-6">
            <div>
              <Input
                label="Lobby Code"
                value={lobbyCode}
                onChange={handleInputChange}
                onKeyPress={handleKeyPress}
                placeholder="ABC123"
                className="text-center text-2xl font-mono tracking-widest"
                maxLength={6}
              />
              <p className="text-xs text-secondary-500 mt-2 text-center">
                Code is case-insensitive and 6 characters long
              </p>
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                <p className="text-red-600 text-sm">{error}</p>
              </div>
            )}

            <Button
              onClick={joinLobby}
              loading={loading}
              disabled={lobbyCode.length !== 6}
              className="w-full"
              size="lg"
            >
              {lobbyCode.length !== 6 
                ? 'Enter 6-character code' 
                : `Join Lobby ${lobbyCode}`
              }
            </Button>
          </div>
        </Card>

        {/* Help */}
        <Card>
          <h3 className="text-lg font-semibold mb-3 text-secondary-800">Need Help?</h3>
          <div className="text-sm text-secondary-600 space-y-2">
            <p>• Ask the lobby creator to share the 6-digit code</p>
            <p>• Make sure the lobby hasn't started yet</p>
            <p>• Maximum 6 players per lobby</p>
            <p>• Codes expire if the lobby is deleted</p>
          </div>
        </Card>
      </div>
    </Layout>
  );
};

export default JoinLobby;
