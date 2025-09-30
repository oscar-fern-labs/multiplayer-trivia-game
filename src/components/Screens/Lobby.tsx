import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Layout from '../Layout/Layout';
import Button from '../UI/Button';
import Card from '../UI/Card';
import PlayerChip from '../Game/PlayerChip';
import { useAuth } from '../../contexts/AuthContext';
import { useGame } from '../../contexts/GameContext';
import { Lobby as LobbyType, Player } from '../../types';
import { lobbyAPI } from '../../services/api';
import socketService from '../../services/socket';
import { useAudio } from '../../hooks/useAudio';

const Lobby: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();
  const { initializeGame } = useGame();
  const { playClick, playRoundStart } = useAudio();
  
  const [lobby, setLobby] = useState<LobbyType | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [startingGame, setStartingGame] = useState(false);

  const isLeader = lobby?.leaderId === user?.id;

  useEffect(() => {
    if (!isAuthenticated || !user || !id) {
      navigate('/login');
      return;
    }
    const loadLobby = async () => {
      try {
        const lobbyData = await lobbyAPI.get(id);
        setLobby(lobbyData);

        // Connect to WebSocket and join lobby
        socketService.connect();
        socketService.joinLobby(id, user.id);

        // Set up WebSocket listeners
        socketService.on('lobby-updated', ({ lobby: updatedLobby }) => {
          setLobby(updatedLobby);
        });

        socketService.on('game-started', ({ lobby: gameStartedLobby }) => {
          playRoundStart();
          
          // Convert lobby players to game players
          const players: Player[] = gameStartedLobby.players.map(p => ({
            id: p.id,
            name: p.playerName,
            color: p.color,
            score: p.score,
            isLocalPlayer: p.userId === user.id,
          }));

          initializeGame('multiplayer', players, gameStartedLobby.scoreLimit, gameStartedLobby.roundLimit);
          navigate('/game');
        });

        socketService.on('error', ({ message }) => {
          setError(message);
          setStartingGame(false);
        });

      } catch (err: any) {
        console.error('Load lobby error:', err);
        setError(err.response?.data?.message || 'Failed to load lobby.');
      } finally {
        setLoading(false);
      }
    };

    loadLobby();

    // Cleanup
    return () => {
      socketService.off('lobby-updated');
      socketService.off('game-started');
      socketService.off('error');
    };
  }, [id, user?.id, isAuthenticated, navigate, initializeGame, playRoundStart]);

  const startGame = () => {
    if (!lobby || lobby.players.length < 2 || !user) return;
    
    setStartingGame(true);
    socketService.startGame(lobby.id, user.id);
    playClick();
  };

  const copyLobbyCode = () => {
    if (lobby) {
      navigator.clipboard.writeText(lobby.code);
      playClick();
      // Could show a toast here
    }
  };

  const leaveLobby = () => {
    socketService.disconnect();
    navigate('/');
  };

  if (!isAuthenticated || !user || !id) {
    return null; // Will be redirected by useEffect
  }

  if (loading) {
    return (
      <Layout title="Loading...">
        <div className="flex justify-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
        </div>
      </Layout>
    );
  }

  if (error || !lobby) {
    return (
      <Layout title="Error" showBackButton onBack={() => navigate('/')}>
        <Card>
          <div className="text-center">
            <p className="text-red-600 mb-4">{error || 'Lobby not found'}</p>
            <Button onClick={() => navigate('/')}>
              Back to Home
            </Button>
          </div>
        </Card>
      </Layout>
    );
  }

  return (
    <Layout 
      title="Multiplayer Lobby" 
      showBackButton 
      onBack={leaveLobby}
    >
      <div className="space-y-6">
        {/* Lobby Code */}
        <Card>
          <div className="text-center">
            <p className="text-sm text-secondary-600 mb-2">Lobby Code</p>
            <div 
              onClick={copyLobbyCode}
              className="inline-flex items-center cursor-pointer group"
            >
              <span className="text-3xl font-mono font-bold text-primary-600 tracking-widest">
                {lobby.code}
              </span>
              <svg 
                className="w-5 h-5 ml-2 text-secondary-400 group-hover:text-secondary-600 transition-colors" 
                fill="none" 
                stroke="currentColor" 
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
            </div>
            <p className="text-xs text-secondary-500 mt-1">Tap to copy</p>
          </div>
        </Card>

        {/* Game Settings */}
        <Card>
          <h3 className="text-lg font-semibold mb-3 text-secondary-800">Game Settings</h3>
          <div className="grid grid-cols-2 gap-4">
            <div className="text-center p-3 bg-secondary-50 rounded-lg">
              <p className="text-sm text-secondary-600">Score Limit</p>
              <p className="text-lg font-semibold text-secondary-800">{lobby.scoreLimit}</p>
            </div>
            <div className="text-center p-3 bg-secondary-50 rounded-lg">
              <p className="text-sm text-secondary-600">Round Limit</p>
              <p className="text-lg font-semibold text-secondary-800">{lobby.roundLimit}</p>
            </div>
          </div>
        </Card>

        {/* Players */}
        <Card>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-secondary-800">
              Players ({lobby.players.length}/6)
            </h3>
            {isLeader && (
              <span className="px-2 py-1 bg-yellow-100 text-yellow-800 text-xs font-medium rounded-full">
                Leader
              </span>
            )}
          </div>
          
          <div className="space-y-3">
            {lobby.players
              .sort((a, b) => a.joinOrder - b.joinOrder)
              .map((player) => (
                <div
                  key={player.id}
                  className="flex items-center justify-between p-3 bg-secondary-50 rounded-lg"
                >
                  <PlayerChip
                    player={{
                      id: player.id,
                      name: player.playerName,
                      color: player.color,
                      score: player.score,
                    }}
                    showScore={false}
                  />
                  {player.userId === lobby.leaderId && (
                    <span className="px-2 py-1 bg-primary-100 text-primary-800 text-xs font-medium rounded-full">
                      Leader
                    </span>
                  )}
                  {player.userId === user.id && (
                    <span className="px-2 py-1 bg-green-100 text-green-800 text-xs font-medium rounded-full">
                      You
                    </span>
                  )}
                </div>
              ))}
          </div>

          {lobby.players.length < 2 && (
            <div className="mt-4 text-center text-secondary-500">
              <p className="text-sm">Waiting for more players...</p>
              <p className="text-xs mt-1">Need at least 2 players to start</p>
            </div>
          )}
        </Card>

        {/* Actions */}
        {isLeader ? (
          <div className="space-y-3">
            <Button
              onClick={startGame}
              disabled={lobby.players.length < 2 || startingGame}
              loading={startingGame}
              className="w-full"
              size="lg"
            >
              {lobby.players.length < 2 
                ? 'Need at least 2 players' 
                : 'Start Game'
              }
            </Button>
            
            {lobby.players.length >= 2 && (
              <p className="text-center text-sm text-secondary-600">
                You can start the game once everyone is ready
              </p>
            )}
          </div>
        ) : (
          <Card>
            <div className="text-center">
              <p className="text-secondary-600 mb-2">Waiting for lobby leader to start the game</p>
              <p className="text-xs text-secondary-500">
                {lobby.players.find(p => p.userId === lobby.leaderId)?.playerName} will start when ready
              </p>
            </div>
          </Card>
        )}
      </div>
    </Layout>
  );
};

export default Lobby;
