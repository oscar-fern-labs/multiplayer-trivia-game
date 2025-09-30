const io = require('socket.io-client');

const socket = io('https://trivia-backend-morphvm-oe7bhhch.http.cloud.morph.so', {
  transports: ['websocket']
});

socket.on('connect', () => {
  console.log('✅ WebSocket connected successfully');
  console.log('Socket ID:', socket.id);
  
  // Test joining a lobby
  socket.emit('join-lobby', {
    lobbyId: '960db339-8115-4b3a-9374-f0b45ff34731',
    userId: '913f32c6-1d1e-4680-ba79-09a0088c292f'
  });
  
  setTimeout(() => {
    console.log('✅ WebSocket test completed');
    socket.disconnect();
    process.exit(0);
  }, 3000);
});

socket.on('lobby-updated', (data) => {
  console.log('✅ Received lobby-updated event:', data);
});

socket.on('error', (error) => {
  console.log('❌ WebSocket error:', error);
});

socket.on('connect_error', (error) => {
  console.log('❌ WebSocket connection error:', error);
});

console.log('Testing WebSocket connection...');
