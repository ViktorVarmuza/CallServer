const express = require('express');
const app = express();
const server = require('http').Server(app);
const io = require('socket.io')(server);
const { v4: uuidV4 } = require('uuid');

app.set('view engine', 'ejs');
app.use(express.static('public'));

app.get('/', (req, res) => {
    res.redirect(`/${uuidV4()}`);
});

app.get('/:room', (req, res) => {
    res.render('room', { roomId: req.params.room });
});

io.on('connection', socket => {

    socket.on('join-room', (roomId, peerId) => {
        socket.join(roomId);

        socket.peerId = peerId;
        socket.roomId = roomId;

        // získáme peerId všech ostatních v místnosti
        const peers = [];
        const room = io.sockets.adapter.rooms.get(roomId);

        if (room) {
            for (const socketId of room) {
                const s = io.sockets.sockets.get(socketId);
                if (s && s.peerId && s.peerId !== peerId) {
                    peers.push(s.peerId);
                }
            }
        }

        // pošleme peerId, ne socketId
        socket.emit('existing-users', peers);

        socket.to(roomId).emit('user-connected', peerId);
    });

    socket.on('disconnect', () => {
        if (socket.roomId && socket.peerId) {
            socket.to(socket.roomId).emit('user-disconnected', socket.peerId);
        }
    });
});


server.listen(3000, () => {
    console.log('Server running on port 3000');
});
