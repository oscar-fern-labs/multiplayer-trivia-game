import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../Layout/Layout';
import Button from '../UI/Button';
import Input from '../UI/Input';
import Card from '../UI/Card';
import { useGame } from '../../contexts/GameContext';
import { Player, PLAYER_COLORS } from '../../types';

const HotseatSetup: React.FC = () => {
  const navigate = useNavigate();
  const { initializeGame } = useGame();
  const [players, setPlayers] = useState<Player[]>([]);
  const [newPlayerName, setNewPlayerName] = useState('');
  const [scoreLimit, setScoreLimit] = useState(20);
  const [roundLimit, setRoundLimit] = useState(5);

  const addPlayer = () => {
    if (newPlayerName.trim() && players.length < 6) {
      const newPlayer: Player = {
        id: `player_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        name: newPlayerName.trim(),
        color: PLAYER_COLORS[players.length % PLAYER_COLORS.length],
        score: 0,
        isLocalPlayer: true,
      };
      
      setPlayers([...players, newPlayer]);
      setNewPlayerName('');
    }
  };

  const removePlayer = (playerId: string) => {
    setPlayers(players.filter(p => p.id !== playerId));
  };

  const startGame = () => {
    if (players.length >= 2) {
      initializeGame('hotseat', players, scoreLimit, roundLimit);
      navigate('/game');
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      addPlayer();
    }
  };

  return (
    <Layout 
      title="Hotseat Setup" 
      showBackButton 
      onBack={() => navigate('/')}
    >
      <div className="space-y-6">
        {/* Add Player */}
        <Card>
          <h2 className="text-lg font-semibold mb-4 text-secondary-800">
            Add Players ({players.length}/6)
          </h2>
          <div className="flex space-x-3">
            <Input
              value={newPlayerName}
              onChange={(e) => setNewPlayerName(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Enter player name"
              className="flex-1"
              disabled={players.length >= 6}
            />
            <Button
              onClick={addPlayer}
              disabled={!newPlayerName.trim() || players.length >= 6}
              className="whitespace-nowrap"
            >
              Add
            </Button>
          </div>
        </Card>

        {/* Players List */}
        {players.length > 0 && (
          <Card>
            <h3 className="text-lg font-semibold mb-4 text-secondary-800">Players</h3>
            <div className="space-y-3">
              {players.map((player, index) => (
                <div
                  key={player.id}
                  className="flex items-center justify-between p-3 bg-secondary-50 rounded-lg"
                >
                  <div className="flex items-center space-x-3">
                    <div
                      className="w-6 h-6 rounded-full"
                      style={{ backgroundColor: player.color }}
                    />
                    <span className="font-medium text-secondary-800">
                      {player.name}
                    </span>
                  </div>
                  <Button
                    onClick={() => removePlayer(player.id)}
                    variant="danger"
                    size="sm"
                  >
                    Remove
                  </Button>
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* Game Settings */}
        <Card>
          <h3 className="text-lg font-semibold mb-4 text-secondary-800">Game Settings</h3>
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
        </Card>

        {/* Start Game */}
        <Button
          onClick={startGame}
          disabled={players.length < 2}
          className="w-full"
          size="lg"
        >
          {players.length < 2 
            ? 'Need at least 2 players' 
            : `Start Game (${players.length} players)`
          }
        </Button>
      </div>
    </Layout>
  );
};

export default HotseatSetup;
