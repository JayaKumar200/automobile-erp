import { io, type Socket } from 'socket.io-client'
import { API_BASE_URL } from '@/lib/utils'

export function createErpSocket(token: string): Socket {
  return io(API_BASE_URL, {
    auth: { token },
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: 10,
    reconnectionDelay: 1500,
  })
}
