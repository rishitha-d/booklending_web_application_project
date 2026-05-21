import { useEffect, useRef } from 'react';
import { io } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

export function useSocket(onBooks, onBorrowings) {
  const socketRef = useRef(null);

  useEffect(() => {
    const socket = io(SOCKET_URL, { transports: ['websocket', 'polling'] });
    socketRef.current = socket;

    socket.on('books_changed', () => onBooks?.());
    socket.on('borrowings_changed', () => onBorrowings?.());

    return () => socket.disconnect();
  }, [onBooks, onBorrowings]);

  return socketRef;
}
