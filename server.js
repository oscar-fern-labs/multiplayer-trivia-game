require('dotenv').config();
const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const axios = require('axios');
const { v4: uuidv4 } = require('uuid');
const levenshtein = require('levenshtein');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

// Database connection
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// JWT verification middleware
const verifyToken = (req, res, next) => {
  const token = req.header('Authorization')?.replace('Bearer ', '');
  if (!token) {
    return res.status(401).json({ error: 'No token provided' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    res.status(401).json({ error: 'Invalid token' });
  }
};

// Utility functions
const generateLobbyCode = () => {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
};

const getPlayerColors = () => [
  '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', 
  '#FFEAA7', '#DDA0DD', '#98D8C8', '#F7DC6F'
];

const calculateLevenshteinDistance = (str1, str2) => {
  return levenshtein(str1.toLowerCase(), str2.toLowerCase());
};

const isGuessClose = (guess, answer, maxDistance = null) => {
  const normalizedGuess = guess.toLowerCase().trim();
  const normalizedAnswer = answer.toLowerCase().trim();
  
  if (normalizedGuess === normalizedAnswer) return true;
  
  // Check if guess is contained in answer or vice versa
  if (normalizedGuess.includes(normalizedAnswer) || normalizedAnswer.includes(normalizedGuess)) {
    return true;
  }
  
  // Levenshtein distance check
  const distance = calculateLevenshteinDistance(normalizedGuess, normalizedAnswer);
  const threshold = maxDistance || Math.max(1, Math.floor(normalizedAnswer.length * 0.15));
  
  return distance <= threshold;
};

// LLM Integration functions
const validatePromptWithLLM = async (prompt) => {
  try {
    const response = await axios.post('https://openrouter.ai/api/v1/chat/completions', {
      model: 'openai/gpt-3.5-turbo',
      messages: [
        {
          role: 'system',
          content: 'You are a validator for trivia game prompts. Determine if the given prompt can generate a clear ranked list of exactly 5 items. Respond with only "YES" or "NO" followed by a brief explanation.'
        },
        {
          role: 'user',
          content: `Can this prompt generate a ranked top-5 list for a trivia game: "${prompt}"`
        }
      ],
      max_tokens: 100
    }, {
      headers: {
        'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
        'Content-Type': 'application/json'
      }
    });

    const result = response.data.choices[0].message.content;
    return result.toUpperCase().startsWith('YES');
  } catch (error) {
    console.error('LLM validation error:', error.response?.data || error.message);
    return false;
  }
};

const generateAnswersWithLLM = async (prompt) => {
  try {
    const response = await axios.post('https://openrouter.ai/api/v1/chat/completions', {
      model: 'openai/gpt-3.5-turbo',
      messages: [
        {
          role: 'system',
          content: `You are creating a ranked top-5 list for a trivia game. 
          Respond with ONLY a JSON array containing exactly 5 objects. Each object should have:
          - "rank": number (1-5)
          - "answer": main answer string
          - "synonyms": array of 3-4 alternative terms/spellings
          
          Example format:
          [{"rank":1,"answer":"Pizza","synonyms":["Italian pizza","Pizza pie","Pizzas"]}, ...]
          
          Make sure answers are factual and commonly known.`
        },
        {
          role: 'user',
          content: prompt
        }
      ],
      max_tokens: 500
    }, {
      headers: {
        'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
        'Content-Type': 'application/json'
      }
    });

    const content = response.data.choices[0].message.content;
    const answers = JSON.parse(content);
    
    if (!Array.isArray(answers) || answers.length !== 5) {
      throw new Error('Invalid answer format');
    }
    
    return answers.sort((a, b) => a.rank - b.rank);
  } catch (error) {
    console.error('LLM answer generation error:', error.response?.data || error.message);
    throw error;
  }
};

const getSuggestionsForPrompt = async (partialPrompt) => {
  try {
    const response = await axios.post('https://openrouter.ai/api/v1/chat/completions', {
      model: 'openai/gpt-3.5-turbo',
      messages: [
        {
          role: 'system',
          content: 'Complete this trivia game prompt to create a top-5 ranked list question. Provide 3 different completions, each on a new line starting with "-".'
        },
        {
          role: 'user',
          content: `Complete this prompt: "${partialPrompt}"`
        }
      ],
      max_tokens: 150
    }, {
      headers: {
        'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
        'Content-Type': 'application/json'
      }
    });

    const content = response.data.choices[0].message.content;
    return content.split('\n').filter(line => line.trim().startsWith('-')).map(line => line.replace('-', '').trim());
  } catch (error) {
    console.error('LLM suggestion error:', error.response?.data || error.message);
    return [];
  }
};

// API Routes
app.post('/api/auth/register', async (req, res) => {
  try {
    const { username, password, email } = req.body;
    
    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password required' });
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    
    const result = await pool.query(
      'INSERT INTO users (username, password_hash, email) VALUES ($1, $2, $3) RETURNING id, username, email',
      [username, hashedPassword, email]
    );

    const token = jwt.sign(
      { userId: result.rows[0].id, username: result.rows[0].username },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      success: true,
      user: result.rows[0],
      token
    });
  } catch (error) {
    if (error.code === '23505') { // Unique constraint violation
      res.status(400).json({ error: 'Username or email already exists' });
    } else {
      console.error('Registration error:', error);
      res.status(500).json({ error: 'Registration failed' });
    }
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    
    const result = await pool.query(
      'SELECT id, username, password_hash, email FROM users WHERE username = $1',
      [username]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const user = result.rows[0];
    const isValidPassword = await bcrypt.compare(password, user.password_hash);

    if (!isValidPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign(
      { userId: user.id, username: user.username },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      success: true,
      user: { id: user.id, username: user.username, email: user.email },
      token
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Login failed' });
  }
});

app.post('/api/lobbies/create', verifyToken, async (req, res) => {
  try {
    const { scoreLimit = 20, roundLimit = 5 } = req.body;
    const code = generateLobbyCode();
    
    const result = await pool.query(
      'INSERT INTO lobbies (code, leader_id, game_mode, score_limit, round_limit) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [code, req.user.userId, 'multiplayer', scoreLimit, roundLimit]
    );

    const colors = getPlayerColors();
    await pool.query(
      'INSERT INTO lobby_players (lobby_id, user_id, player_name, color, join_order) VALUES ($1, $2, $3, $4, $5)',
      [result.rows[0].id, req.user.userId, req.user.username, colors[0], 1]
    );

    res.json({
      success: true,
      lobby: result.rows[0]
    });
  } catch (error) {
    console.error('Create lobby error:', error);
    res.status(500).json({ error: 'Failed to create lobby' });
  }
});

app.post('/api/lobbies/join', verifyToken, async (req, res) => {
  try {
    const { code } = req.body;
    
    const lobbyResult = await pool.query(
      'SELECT * FROM lobbies WHERE code = $1 AND status = $2',
      [code.toUpperCase(), 'waiting']
    );

    if (lobbyResult.rows.length === 0) {
      return res.status(404).json({ error: 'Lobby not found or game in progress' });
    }

    const lobby = lobbyResult.rows[0];
    
    // Check if player already in lobby
    const existingPlayer = await pool.query(
      'SELECT * FROM lobby_players WHERE lobby_id = $1 AND user_id = $2',
      [lobby.id, req.user.userId]
    );

    if (existingPlayer.rows.length > 0) {
      return res.status(400).json({ error: 'Already in this lobby' });
    }

    // Get current player count
    const playerCount = await pool.query(
      'SELECT COUNT(*) FROM lobby_players WHERE lobby_id = $1',
      [lobby.id]
    );

    if (parseInt(playerCount.rows[0].count) >= 6) {
      return res.status(400).json({ error: 'Lobby is full' });
    }

    const colors = getPlayerColors();
    const joinOrder = parseInt(playerCount.rows[0].count) + 1;
    
    await pool.query(
      'INSERT INTO lobby_players (lobby_id, user_id, player_name, color, join_order) VALUES ($1, $2, $3, $4, $5)',
      [lobby.id, req.user.userId, req.user.username, colors[joinOrder - 1], joinOrder]
    );

    res.json({ success: true, lobby });
  } catch (error) {
    console.error('Join lobby error:', error);
    res.status(500).json({ error: 'Failed to join lobby' });
  }
});

app.get('/api/lobbies/:id', verifyToken, async (req, res) => {
  try {
    const { id } = req.params;
    
    const lobbyResult = await pool.query(`
      SELECT l.*, u.username as leader_username 
      FROM lobbies l 
      LEFT JOIN users u ON l.leader_id = u.id 
      WHERE l.id = $1
    `, [id]);

    if (lobbyResult.rows.length === 0) {
      return res.status(404).json({ error: 'Lobby not found' });
    }

    const playersResult = await pool.query(`
      SELECT lp.*, u.username 
      FROM lobby_players lp 
      LEFT JOIN users u ON lp.user_id = u.id 
      WHERE lp.lobby_id = $1 
      ORDER BY lp.join_order
    `, [id]);

    res.json({
      success: true,
      lobby: lobbyResult.rows[0],
      players: playersResult.rows
    });
  } catch (error) {
    console.error('Get lobby error:', error);
    res.status(500).json({ error: 'Failed to get lobby details' });
  }
});

app.post('/api/prompts/validate', async (req, res) => {
  try {
    const { prompt } = req.body;
    const isValid = await validatePromptWithLLM(prompt);
    res.json({ valid: isValid });
  } catch (error) {
    console.error('Validate prompt error:', error);
    res.status(500).json({ error: 'Validation failed' });
  }
});

app.post('/api/prompts/suggestions', async (req, res) => {
  try {
    const { partialPrompt } = req.body;
    const suggestions = await getSuggestionsForPrompt(partialPrompt);
    res.json({ suggestions });
  } catch (error) {
    console.error('Get suggestions error:', error);
    res.status(500).json({ error: 'Failed to get suggestions' });
  }
});

// Socket.IO connection handling
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  socket.on('join-lobby', async (data) => {
    try {
      const { lobbyId, userId } = data;
      socket.join(lobbyId);
      
      // Get updated lobby state
      const lobbyResult = await pool.query(`
        SELECT l.*, u.username as leader_username 
        FROM lobbies l 
        LEFT JOIN users u ON l.leader_id = u.id 
        WHERE l.id = $1
      `, [lobbyId]);

      const playersResult = await pool.query(`
        SELECT lp.*, u.username 
        FROM lobby_players lp 
        LEFT JOIN users u ON lp.user_id = u.id 
        WHERE lp.lobby_id = $1 
        ORDER BY lp.join_order
      `, [lobbyId]);

      io.to(lobbyId).emit('lobby-updated', {
        lobby: lobbyResult.rows[0],
        players: playersResult.rows
      });
    } catch (error) {
      console.error('Join lobby socket error:', error);
      socket.emit('error', { message: 'Failed to join lobby' });
    }
  });

  socket.on('start-game', async (data) => {
    try {
      const { lobbyId, userId } = data;
      
      // Verify user is lobby leader
      const lobby = await pool.query(
        'SELECT * FROM lobbies WHERE id = $1 AND leader_id = $2',
        [lobbyId, userId]
      );

      if (lobby.rows.length === 0) {
        socket.emit('error', { message: 'Only lobby leader can start game' });
        return;
      }

      // Check minimum players
      const playerCount = await pool.query(
        'SELECT COUNT(*) FROM lobby_players WHERE lobby_id = $1',
        [lobbyId]
      );

      if (parseInt(playerCount.rows[0].count) < 2) {
        socket.emit('error', { message: 'Need at least 2 players to start' });
        return;
      }

      // Update lobby status
      await pool.query(
        'UPDATE lobbies SET status = $1, current_phase = $2 WHERE id = $3',
        ['in_progress', 'prompting', lobbyId]
      );

      // Create first round
      await pool.query(
        'INSERT INTO rounds (lobby_id, round_number, prompter_id) VALUES ($1, $2, $3)',
        [lobbyId, 1, userId]
      );

      io.to(lobbyId).emit('game-started', { 
        currentRound: 1, 
        phase: 'prompting', 
        prompterId: userId 
      });

    } catch (error) {
      console.error('Start game error:', error);
      socket.emit('error', { message: 'Failed to start game' });
    }
  });

  socket.on('submit-prompt', async (data) => {
    try {
      const { lobbyId, userId, prompt } = data;
      
      // Validate prompt
      const isValid = await validatePromptWithLLM(prompt);
      if (!isValid) {
        socket.emit('error', { message: 'Invalid prompt for trivia game' });
        return;
      }

      // Generate answers
      const answers = await generateAnswersWithLLM(prompt);
      
      // Update round
      await pool.query(
        'UPDATE rounds SET prompt_text = $1, llm_answers = $2, phase = $3 WHERE lobby_id = $4 AND round_number = (SELECT current_round FROM lobbies WHERE id = $4)',
        [prompt, JSON.stringify(answers), 'guessing', lobbyId]
      );

      // Update lobby phase
      await pool.query(
        'UPDATE lobbies SET current_phase = $1 WHERE id = $2',
        ['guessing', lobbyId]
      );

      io.to(lobbyId).emit('prompt-submitted', { 
        prompt, 
        phase: 'guessing',
        totalAnswers: 5 
      });

    } catch (error) {
      console.error('Submit prompt error:', error);
      socket.emit('error', { message: 'Failed to process prompt' });
    }
  });

  socket.on('submit-guess', async (data) => {
    try {
      const { lobbyId, userId, guess } = data;
      
      // Get current round
      const roundResult = await pool.query(`
        SELECT r.*, l.current_round 
        FROM rounds r 
        JOIN lobbies l ON r.lobby_id = l.id 
        WHERE r.lobby_id = $1 AND r.round_number = l.current_round
      `, [lobbyId]);

      if (roundResult.rows.length === 0) {
        socket.emit('error', { message: 'No active round found' });
        return;
      }

      const round = roundResult.rows[0];
      const answers = JSON.parse(round.llm_answers);

      // Check for duplicate guesses
      const existingGuesses = await pool.query(
        'SELECT guess_text FROM guesses WHERE round_id = $1',
        [round.id]
      );

      const previousGuesses = existingGuesses.rows.map(row => row.guess_text.toLowerCase());
      
      // Check if guess matches any answer
      let matchedIndex = -1;
      let pointsEarned = 0;

      for (let i = 0; i < answers.length; i++) {
        const answer = answers[i];
        const allAnswers = [answer.answer, ...answer.synonyms];
        
        for (const possibleAnswer of allAnswers) {
          if (isGuessClose(guess, possibleAnswer)) {
            // Check if this answer was already guessed
            const alreadyGuessed = previousGuesses.some(prevGuess => 
              isGuessClose(prevGuess, possibleAnswer)
            );
            
            if (!alreadyGuessed) {
              matchedIndex = i;
              pointsEarned = 5 - i; // 5 points for first, 4 for second, etc.
              break;
            }
          }
        }
        
        if (matchedIndex !== -1) break;
      }

      // Get player info
      const playerResult = await pool.query(
        'SELECT * FROM lobby_players WHERE lobby_id = $1 AND user_id = $2',
        [lobbyId, userId]
      );

      if (playerResult.rows.length === 0) {
        socket.emit('error', { message: 'Player not found in lobby' });
        return;
      }

      const player = playerResult.rows[0];

      // Get guess order
      const guessCount = await pool.query(
        'SELECT COUNT(*) FROM guesses WHERE round_id = $1',
        [round.id]
      );

      const guessOrder = parseInt(guessCount.rows[0].count) + 1;

      // Save guess
      await pool.query(
        'INSERT INTO guesses (round_id, player_id, guess_text, matched_answer_index, points_earned, guess_order) VALUES ($1, $2, $3, $4, $5, $6)',
        [round.id, player.id, guess, matchedIndex, pointsEarned, guessOrder]
      );

      // Update player score
      if (pointsEarned > 0) {
        await pool.query(
          'UPDATE lobby_players SET score = score + $1 WHERE id = $2',
          [pointsEarned, player.id]
        );
      }

      // Get all guesses for this round
      const allGuesses = await pool.query(`
        SELECT g.*, lp.player_name, lp.color 
        FROM guesses g 
        JOIN lobby_players lp ON g.player_id = lp.id 
        WHERE g.round_id = $1 
        ORDER BY g.guess_order
      `, [round.id]);

      io.to(lobbyId).emit('guess-submitted', {
        playerId: userId,
        playerName: player.player_name,
        guess,
        pointsEarned,
        allGuesses: allGuesses.rows
      });

      // Check if round should end (all answers found or max guesses reached)
      const correctGuesses = allGuesses.rows.filter(g => g.points_earned > 0);
      if (correctGuesses.length === 5 || allGuesses.rows.length >= 20) { // Max 20 guesses per round
        await endRound(lobbyId, round.id);
      }

    } catch (error) {
      console.error('Submit guess error:', error);
      socket.emit('error', { message: 'Failed to process guess' });
    }
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

// Helper function to end a round
const endRound = async (lobbyId, roundId) => {
  try {
    // Mark round as completed
    await pool.query(
      'UPDATE rounds SET completed_at = NOW() WHERE id = $1',
      [roundId]
    );

    // Get round results
    const roundResult = await pool.query(`
      SELECT r.*, l.current_round, l.round_limit, l.score_limit
      FROM rounds r 
      JOIN lobbies l ON r.lobby_id = l.id 
      WHERE r.id = $1
    `, [roundId]);

    const round = roundResult.rows[0];
    const answers = JSON.parse(round.llm_answers);

    // Get all guesses with results
    const guessesResult = await pool.query(`
      SELECT g.*, lp.player_name, lp.color 
      FROM guesses g 
      JOIN lobby_players lp ON g.player_id = lp.id 
      WHERE g.round_id = $1 
      ORDER BY g.guess_order
    `, [roundId]);

    // Get updated scores
    const scoresResult = await pool.query(`
      SELECT lp.*, u.username 
      FROM lobby_players lp 
      LEFT JOIN users u ON lp.user_id = u.id 
      WHERE lp.lobby_id = $1 
      ORDER BY lp.score DESC, lp.join_order
    `, [lobbyId]);

    io.to(lobbyId).emit('round-ended', {
      roundNumber: round.round_number,
      answers,
      guesses: guessesResult.rows,
      scores: scoresResult.rows
    });

    // Check if game should end
    const maxScore = scoresResult.rows.length > 0 ? scoresResult.rows[0].score : 0;
    const shouldEndGame = maxScore >= round.score_limit || round.current_round >= round.round_limit;

    if (shouldEndGame) {
      await pool.query(
        'UPDATE lobbies SET status = $1 WHERE id = $2',
        ['completed', lobbyId]
      );

      io.to(lobbyId).emit('game-ended', {
        winner: scoresResult.rows[0],
        finalScores: scoresResult.rows
      });
    } else {
      // Start next round
      const nextRound = round.current_round + 1;
      
      // Find player with lowest score to be next prompter
      const nextPrompter = scoresResult.rows[scoresResult.rows.length - 1];
      
      await pool.query(
        'UPDATE lobbies SET current_round = $1, current_phase = $2 WHERE id = $3',
        [nextRound, 'prompting', lobbyId]
      );

      await pool.query(
        'INSERT INTO rounds (lobby_id, round_number, prompter_id) VALUES ($1, $2, $3)',
        [lobbyId, nextRound, nextPrompter.user_id]
      );

      io.to(lobbyId).emit('next-round-started', {
        roundNumber: nextRound,
        prompterId: nextPrompter.user_id,
        prompterName: nextPrompter.player_name
      });
    }

  } catch (error) {
    console.error('End round error:', error);
  }
};

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Start server
const PORT = process.env.PORT || 3000;
server.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on port ${PORT}`);
});

module.exports = { app, server };
