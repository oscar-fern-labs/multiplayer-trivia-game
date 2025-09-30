# Multiplayer Trivia Game

A mobile-first multiplayer trivia game with LLM integration, featuring both hotseat (local) and remote multiplayer modes.

## Features

### Game Modes
- **Hotseat (Local Play)**: Players add/remove themselves, automatic color assignment, customizable score/round limits
- **Multiplayer (Remote Play)**: User authentication, lobby system with 6-digit codes, real-time synchronization

### Game Flow
- Multiple rounds with two phases each:
  1. **Question Prompting**: Lowest-scoring player submits prompt for top-5 ranked list
  2. **Player Guesses**: Zig-zag guessing order, fuzzy matching with Levenshtein distance

### LLM Integration
- Prompt validation for viable top-5 questions
- Automatic prompt completion suggestions
- Answer generation with synonyms and alternatives

### Technical Features
- Real-time WebSocket communication
- PostgreSQL database with Neon
- OpenRouter API integration
- JWT authentication
- Mobile-first responsive design

## API Endpoints

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login

### Lobbies
- `POST /api/lobbies/create` - Create new lobby (requires auth)
- `POST /api/lobbies/join` - Join lobby by code (requires auth)
- `GET /api/lobbies/:id` - Get lobby details (requires auth)

### LLM Integration
- `POST /api/prompts/validate` - Validate prompt viability
- `POST /api/prompts/suggestions` - Get prompt completions

### Health Check
- `GET /health` - Server health status

## WebSocket Events

### Client -> Server
- `join-lobby` - Join lobby room
- `start-game` - Start game (lobby leader only)
- `submit-prompt` - Submit question prompt
- `submit-guess` - Submit answer guess

### Server -> Client
- `lobby-updated` - Lobby state changed
- `game-started` - Game has begun
- `prompt-submitted` - Prompt accepted, guessing phase started
- `guess-submitted` - Player submitted guess
- `round-ended` - Round completed with results
- `next-round-started` - New round beginning
- `game-ended` - Game completed with winner
- `error` - Error message

## Database Schema

### Tables
- `users` - Player accounts
- `lobbies` - Game lobbies
- `lobby_players` - Players in lobbies with scores
- `rounds` - Game rounds with prompts and LLM answers
- `guesses` - Player guesses with scoring

## Environment Variables

```
PORT=3000
DATABASE_URL=postgresql://...
OPENROUTER_API_KEY=sk-or-v1-...
JWT_SECRET=your-secret-key
NODE_ENV=development
```

## Installation

```bash
npm install
npm start
```

## Development

```bash
npm run dev  # Uses nodemon for auto-restart
```

## Scoring System
- 1st place answer: 5 points
- 2nd place answer: 4 points  
- 3rd place answer: 3 points
- 4th place answer: 2 points
- 5th place answer: 1 point
- Maximum 9 points per player per round

## Game End Conditions
- Any player reaches score limit
- Round limit reached
- Tiebreaker: Most recent higher scoring round wins
