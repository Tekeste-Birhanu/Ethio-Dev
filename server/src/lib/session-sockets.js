export function closeSessionSockets(socketsByUserId, sessionId) {
  if (!sessionId) return 0

  return closeMatchingSockets(
    socketsByUserId,
    (socket) => socket.sessionId === sessionId,
    'Session ended',
  )
}

export function closeUserSockets(socketsByUserId, userId) {
  if (!userId) return 0

  return closeMatchingSockets(
    socketsByUserId,
    (socket) => socket.user?.id === userId,
    'Sessions ended',
  )
}

function closeMatchingSockets(socketsByUserId, matches, reason) {
  let closedCount = 0
  for (const sockets of socketsByUserId.values()) {
    for (const socket of sockets) {
      if (!matches(socket)) continue
      socket.close(4401, reason)
      closedCount += 1
    }
  }
  return closedCount
}

export function closeSocketAtSessionExpiry(socket, expiresAt) {
  const delay = Math.max(0, new Date(expiresAt).getTime() - Date.now())
  const timer = setTimeout(() => socket.close(4401, 'Session expired'), delay)
  timer.unref?.()
  if (typeof socket.once === 'function') {
    socket.once('close', () => clearTimeout(timer))
  } else {
    socket.addEventListener('close', () => clearTimeout(timer), { once: true })
  }
  return timer
}
