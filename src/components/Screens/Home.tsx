import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../Layout/Layout';
import Button from '../UI/Button';
import Card from '../UI/Card';
import { useAuth } from '../../contexts/AuthContext';

const Home: React.FC = () => {
  const navigate = useNavigate();
  const { isAuthenticated, user, logout } = useAuth();
  const [showRules, setShowRules] = useState(false);

  if (showRules) {
    return (
      <Layout title="Game Rules" showBackButton onBack={() => setShowRules(false)}>
        <div className="space-y-6">
          <Card>
            <h2 className="text-lg font-semibold mb-4 text-secondary-800">How to Play</h2>
            <div className="space-y-4 text-secondary-600">
              <div>
                <h3 className="font-medium text-secondary-800 mb-2">Game Setup</h3>
                <p className="text-sm">
                  Choose between Hotseat (local) or Multiplayer (online) mode. 
                  Games need 2-6 players and you can set score limit (default: 20) and round limit (default: 5).
                </p>
              </div>
              
              <div>
                <h3 className="font-medium text-secondary-800 mb-2">Round Structure</h3>
                <p className="text-sm mb-2">Each round has two phases:</p>
                <ul className="text-sm space-y-1 ml-4">
                  <li>• <strong>Prompting:</strong> Lowest-scoring player submits a prompt asking for top 5 items</li>
                  <li>• <strong>Guessing:</strong> Players guess answers in zig-zag order</li>
                </ul>
              </div>

              <div>
                <h3 className="font-medium text-secondary-800 mb-2">Scoring</h3>
                <p className="text-sm mb-2">Points per correct guess:</p>
                <ul className="text-sm space-y-1 ml-4">
                  <li>• Top answer: 5 points</li>
                  <li>• 2nd place: 4 points</li>
                  <li>• 3rd place: 3 points</li>
                  <li>• 4th place: 2 points</li>
                  <li>• 5th place: 1 point</li>
                </ul>
                <p className="text-sm mt-2">Maximum 9 points per player per round.</p>
              </div>

              <div>
                <h3 className="font-medium text-secondary-800 mb-2">Winning</h3>
                <p className="text-sm">
                  Game ends when a player reaches the score limit or when all rounds are complete.
                </p>
              </div>
            </div>
          </Card>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-8">
        {/* Title */}
        <div className="text-center">
          <h1 className="text-4xl font-bold text-primary-600 mb-2">
            Trivia Master
          </h1>
          <p className="text-secondary-600">
            LLM-powered multiplayer trivia game
          </p>
        </div>

        {/* User Info */}
        {isAuthenticated && user && (
          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-secondary-600">Logged in as</p>
                <p className="font-medium text-secondary-800">{user.username}</p>
              </div>
              <Button variant="secondary" size="sm" onClick={logout}>
                Logout
              </Button>
            </div>
          </Card>
        )}

        {/* Game Mode Buttons */}
        <div className="space-y-4">
          <Button
            onClick={() => navigate('/hotseat-setup')}
            className="w-full"
            size="lg"
          >
            🏠 Start Hotseat Game
          </Button>

          {isAuthenticated ? (
            <>
              <Button
                onClick={() => navigate('/create-lobby')}
                className="w-full"
                size="lg"
              >
                🌐 Create Lobby
              </Button>

              <Button
                onClick={() => navigate('/join-lobby')}
                variant="secondary"
                className="w-full"
                size="lg"
              >
                🔗 Join Lobby
              </Button>
            </>
          ) : (
            <div className="space-y-3">
              <p className="text-center text-sm text-secondary-600">
                Sign in to play multiplayer games
              </p>
              <Button
                onClick={() => navigate('/login')}
                variant="secondary"
                className="w-full"
                size="lg"
              >
                🔐 Sign In / Register
              </Button>
            </div>
          )}
        </div>

        {/* Rules Button */}
        <div className="pt-4 border-t border-secondary-200">
          <Button
            onClick={() => setShowRules(true)}
            variant="secondary"
            className="w-full"
          >
            📖 View Rules
          </Button>
        </div>
      </div>
    </Layout>
  );
};

export default Home;
