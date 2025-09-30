import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../Layout/Layout';
import Button from '../UI/Button';
import Input from '../UI/Input';
import Card from '../UI/Card';
import PlayerChip from '../Game/PlayerChip';
import { useGame } from '../../contexts/GameContext';
import { useAuth } from '../../contexts/AuthContext';
import { useAudio } from '../../hooks/useAudio';
import { promptAPI } from '../../services/api';
import socketService from '../../services/socket';
import { RoundResult, GuessResult } from '../../types';

const Game: React.FC = () => {
  const navigate = useNavigate();
  const { gameState, startRound, submitGuess, nextPlayer, endRound, updatePlayerScore } = useGame();
  const { user } = useAuth();
  const { playClick, playSuccess, playError, playRoundStart, playRoundEnd, playGameEnd } = useAudio();

  // Local state
  const [promptText, setPromptText] = useState('');
  const [guessText, setGuessText] = useState('');
  const [promptValidation, setPromptValidation] = useState<{ valid: boolean; reason?: string } | null>(null);
  const [isValidatingPrompt, setIsValidatingPrompt] = useState(false);
  const [isSubmittingPrompt, setIsSubmittingPrompt] = useState(false);
  const [isSubmittingGuess, setIsSubmittingGuess] = useState(false);
  const [showRoundResults, setShowRoundResults] = useState(false);
  const [currentRoundResult, setCurrentRoundResult] = useState<RoundResult | null>(null);

  // Multiplayer listeners
  useEffect(() => {
    if (gameState.mode === 'multiplayer') {
      socketService.on('prompt-submitted', ({ round }) => {
        playRoundStart();
        startRound(round.promptText, round.llmAnswers);
      });

      socketService.on('guess-submitted', ({ playerId, guess, points, nextPlayerIndex }) => {
        if (points > 0) {
          playSuccess();
        }
        submitGuess(playerId, guess);
        updatePlayerScore(playerId, points);
        
        if (nextPlayerIndex !== undefined) {
          // Move to next player
          nextPlayer();
        }
      });

      socketService.on('round-ended', ({ results, nextRound }) => {
        playRoundEnd();
        setCurrentRoundResult(results);
        setShowRoundResults(true);
        endRound(results);
      });

      socketService.on('next-round-started', ({ round }) => {
        playRoundStart();
        startRound(round.promptText, round.llmAnswers);
        setShowRoundResults(false);
      });

      socketService.on('game-ended', ({ winner, finalScores }) => {
        playGameEnd();
        navigate('/game-end');
      });

      return () => {
        socketService.off('prompt-submitted');
        socketService.off('guess-submitted');
        socketService.off('round-ended');
        socketService.off('next-round-started');
        socketService.off('game-ended');
      };
    }
  }, [gameState.mode]);

  // Handle prompt validation
  const validatePrompt = async () => {
    if (!promptText.trim()) return;

    setIsValidatingPrompt(true);
    try {
      const result = await promptAPI.validate({ prompt: promptText });
      setPromptValidation(result);
    } catch (error) {
      console.error('Prompt validation error:', error);
      setPromptValidation({ valid: false, reason: 'Validation failed. Please try again.' });
    } finally {
      setIsValidatingPrompt(false);
    }
  };

  // Handle prompt submission
  const handlePromptSubmit = async () => {
    if (!promptText.trim() || !promptValidation?.valid) return;

    if (gameState.mode === 'hotseat') {
      // For hotseat, simulate LLM response
      const mockAnswers = [
        'Answer 1', 'Answer 2', 'Answer 3', 'Answer 4', 'Answer 5'
      ];
      startRound(promptText, mockAnswers);
    } else {
      // For multiplayer, send to backend
      setIsSubmittingPrompt(true);
      socketService.submitPrompt(gameState.players[0].id, user!.id, promptText);
    }
    
    playClick();
    setPromptText('');
    setPromptValidation(null);
  };

  // Handle guess submission
  const handleGuessSubmit = () => {
    if (!guessText.trim()) return;

    const currentPlayer = gameState.players[gameState.currentPlayerIndex];
    
    if (gameState.mode === 'hotseat') {
      // For hotseat, check guess locally
      const guessLower = guessText.toLowerCase().trim();
      const matchIndex = gameState.llmAnswers.findIndex(answer => 
        answer.toLowerCase().includes(guessLower) || guessLower.includes(answer.toLowerCase())
      );

      const points = matchIndex >= 0 ? (5 - matchIndex) : 0;
      
      if (points > 0) {
        playSuccess();
        updatePlayerScore(currentPlayer.id, points);
      } else {
        playError();
      }
      
      submitGuess(currentPlayer.id, guessText);
      nextPlayer();
    } else {
      // For multiplayer, send to backend
      setIsSubmittingGuess(true);
      socketService.submitGuess(gameState.players[0].id, user!.id, guessText);
    }
    
    playClick();
    setGuessText('');
  };

  // Get current player for UI
  const getCurrentPlayer = () => {
    if (gameState.mode === 'hotseat') {
      return gameState.players[gameState.currentPlayerIndex];
    } else {
      return gameState.players.find(p => p.isLocalPlayer);
    }
  };

  const currentPlayer = getCurrentPlayer();
  const isCurrentPlayerTurn = gameState.mode === 'hotseat' || 
    (currentPlayer && gameState.players[gameState.currentPlayerIndex]?.id === currentPlayer.id);

  // If no game is initialized, redirect to home
  if (gameState.phase === 'waiting') {
    navigate('/');
    return null;
  }

  // Game ended state
  if (gameState.phase === 'game-ended') {
    navigate('/game-end');
    return null;
  }

  // Round results display
  if (showRoundResults && currentRoundResult) {
    return (
      <Layout title={`Round ${gameState.currentRound} Results`}>
        <div className="space-y-6">
          <Card>
            <h2 className="text-lg font-semibold mb-4 text-center">
              "{currentRoundResult.promptText}"
            </h2>
            
            <div className="space-y-3">
              <h3 className="font-medium text-secondary-800">Correct Answers:</h3>
              {currentRoundResult.answers.map((answer, index) => (
                <div key={index} className="flex justify-between items-center p-2 bg-secondary-50 rounded">
                  <span>{index + 1}. {answer}</span>
                  <span className="text-sm font-medium text-primary-600">{5 - index} pts</span>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <h3 className="font-medium text-secondary-800 mb-3">Player Results:</h3>
            <div className="space-y-3">
              {gameState.players.map(player => {
                const playerGuesses = currentRoundResult.playerGuesses[player.id] || [];
                const roundScore = currentRoundResult.scores[player.id] || 0;
                
                return (
                  <div key={player.id} className="p-3 bg-secondary-50 rounded-lg">
                    <div className="flex justify-between items-center mb-2">
                      <PlayerChip player={player} showScore={false} size="sm" />
                      <span className="font-semibold text-primary-600">+{roundScore} pts</span>
                    </div>
                    {playerGuesses.length > 0 && (
                      <div className="text-sm text-secondary-600">
                        {playerGuesses.map((guess, idx) => (
                          <div key={idx} className="flex justify-between">
                            <span>{guess.guess}</span>
                            <span className={guess.correct ? 'text-green-600' : 'text-red-500'}>
                              {guess.correct ? `+${guess.points}` : 'miss'}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </Card>

          <Button
            onClick={() => setShowRoundResults(false)}
            className="w-full"
            size="lg"
          >
            Continue Game
          </Button>
        </div>
      </Layout>
    );
  }

  return (
    <Layout title={`Round ${gameState.currentRound}/${gameState.maxRounds}`}>
      <div className="space-y-6">
        {/* Players Status */}
        <Card>
          <div className="flex flex-wrap gap-2 justify-center">
            {gameState.players.map((player, index) => (
              <PlayerChip
                key={player.id}
                player={player}
                isActive={index === gameState.currentPlayerIndex}
                size="sm"
              />
            ))}
          </div>
        </Card>

        {/* Game Progress */}
        <div className="text-center">
          <div className="flex justify-center space-x-4 text-sm text-secondary-600">
            <span>Round {gameState.currentRound}/{gameState.maxRounds}</span>
            <span>•</span>
            <span>Target: {gameState.scoreLimit} pts</span>
          </div>
        </div>

        {/* Prompting Phase */}
        {gameState.phase === 'prompting' && (
          <Card>
            <h2 className="text-lg font-semibold mb-4 text-center">
              Time to Create a Prompt!
            </h2>
            
            {gameState.mode === 'hotseat' ? (
              <p className="text-center text-secondary-600 mb-4">
                {gameState.players[0]?.name || 'Current player'}, create a prompt asking for a top 5 list.
              </p>
            ) : (
              <p className="text-center text-secondary-600 mb-4">
                {isCurrentPlayerTurn 
                  ? "Your turn! Create a prompt asking for a top 5 list."
                  : `Waiting for ${gameState.players[gameState.currentPlayerIndex]?.name} to create a prompt...`
                }
              </p>
            )}

            {(gameState.mode === 'hotseat' || isCurrentPlayerTurn) && (
              <div className="space-y-4">
                <Input
                  label="Your Prompt"
                  value={promptText}
                  onChange={(e) => setPromptText(e.target.value)}
                  placeholder="e.g., Top 5 most popular pizza toppings"
                  helperText="Ask for a ranked list of 5 items"
                />

                <div className="flex space-x-3">
                  <Button
                    onClick={validatePrompt}
                    loading={isValidatingPrompt}
                    variant="secondary"
                    disabled={!promptText.trim()}
                  >
                    Validate
                  </Button>
                  
                  <Button
                    onClick={handlePromptSubmit}
                    loading={isSubmittingPrompt}
                    disabled={!promptValidation?.valid}
                    className="flex-1"
                  >
                    Submit Prompt
                  </Button>
                </div>

                {promptValidation && (
                  <div className={`p-3 rounded-lg ${
                    promptValidation.valid 
                      ? 'bg-green-50 border border-green-200' 
                      : 'bg-red-50 border border-red-200'
                  }`}>
                    <p className={`text-sm ${
                      promptValidation.valid ? 'text-green-600' : 'text-red-600'
                    }`}>
                      {promptValidation.valid 
                        ? 'Great prompt! Ready to submit.' 
                        : promptValidation.reason || 'Prompt needs improvement.'
                      }
                    </p>
                  </div>
                )}
              </div>
            )}
          </Card>
        )}

        {/* Guessing Phase */}
        {gameState.phase === 'guessing' && (
          <>
            <Card>
              <h2 className="text-lg font-semibold mb-2 text-center">
                Guessing Time!
              </h2>
              <p className="text-center text-secondary-600 mb-4">
                "{gameState.promptText}"
              </p>

              {gameState.mode === 'hotseat' ? (
                <p className="text-center font-medium text-primary-600">
                  {gameState.players[gameState.currentPlayerIndex]?.name}'s turn
                </p>
              ) : (
                <p className="text-center font-medium text-primary-600">
                  {isCurrentPlayerTurn 
                    ? "Your turn to guess!" 
                    : `Waiting for ${gameState.players[gameState.currentPlayerIndex]?.name}...`
                  }
                </p>
              )}
            </Card>

            {(gameState.mode === 'hotseat' || isCurrentPlayerTurn) && (
              <Card>
                <div className="space-y-4">
                  <Input
                    label="Your Guess"
                    value={guessText}
                    onChange={(e) => setGuessText(e.target.value)}
                    placeholder="Enter your guess..."
                    onKeyPress={(e) => e.key === 'Enter' && handleGuessSubmit()}
                  />
                  
                  <Button
                    onClick={handleGuessSubmit}
                    loading={isSubmittingGuess}
                    disabled={!guessText.trim()}
                    className="w-full"
                    size="lg"
                  >
                    Submit Guess
                  </Button>
                </div>
              </Card>
            )}

            {/* Show current round guesses */}
            {Object.keys(gameState.guesses).some(playerId => gameState.guesses[playerId].length > 0) && (
              <Card>
                <h3 className="font-medium text-secondary-800 mb-3">Current Guesses:</h3>
                <div className="space-y-2">
                  {gameState.players.map(player => (
                    gameState.guesses[player.id]?.length > 0 && (
                      <div key={player.id} className="flex items-center justify-between p-2 bg-secondary-50 rounded">
                        <PlayerChip player={player} showScore={false} size="sm" />
                        <div className="flex flex-wrap gap-1">
                          {gameState.guesses[player.id].map((guess, idx) => (
                            <span key={idx} className="px-2 py-1 bg-primary-100 text-primary-800 text-xs rounded">
                              {guess}
                            </span>
                          ))}
                        </div>
                      </div>
                    )
                  ))}
                </div>
              </Card>
            )}
          </>
        )}
      </div>
    </Layout>
  );
};

export default Game;
