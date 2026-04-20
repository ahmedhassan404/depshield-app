const scanRoom = (scanId) => String(scanId || '').trim();

/**
 * @param {import('socket.io').Server} io
 */
function attachScanNamespace(io) {
  const nsp = io.of('/scan');

  nsp.on('connection', (socket) => {
    socket.on('join-scan', (scanId) => {
      const room = scanRoom(scanId);
      if (!room || room.length > 128) {
        socket.emit('scan:error', {
          scanId: scanId || null,
          phase: 'INIT',
          error: 'Invalid scanId for join-scan',
          progress: 0,
        });
        return;
      }
      socket.join(room);
    });
  });
}

module.exports = { attachScanNamespace, scanRoom };
