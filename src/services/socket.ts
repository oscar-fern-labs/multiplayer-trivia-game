import { io, Socket } from 'socket.io-client';
import { BASE_URL } from './api';
import { WebSocketEvents } from '../types';

class SocketService {
  private socket: Socket | null = null;
  private listeners: Map<string, Function[]> = new Map();

  connect(): Socket {
    if (this.socket?.connected) {
      return this.socket;
    }

    this.socket = io(BASE_URL, {
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });

    this.socket.on('connect', () => {
      console.log('Connected to WebSocket server');
    });

    this.socket.on('disconnect', (reason) => {
      console.log('Disconnected from WebSocket server:', reason);
    });

    this.socket.on('connect_error', (error) => {
      console.error('WebSocket connection error:', error);
    });

    return this.socket;
  }

  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.listeners.clear();
    }
  }

  emit<T extends keyof WebSocketEvents>(event: T, data: WebSocketEvents[T]): void {
    if (this.socket?.connected) {
      this.socket.emit(event, data);
    } else {
      console.warn('Socket not connected, cannot emit event:', event);
    }
  }

  on<T extends keyof WebSocketEvents>(
    event: T,
    callback: (data: WebSocketEvents[T]) => void
  ): void {
    if (!this.socket) return;
    
    this.socket.on(event as string, callback);
    
    // Store listener for cleanup
    if (!this.listeners.has(event as string)) {
      this.listeners.set(event as string, []);
    }
    this.listeners.get(event as string)?.push(callback);
  }

  off<T extends keyof WebSocketEvents>(
    event: T,
    callback?: (data: WebSocketEvents[T]) => void
  ): void {
    if (!this.socket) return;
    
    if (callback) {
      this.socket.off(event as string, callback);
      
      // Remove from stored listeners
      const eventListeners = this.listeners.get(event as string);
      if (eventListeners) {
        const index = eventListeners.indexOf(callback);
        if (index > -1) {
          eventListeners.splice(index, 1);
        }
      }
    } else {
      this.socket.off(event as string);
      this.listeners.delete(event as string);
    }
  }

  // Convenience methods for common events
  joinLobby(lobbyId: string, userId: string): void {
    this.emit('join-lobby', { lobbyId, userId });
  }

  startGame(lobbyId: string, userId: string): void {
    this.emit('start-game', { lobbyId, userId });
  }

  submitPrompt(lobbyId: string, userId: string, prompt: string): void {
    this.emit('submit-prompt', { lobbyId, userId, prompt });
  }

  submitGuess(lobbyId: string, userId: string, guess: string): void {
    this.emit('submit-guess', { lobbyId, userId, guess });
  }

  isConnected(): boolean {
    return this.socket?.connected ?? false;
  }
}

export const socketService = new SocketService();
export default socketService;
