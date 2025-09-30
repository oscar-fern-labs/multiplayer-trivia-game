import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../Layout/Layout';
import Button from '../UI/Button';
import Card from '../UI/Card';
import { useAuth } from '../../contexts/AuthContext';
import { lobbyAPI } from '../../services/api';

const CreateLobby: React.FC = () => {
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [scoreLimit, setScoreLimit] = useState(20);
  const [roundLimit, setRoundLimit] = useState(5);

  React.useEffect(() => {
    if (!isAuthenticated || !user) {
      navigate('/login');
    }
  }, [isAuthenticated, user, navigate]);

  if (!isAuthenticated || !user) {
    return null;
  }

  const createLobby = async () => {
    setLoading(true);
    setError('');

    try {
      const lobby = await lobbyAPI.create({ scoreLimit, roundLimit });
      navigate(`/lobby/${lobby.id}`);
    } catch (err: any) {
      console.error('Create lobby error:', err);
      setError(err.response?.data?.message || 'Failed to create lobby. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout 
      title="Create Lobby" 
      showBackButton 
      onBack={() => navigate('/')}
    >
      <div className="space-y-6">
        {/* Lobby Info */}
        <Card>
          <div className="text-center mb-6">
            <h2 className="text-2xl font-bold text-secondary-800 mb-2">
              Create New Lobby
            </h2>
            <p className="text-secondary-600">
              Set up your multiplayer game and share the code with friends
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-secondary-700 mb-2">
                Score Limit
              </label>
              <select
                value={scoreLimit}
                onChange={(e) => setScoreLimit(parseInt(e.target.value))}
                className="input-field"
              >
                <option value={15}>15 points</option>
                <option value={20}>20 points</option>
                <option value={25}>25 points</option>
                <option value={30}>30 points</option>
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-secondary-700 mb-2">
                Round Limit
              </label>
              <select
                value={roundLimit}
                onChange={(e) => setRoundLimit(parseInt(e.target.value))}
                className="input-field"
              >
                <option value={3}>3 rounds</option>
                <option value={5}>5 rounds</option>
                <option value={7}>7 rounds</option>
                <option value={10}>10 rounds</option>
              </select>
            </div>
          </div>

          {error && (
            <div className="mt-4 bg-red-50 border border-red-200 rounded-lg p-3">
              <p className="text-red-600 text-sm">{error}</p>
            </div>
          )}
        </Card>

        {/* Game Rules Reminder */}
        <Card>
          <h3 className="text-lg font-semibold mb-3 text-secondary-800">Quick Rules</h3>
          <ul className="text-sm text-secondary-600 space-y-1">
            <li>• 2-6 players can join your lobby</li>
            <li>• Players take turns creating prompts and guessing</li>
            <li>• First to reach score limit or complete all rounds wins</li>
            <li>• You'll get a 6-digit code to share with friends</li>
          </ul>
        </Card>

        {/* Create Button */}
        <Button
          onClick={createLobby}
          loading={loading}
          className="w-full"
          size="lg"
        >
          Create Lobby
        </Button>
      </div>
    </Layout>
  );
};

export default CreateLobby;
