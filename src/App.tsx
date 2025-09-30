import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { GameProvider } from './contexts/GameContext';

// Screens
import Home from './components/Screens/Home';
import Auth from './components/Screens/Auth';
import HotseatSetup from './components/Screens/HotseatSetup';
import CreateLobby from './components/Screens/CreateLobby';
import JoinLobby from './components/Screens/JoinLobby';
import Lobby from './components/Screens/Lobby';
import Game from './components/Screens/Game';
import GameEnd from './components/Screens/GameEnd';

function App() {
  return (
    <AuthProvider>
      <GameProvider>
        <Router>
          <div className="App">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/login" element={<Auth />} />
              <Route path="/hotseat-setup" element={<HotseatSetup />} />
              <Route path="/create-lobby" element={<CreateLobby />} />
              <Route path="/join-lobby" element={<JoinLobby />} />
              <Route path="/lobby/:id" element={<Lobby />} />
              <Route path="/game" element={<Game />} />
              <Route path="/game-end" element={<GameEnd />} />
            </Routes>
          </div>
        </Router>
      </GameProvider>
    </AuthProvider>
  );
}

export default App;
