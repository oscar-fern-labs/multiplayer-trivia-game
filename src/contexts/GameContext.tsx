import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import { GameState, GameMode, Player, RoundResult, PLAYER_COLORS } from '../types';

interface GameContextType {
  gameState: GameState;
  initializeGame: (mode: GameMode, players: Player[], scoreLimit: number, roundLimit: number) => void;
  addPlayer: (name: string) => void;
  removePlayer: (playerId: string) => void;
  startRound: (promptText: string, llmAnswers: string[]) => void;
  submitGuess: (playerId: string, guess: string) => void;
  nextPlayer: () => void;
  endRound: (results: RoundResult) => void;
  endGame: (winner: Player) => void;
  resetGame: () => void;
  updatePlayerScore: (playerId: string, points: number) => void;
}

const GameContext = createContext<GameContextType | null>(null);

const initialGameState: GameState = {
  mode: 'hotseat',
  phase: 'waiting',
  currentRound: 0,
  maxRounds: 5,
  scoreLimit: 20,
  players: [],
  currentPlayerIndex: 0,
  promptText: '',
  llmAnswers: [],
  guesses: {},
  roundResults: [],
  winner: null,
};

interface GameProviderProps {
  children: ReactNode;
}

export const GameProvider: React.FC<GameProviderProps> = ({ children }) => {
  const [gameState, setGameState] = useState<GameState>(initialGameState);

  const initializeGame = useCallback((mode: GameMode, players: Player[], scoreLimit: number, roundLimit: number) => {
    const playersWithColors = players.map((player, index) => ({
      ...player,
      color: player.color || PLAYER_COLORS[index % PLAYER_COLORS.length],
      score: 0,
    }));

    setGameState({
      ...initialGameState,
      mode,
      players: playersWithColors,
      scoreLimit,
      maxRounds: roundLimit,
      guesses: playersWithColors.reduce((acc, player) => {
        acc[player.id] = [];
        return acc;
      }, {} as { [playerId: string]: string[] }),
    });
  }, []);

  const addPlayer = useCallback((name: string) => {
    if (gameState.phase !== 'waiting' || gameState.players.length >= 6) {
      return;
    }

    const newPlayer: Player = {
      id: `player_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      name,
      color: PLAYER_COLORS[gameState.players.length % PLAYER_COLORS.length],
      score: 0,
      isLocalPlayer: true,
    };

    setGameState(prev => ({
      ...prev,
      players: [...prev.players, newPlayer],
      guesses: {
        ...prev.guesses,
        [newPlayer.id]: [],
      },
    }));
  }, [gameState.phase, gameState.players.length]);

  const removePlayer = useCallback((playerId: string) => {
    if (gameState.phase !== 'waiting') {
      return;
    }

    setGameState(prev => {
      const newGuesses = { ...prev.guesses };
      delete newGuesses[playerId];
      
      return {
        ...prev,
        players: prev.players.filter(p => p.id !== playerId),
        guesses: newGuesses,
      };
    });
  }, [gameState.phase]);

  const startRound = useCallback((promptText: string, llmAnswers: string[]) => {
    setGameState(prev => ({
      ...prev,
      phase: 'guessing',
      currentRound: prev.currentRound + 1,
      promptText,
      llmAnswers,
      currentPlayerIndex: 0,
      guesses: Object.keys(prev.guesses).reduce((acc, playerId) => {
        acc[playerId] = [];
        return acc;
      }, {} as { [playerId: string]: string[] }),
    }));
  }, []);

  const submitGuess = useCallback((playerId: string, guess: string) => {
    setGameState(prev => ({
      ...prev,
      guesses: {
        ...prev.guesses,
        [playerId]: [...(prev.guesses[playerId] || []), guess],
      },
    }));
  }, []);

  const nextPlayer = useCallback(() => {
    setGameState(prev => ({
      ...prev,
      currentPlayerIndex: (prev.currentPlayerIndex + 1) % prev.players.length,
    }));
  }, []);

  const updatePlayerScore = useCallback((playerId: string, points: number) => {
    setGameState(prev => ({
      ...prev,
      players: prev.players.map(player =>
        player.id === playerId
          ? { ...player, score: player.score + points }
          : player
      ),
    }));
  }, []);

  const endRound = useCallback((results: RoundResult) => {
    setGameState(prev => {
      const updatedPlayers = prev.players.map(player => {
        const playerScore = results.scores[player.id] || 0;
        return {
          ...player,
          score: player.score + playerScore,
        };
      });

      const maxScore = Math.max(...updatedPlayers.map(p => p.score));
      const gameEnded = maxScore >= prev.scoreLimit || prev.currentRound >= prev.maxRounds;

      if (gameEnded) {
        const winner = updatedPlayers.reduce((prev, current) =>
          prev.score > current.score ? prev : current
        );
        
        return {
          ...prev,
          phase: 'game-ended',
          players: updatedPlayers,
          roundResults: [...prev.roundResults, results],
          winner,
        };
      }

      return {
        ...prev,
        phase: 'round-ended',
        players: updatedPlayers,
        roundResults: [...prev.roundResults, results],
      };
    });
  }, []);

  const endGame = useCallback((winner: Player) => {
    setGameState(prev => ({
      ...prev,
      phase: 'game-ended',
      winner,
    }));
  }, []);

  const resetGame = useCallback(() => {
    setGameState(initialGameState);
  }, []);

  return (
    <GameContext.Provider value={{
      gameState,
      initializeGame,
      addPlayer,
      removePlayer,
      startRound,
      submitGuess,
      nextPlayer,
      endRound,
      endGame,
      resetGame,
      updatePlayerScore,
    }}>
      {children}
    </GameContext.Provider>
  );
};

export const useGame = (): GameContextType => {
  const context = useContext(GameContext);
  if (!context) {
    throw new Error('useGame must be used within a GameProvider');
  }
  return context;
};
