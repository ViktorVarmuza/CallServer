const socket = io('/');
const videoGrid = document.getElementById('video-grid');

const myPeer = new Peer(undefined);
const myVideo = document.createElement('video');
myVideo.muted = true;

const peers = {}; // peerId -> call
let myStream = null;
let myPeerId = null;

/* =========================
   GET USER MEDIA
========================= */
navigator.mediaDevices.getUserMedia({
    video: true,
    audio: true
}).then(stream => {
    myStream = stream;

    // čekáme na peer id
    myPeer.on('open', id => {
        myPeerId = id;

        addVideoStream(myVideo, stream, 'Ty', id);
        socket.emit('join-room', ROOM_ID, id);
    });

    /* =========================
       INCOMING CALL
    ========================= */
    myPeer.on('call', call => {
        call.answer(stream);

        const video = document.createElement('video');

        call.on('stream', userVideoStream => {
            addVideoStream(video, userVideoStream, 'user', call.peer);
        });

        call.on('close', () => {
            removeVideo(call.peer);
        });

        peers[call.peer] = call;
    });

}).catch(err => {
    console.error('getUserMedia error:', err);
});

/* =========================
   EXISTING USERS
========================= */
socket.on('existing-users', users => {
    users.forEach(userId => {
        connectToNewUser(userId);
    });
});

/* =========================
   USER DISCONNECTED
========================= */
socket.on('user-disconnected', userId => {
    if (peers[userId]) {
        peers[userId].close();
        delete peers[userId];
    }
    removeVideo(userId);
});

/* =========================
   CONNECT TO USER
========================= */
function connectToNewUser(userId) {
    if (!myStream || peers[userId]) return;

    const call = myPeer.call(userId, myStream);
    const video = document.createElement('video');

    call.on('stream', userVideoStream => {
        addVideoStream(video, userVideoStream, 'user', userId);
    });

    call.on('close', () => {
        removeVideo(userId);
    });

    peers[userId] = call;
}

/* =========================
   ADD VIDEO TILE
========================= */
function addVideoStream(video, stream, username, peerId) {
    if (document.querySelector(`[data-peer-id="${peerId}"]`)) return;

    video.srcObject = stream;
    video.playsInline = true;
    video.autoplay = true;

    const videoTile = document.createElement('div');
    videoTile.className = 'video-tile';
    videoTile.dataset.peerId = peerId;

    const nameTag = document.createElement('span');
    nameTag.className = 'username';
    nameTag.innerText = username;

    video.addEventListener('loadedmetadata', () => {
        video.play();
    });

    videoTile.append(video);
    videoTile.append(nameTag);
    videoGrid.append(videoTile);
}

/* =========================
   REMOVE VIDEO TILE
========================= */
function removeVideo(peerId) {
    const tile = document.querySelector(`[data-peer-id="${peerId}"]`);
    if (tile) tile.remove();
}
