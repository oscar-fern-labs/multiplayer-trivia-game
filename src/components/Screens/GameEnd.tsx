import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import Layout from '../Layout/Layout';
import Button from '../UI/Button';
import Card from '../UI/Card';
import PlayerChip from '../Game/PlayerChip';
import { useGame } from '../../contexts/GameContext';
import { useAudio } from '../../hooks/useAudio';

// Register ChartJS components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
);

const GameEnd: React.FC = () => {
  const navigate = useNavigate();
  const { gameState, resetGame } = useGame();
  const { playGameEnd } = useAudio();

  useEffect(() => {
    playGameEnd();
  }, [playGameEnd]);

  if (!gameState.winner || gameState.phase !== 'game-ended') {
    navigate('/');
    return null;
  }

  // Prepare chart data
  const chartData = {
    labels: Array.from({ length: gameState.roundResults.length + 1 }, (_, i) => 
      i === 0 ? 'Start' : `Round ${i}`
    ),
    datasets: gameState.players.map((player, index) => ({
      label: player.name,
      data: [
        0,
        ...gameState.roundResults.map((_, roundIndex) => {
          // Calculate cumulative score up to this round
          return gameState.roundResults
            .slice(0, roundIndex + 1)
            .reduce((sum, result) => sum + (result.scores[player.id] || 0), 0);
        }),
      ],
      borderColor: player.color,
      backgroundColor: player.color + '20',
      borderWidth: 3,
      pointRadius: 4,
      pointHoverRadius: 6,
    })),
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top' as const,
      },
      title: {
        display: true,
        text: 'Score Progression',
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        title: {
          display: true,
          text: 'Score',
        },
      },
      x: {
        title: {
          display: true,
          text: 'Game Progress',
        },
      },
    },
  };

  const handleRestart = () => {
    resetGame();
    navigate('/');
  };

  const sortedPlayers = [...gameState.players].sort((a, b) => b.score - a.score);

  return (
    <Layout title="Game Over!">
      <div className="space-y-6">
        {/* Winner Announcement */}
        <Card>
          <div className="text-center">
            <div className="text-6xl mb-4">🏆</div>
            <h1 className="text-2xl font-bold text-secondary-800 mb-2">
              Congratulations!
            </h1>
            <PlayerChip 
              player={gameState.winner} 
              size="lg"
              showScore={true}
            />
            <p className="text-secondary-600 mt-3">
              Winner with {gameState.winner.score} points!
            </p>
          </div>
        </Card>

        {/* Final Standings */}
        <Card>
          <h2 className="text-lg font-semibold mb-4 text-secondary-800 text-center">
            Final Standings
          </h2>
          <div className="space-y-3">
            {sortedPlayers.map((player, index) => (
              <div
                key={player.id}
                className={`flex items-center justify-between p-3 rounded-lg ${
                  index === 0 
                    ? 'bg-yellow-50 border-2 border-yellow-200' 
                    : 'bg-secondary-50'
                }`}
              >
                <div className="flex items-center space-x-3">
                  <span className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                    index === 0 
                      ? 'bg-yellow-400 text-yellow-900' 
                      : index === 1 
                      ? 'bg-gray-300 text-gray-700' 
                      : index === 2 
                      ? 'bg-orange-300 text-orange-800' 
                      : 'bg-secondary-200 text-secondary-700'
                  }`}>
                    {index + 1}
                  </span>
                  <PlayerChip player={player} showScore={false} size="sm" />
                </div>
                <div className="text-right">
                  <p className="font-semibold text-lg">{player.score}</p>
                  <p className="text-xs text-secondary-500">points</p>
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Game Stats */}
        <Card>
          <h3 className="text-lg font-semibold mb-3 text-secondary-800">Game Summary</h3>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div className="text-center p-2 bg-secondary-50 rounded">
              <p className="text-secondary-600">Rounds Played</p>
              <p className="font-semibold text-secondary-800">{gameState.roundResults.length}</p>
            </div>
            <div className="text-center p-2 bg-secondary-50 rounded">
              <p className="text-secondary-600">Players</p>
              <p className="font-semibold text-secondary-800">{gameState.players.length}</p>
            </div>
            <div className="text-center p-2 bg-secondary-50 rounded">
              <p className="text-secondary-600">Highest Score</p>
              <p className="font-semibold text-secondary-800">{Math.max(...gameState.players.map(p => p.score))}</p>
            </div>
            <div className="text-center p-2 bg-secondary-50 rounded">
              <p className="text-secondary-600">Game Mode</p>
              <p className="font-semibold text-secondary-800 capitalize">{gameState.mode}</p>
            </div>
          </div>
        </Card>

        {/* Score Chart */}
        <Card>
          <h3 className="text-lg font-semibold mb-4 text-secondary-800 text-center">
            Score Progression
          </h3>
          <div className="h-64">
            <Line data={chartData} options={chartOptions} />
          </div>
        </Card>

        {/* Round Details */}
        <Card>
          <h3 className="text-lg font-semibold mb-4 text-secondary-800">Round by Round</h3>
          <div className="space-y-3">
            {gameState.roundResults.map((result, index) => (
              <details key={index} className="group">
                <summary className="cursor-pointer p-3 bg-secondary-50 rounded-lg hover:bg-secondary-100 transition-colors">
                  <div className="flex justify-between items-center">
                    <span className="font-medium">Round {index + 1}</span>
                    <span className="text-sm text-secondary-600 group-open:rotate-180 transition-transform">
                      ▼
                    </span>
                  </div>
                  <p className="text-sm text-secondary-600 mt-1 truncate">
                    "{result.promptText}"
                  </p>
                </summary>
                <div className="mt-3 pl-4 space-y-2">
                  <div>
                    <h4 className="font-medium text-sm text-secondary-800 mb-2">Answers:</h4>
                    <div className="text-sm space-y-1">
                      {result.answers.map((answer, idx) => (
                        <div key={idx} className="flex justify-between">
                          <span>{idx + 1}. {answer}</span>
                          <span className="text-primary-600">{5 - idx} pts</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div>
                    <h4 className="font-medium text-sm text-secondary-800 mb-2">Scores:</h4>
                    <div className="flex flex-wrap gap-2">
                      {Object.entries(result.scores).map(([playerId, score]) => {
                        const player = gameState.players.find(p => p.id === playerId);
                        return player ? (
                          <span key={playerId} className="px-2 py-1 bg-primary-100 text-primary-800 text-xs rounded">
                            {player.name}: +{score}
                          </span>
                        ) : null;
                      })}
                    </div>
                  </div>
                </div>
              </details>
            ))}
          </div>
        </Card>

        {/* Actions */}
        <div className="space-y-3">
          <Button
            onClick={handleRestart}
            className="w-full"
            size="lg"
          >
            🏠 Back to Home
          </Button>
          
          <Button
            onClick={() => navigate('/hotseat-setup')}
            variant="secondary"
            className="w-full"
          >
            🔄 Play Again
          </Button>
        </div>
      </div>
    </Layout>
  );
};

export default GameEnd;
