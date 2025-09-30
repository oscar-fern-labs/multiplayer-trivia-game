// Game Types
export interface Player {
  id: string;
  name: string;
  color: string;
  score: number;
  isLocalPlayer?: boolean;
}

export interface User {
  id: string;
  username: string;
  email: string;
}

export interface AuthState {
  isAuthenticated: boolean;
  user: User | null;
  token: string | null;
}

export interface Lobby {
  id: string;
  code: string;
  leaderId: string;
  status: 'waiting' | 'in_progress' | 'completed';
  scoreLimit: number;
  roundLimit: number;
  players: LobbyPlayer[];
  currentRound?: number;
}

export interface LobbyPlayer {
  id: string;
  userId?: string;
  playerName: string;
  color: string;
  score: number;
  joinOrder: number;
}

export interface Round {
  id: string;
  lobbyId: string;
  roundNumber: number;
  promptText: string;
  llmAnswers: string[];
  phase: 'prompting' | 'guessing' | 'completed';
  currentPlayerIndex?: number;
}

export interface Guess {
  id: string;
  roundId: string;
  playerId: string;
  guessText: string;
  matchedAnswerIndex: number | null;
  pointsEarned: number;
}

// Game States
export type GameMode = 'hotseat' | 'multiplayer';
export type GamePhase = 'waiting' | 'prompting' | 'guessing' | 'round-ended' | 'game-ended';

export interface GameState {
  mode: GameMode;
  phase: GamePhase;
  currentRound: number;
  maxRounds: number;
  scoreLimit: number;
  players: Player[];
  currentPlayerIndex: number;
  promptText: string;
  llmAnswers: string[];
  guesses: { [playerId: string]: string[] };
  roundResults: RoundResult[];
  winner: Player | null;
}

export interface RoundResult {
  roundNumber: number;
  promptText: string;
  answers: string[];
  playerGuesses: { [playerId: string]: GuessResult[] };
  scores: { [playerId: string]: number };
}

export interface GuessResult {
  guess: string;
  correct: boolean;
  answerIndex: number | null;
  points: number;
}

// API Types
export interface LoginRequest {
  username: string;
  password: string;
}

export interface RegisterRequest {
  username: string;
  password: string;
  email: string;
}

export interface AuthResponse {
  success: boolean;
  user: User;
  token: string;
}

export interface CreateLobbyRequest {
  scoreLimit: number;
  roundLimit: number;
}

export interface JoinLobbyRequest {
  code: string;
}

export interface PromptValidationRequest {
  prompt: string;
}

export interface PromptSuggestionsRequest {
  partialPrompt: string;
}

export interface PromptValidationResponse {
  valid: boolean;
  reason?: string;
  suggestions?: string[];
}

export interface PromptSuggestionsResponse {
  suggestions: string[];
}

// WebSocket Events
export interface WebSocketEvents {
  // Client to Server
  'join-lobby': { lobbyId: string; userId: string };
  'start-game': { lobbyId: string; userId: string };
  'submit-prompt': { lobbyId: string; userId: string; prompt: string };
  'submit-guess': { lobbyId: string; userId: string; guess: string };

  // Server to Client
  'lobby-updated': { lobby: Lobby };
  'game-started': { lobby: Lobby; round: Round };
  'prompt-submitted': { round: Round };
  'guess-submitted': { playerId: string; guess: string; points: number; nextPlayerIndex?: number };
  'round-ended': { results: RoundResult; nextRound?: Round };
  'next-round-started': { round: Round };
  'game-ended': { winner: Player; finalScores: { [playerId: string]: number } };
  'error': { message: string };
}

// Color palette for players
export const PLAYER_COLORS = [
  '#3B82F6', // Blue
  '#EF4444', // Red  
  '#10B981', // Green
  '#F59E0B', // Yellow
  '#8B5CF6', // Purple
  '#EC4899', // Pink
];

export const PLAYER_COLOR_NAMES = [
  'Blue',
  'Red', 
  'Green',
  'Yellow',
  'Purple',
  'Pink',
];
