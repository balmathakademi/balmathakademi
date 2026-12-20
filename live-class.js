// =========================================================================
// BALMATH CANLI SINIF (1-3 KİŞİ WebRTC) + MATEMATİK TAHTASI (PAKET 1 + 2)
// =========================================================================
const BM_ICE_SERVERS = {
    iceServers: [
        { urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302', 'stun:stun2.l.google.com:19302'] }
    ]
};

const BM_SHAPE_TYPES = ['line', 'dashed', 'arrow', 'rect', 'circle', 'triangle', 'rightTriangle', 'numberLine'];

const bmInkCanvas = document.createElement('canvas');
bmInkCanvas.width = 1600;
bmInkCanvas.height = 1000;

let bmLiveState = {
    active: false,
    roomId: null,
    myUid: null,
    myName: '',
    mySessionId: null,
    isStaff: false,
    // Medya
    localStream: null,
    screenStream: null,
    micEnabled: true,
    camEnabled: true,
    audioOnly: false,
    videosHidden: false,
    peers: {},
    unsubs: [],
    heartbeatTimer: null,
    lessonTimerInterval: null,
    startedAt: null,
    // Tahta
    allowStudentDraw: false,
    bgMode: 'grid',
    totalPages: 1,
    teacherPage: 1,
    viewPage: 1,
    followTeacher: true,
    pageImages: {},
    strokes: [],
    redoStack: {},
    deletingIds: new Set(),
    // Aktif Araç
    tool: 'pen',
    lastShape: 'line',
    color: '#0f172a',
    width: 3.8,
    eraserSize: 34,
    penOnly: false,
    // Çizim / Sürükleme / Lazer
    isDrawing: false,
    currentStroke: null,
    dragImgState: null,
    laser: null,
    laserTimeout: null,
    lastLaserSend: 0,
    eventsBound: false,
    // Paket 2 (Zoom, Kement, Metin, Sohbet)
    zoom: 1,
    panX: 0,
    panY: 0,
    activePointers: new Map(),
    pinchState: null,
    lassoPoly: null,
    selectedStrokeIds: [],
    lassoDrag: null,
    pendingTextPt: null,
    chatMessages: [],
    chatOpen: false,
    unreadChatCount: 0,
    lastSeenChatTs: 0,
    toastTimer: null
};

function clearWbCanvasDisplay() {
    const canvas = document.getElementById('bm-wb-canvas');
    if (canvas) {
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    const inkCtx = bmInkCanvas.getContext('2d');
    inkCtx.clearRect(0, 0, bmInkCanvas.width, bmInkCanvas.height);

    const localVid = document.getElementById('bm-local-video');
    if (localVid) localVid.srcObject = null;

    const timerEl = document.getElementById('bm-live-timer');
    if (timerEl) timerEl.innerText = '00:00';
    const pageLbl = document.getElementById('bm-page-label');
    if (pageLbl) pageLbl.innerText = '1/1';
    const countEl = document.getElementById('bm-live-count');
    if (countEl) countEl.innerText = '0/3 Öğrenci';
    document.getElementById('bm-q-controls')?.classList.add('hidden');
}

// ---------------- ODAYA GİRİŞ & ÇIKIŞ ----------------
async function openBalMathLiveClass(customRoomId = null) {
    const authUser = auth.currentUser;
    if (!authUser) {
        alert("Canlı sınıfa katılmak için önce oturum açmalısınız.");
        return;
    }

    if (bmLiveState.heartbeatTimer) { clearInterval(bmLiveState.heartbeatTimer); bmLiveState.heartbeatTimer = null; }
    if (bmLiveState.lessonTimerInterval) { clearInterval(bmLiveState.lessonTimerInterval); bmLiveState.lessonTimerInterval = null; }
    if (bmLiveState.laserTimeout) { clearTimeout(bmLiveState.laserTimeout); bmLiveState.laserTimeout = null; }
    bmLiveState.unsubs.forEach(u => { try { u(); } catch (_) {} });
    bmLiveState.unsubs = [];
    Object.keys(bmLiveState.peers).forEach(uid => cleanupBmPeer(uid));

    const isStaff = !!(isFounderAdmin || loggedInTeacher);
    const myName = isFounderAdmin
        ? "Furkan Hoca"
        : (loggedInTeacher ? loggedInTeacher.name : (loggedInStudent ? loggedInStudent.name : "Katılımcı"));

    let roomId = customRoomId;
    if (!roomId) {
        if (isFounderAdmin) roomId = "room_furkan_admin";
        else if (loggedInTeacher && loggedInTeacher.id) roomId = "room_" + loggedInTeacher.id;
        else if (loggedInStudent) {
            const tid = loggedInStudent.mathTeacherId || loggedInStudent.coachId || "furkan_admin";
            roomId = "room_" + tid;
        } else {
            roomId = "room_" + authUser.uid;
        }
    }

    bmLiveState.active = true;
    bmLiveState.roomId = roomId;
    bmLiveState.myUid = authUser.uid;
    bmLiveState.myName = myName;
    bmLiveState.mySessionId = Math.random().toString(36).substring(2, 9);
    bmLiveState.isStaff = isStaff;
    bmLiveState.strokes = [];
    bmLiveState.pageImages = {};
    bmLiveState.redoStack = {};
    bmLiveState.deletingIds.clear();
    bmLiveState.currentStroke = null;
    bmLiveState.dragImgState = null;
    bmLiveState.isDrawing = false;
    bmLiveState.bgMode = 'grid';
    bmLiveState.allowStudentDraw = false;
    bmLiveState.viewPage = 1;
    bmLiveState.teacherPage = 1;
    bmLiveState.totalPages = 1;
    bmLiveState.followTeacher = true;
    bmLiveState.audioOnly = false;
    bmLiveState.videosHidden = false;
    bmLiveState.tool = 'pen';
    bmLiveState.startedAt = null;
    bmLiveState.laser = null;

    clearWbCanvasDisplay();
    initBmPaket2State();
    document.getElementById('bm-remote-videos').innerHTML = '';

    document.getElementById('balmath-live-modal').classList.remove('hidden');
    document.body.style.overflow = 'hidden';
    document.getElementById('bm-local-label').innerText = myName + " (Sen)";
    document.getElementById('bm-teacher-tools').classList.toggle('hidden', !isStaff);
    document.getElementById('bm-btn-addpage')?.classList.toggle('hidden', !isStaff);
    document.getElementById('bm-btn-clear-page')?.classList.toggle('hidden', !isStaff);
    document.getElementById('bm-btn-follow')?.classList.toggle('hidden', isStaff);
    document.getElementById('bm-videos-panel')?.classList.remove('hidden');
    setBmStatus("Bağlanıyor...");
    updateWbToolHighlights();

    if (!bmLiveState.eventsBound) {
        bindWbCanvasEvents();
        bmLiveState.eventsBound = true;
    }

    // 1. Kamera & Mikrofon
    try {
        bmLiveState.localStream = await navigator.mediaDevices.getUserMedia({
            video: { width: { ideal: 640 }, height: { ideal: 360 }, facingMode: "user" },
            audio: { echoCancellation: true, noiseSuppression: true }
        });
        bmLiveState.micEnabled = true;
        bmLiveState.camEnabled = true;
    } catch (e1) {
        try {
            bmLiveState.localStream = await navigator.mediaDevices.getUserMedia({ video: false, audio: true });
            bmLiveState.micEnabled = true;
            bmLiveState.camEnabled = false;
        } catch (e2) {
            bmLiveState.localStream = new MediaStream();
            bmLiveState.micEnabled = false;
            bmLiveState.camEnabled = false;
        }
    }

    document.getElementById('bm-local-video').srcObject = bmLiveState.localStream;
    updateBmMediaButtons();

    const roomRef = db.collection("live_rooms").doc(roomId);

    // 2. Öğretmen sadece kendi odasını başlatır
    if (isStaff) {
        try {
            const existingSnap = await roomRef.get();
            const existing = existingSnap.exists ? existingSnap.data() : {};
            const [strokesCheck, pagesCheck] = await Promise.all([
                roomRef.collection("strokes").limit(1).get().catch(() => ({ empty: true })),
                roomRef.collection("pages").limit(1).get().catch(() => ({ empty: true }))
            ]);
            const hasOldContent = !strokesCheck.empty || !pagesCheck.empty || (existing.totalPages || 1) > 1;
            const now = Date.now();

            let startFresh = true;
            if (existing.active && hasOldContent) {
                startFresh = confirm(
                    "Kendi odanızda önceki dersten kalan çizim/sayfa bulundu.\n\n" +
                    "• TAMAM: Sıfırdan temiz yeni ders başlat\n" +
                    "• İPTAL: Kaldığınız yerden devam et"
                );
            }

            if (startFresh) {
                setBmStatus("Tahta sıfırlanıyor...");
                await resetBalMathRoomData(roomId);
                bmLiveState.startedAt = now;
                bmLiveState.bgMode = 'grid';
                bmLiveState.allowStudentDraw = false;
                bmLiveState.viewPage = 1;
                bmLiveState.teacherPage = 1;
                bmLiveState.totalPages = 1;
                await roomRef.set({
                    active: true,
                    teacherName: myName,
                    bgMode: 'grid',
                    allowStudentDraw: false,
                    currentPage: 1,
                    totalPages: 1,
                    startedAt: now,
                    laser: null,
                    updatedAt: now
                }, { merge: true });
            } else {
                bmLiveState.viewPage = existing.currentPage || 1;
                bmLiveState.startedAt = existing.startedAt || now;
                await roomRef.set({
                    active: true,
                    teacherName: myName,
                    startedAt: existing.startedAt || now,
                    updatedAt: now
                }, { merge: true });
            }
        } catch (err) {
            console.error("Canlı oda başlatma hatası:", err);
            alert("Canlı ders odası başlatılamadı (Yetki veya bağlantı hatası): " + (err.message || err));
            await closeBalMathLiveClass(true);
            return;
        }
    }

    // 3. Katılımcı varlığı (heartbeat)
    const myPartRef = roomRef.collection("participants").doc(authUser.uid);
    const writePresence = () => myPartRef.set({
        uid: authUser.uid,
        name: myName,
        role: isStaff ? 'teacher' : 'student',
        sessionId: bmLiveState.mySessionId,
        lastSeen: Date.now()
    }, { merge: true }).catch(() => {});

    await writePresence();
    bmLiveState.heartbeatTimer = setInterval(writePresence, 15000);
    bmLiveState.lessonTimerInterval = setInterval(updateBmLessonTimer, 1000);

    // 4. Oda ayarlarını, sayfayı ve lazer işaretçiyi dinle
    bmLiveState.unsubs.push(
        roomRef.onSnapshot((doc) => {
            if (!doc.exists) {
                setBmStatus("Öğretmen bekleniyor...");
                return;
            }
            const data = doc.data();
            bmLiveState.allowStudentDraw = !!data.allowStudentDraw;
            bmLiveState.bgMode = data.bgMode || 'grid';
            bmLiveState.totalPages = Math.max(1, data.totalPages || 1);
            bmLiveState.teacherPage = Math.max(1, data.currentPage || 1);
            if (data.startedAt) bmLiveState.startedAt = data.startedAt;

            if (!bmLiveState.isStaff && bmLiveState.followTeacher) {
                bmLiveState.viewPage = bmLiveState.teacherPage;
            } else if (bmLiveState.isStaff && !bmLiveState.viewPage) {
                bmLiveState.viewPage = bmLiveState.teacherPage;
            }

            if (data.laser && data.laser.t && (Date.now() - data.laser.t < 2000)) {
                if (data.laser.uid !== bmLiveState.myUid || !bmLiveState.laser || data.laser.t > bmLiveState.laser.t) {
                    bmLiveState.laser = data.laser;
                    scheduleLaserFade();
                }
            }

            updateWbUiFromRoom();
            updateBmLessonTimer();
            renderWbCanvas();
            setBmStatus(data.active ? `${data.teacherName || myName} · Canlı` : "Oda Hazır");
        })
    );

    // 5. Sayfa bazlı soru fotoğraflarını dinle
    bmLiveState.unsubs.push(
        roomRef.collection("pages").onSnapshot((snap) => {
            const nextMap = {};
            snap.forEach(doc => {
                const pNum = parseInt(doc.id.replace('page_', ''), 10);
                if (isNaN(pNum)) return;
                const d = doc.data();
                if (!d.data) return;
                const prev = bmLiveState.pageImages[pNum];
                if (prev && prev.data === d.data && prev.imgObj) {
                    nextMap[pNum] = { ...d, imgObj: prev.imgObj };
                } else {
                    const entry = { ...d, imgObj: null };
                    const img = new Image();
                    if (!d.data.startsWith('data:')) img.crossOrigin = 'anonymous';
                    img.onload = () => {
                        entry.imgObj = img;
                        renderWbCanvas();
                    };
                    img.src = d.data;
                    nextMap[pNum] = entry;
                }
            });
            bmLiveState.pageImages = nextMap;
            updateQuestionControlsUi();
            renderWbCanvas();
        })
    );

    // 6. Tahta çizimlerini dinle
    bmLiveState.unsubs.push(
        roomRef.collection("strokes").orderBy("createdAt", "asc").onSnapshot((snap) => {
            bmLiveState.strokes = snap.docs.map(d => ({ id: d.id, ...d.data() }));
            renderWbCanvas();
        })
    );

    // 6.5. Ders içi sohbet ve hızlı tepkileri dinle
    bmLiveState.unsubs.push(
        roomRef.collection("chat").orderBy("createdAt", "asc").onSnapshot((snap) => {
            const msgs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
            handleBmChatSnapshot(msgs);
        }, () => {})
    );

    // 7. Katılımcıları dinle & WebRTC kur (en fazla 3 kişi)
    bmLiveState.unsubs.push(
        roomRef.collection("participants").onSnapshot((snap) => {
            const now = Date.now();
            const activeOthers = [];
            snap.forEach(doc => {
                const p = doc.data();
                if (now - (p.lastSeen || 0) < 50000 && p.uid !== bmLiveState.myUid) {
                    activeOthers.push(p);
                }
            });

            const allowedOthers = activeOthers.slice(0, 3); // 1 öğretmen + 3 öğrenci = toplam 4 kişi
            const studentCount = allowedOthers.filter(p => p.role === 'student').length + (bmLiveState.isStaff ? 0 : 1);
            document.getElementById('bm-live-count').innerText = `${studentCount}/3 Öğrenci`;

            const activeIds = new Set(allowedOthers.map(p => p.uid));
            Object.keys(bmLiveState.peers).forEach(uid => {
                if (!activeIds.has(uid)) cleanupBmPeer(uid);
            });

            allowedOthers.forEach(remote => {
                const existing = bmLiveState.peers[remote.uid];
                if (existing && existing.sessionId !== remote.sessionId) cleanupBmPeer(remote.uid);
                if (!bmLiveState.peers[remote.uid]) connectToBmPeer(roomRef, remote);
            });
        })
    );

    renderWbCanvas();
}

function connectToBmPeer(roomRef, remote) {
    const myKey = `${bmLiveState.myUid}_${bmLiveState.mySessionId}`;
    const remoteKey = `${remote.uid}_${remote.sessionId}`;
    const pairId = [myKey, remoteKey].sort().join('__');
    const isOfferer = bmLiveState.myUid < remote.uid;

    const pc = new RTCPeerConnection(BM_ICE_SERVERS);
    const peerObj = { pc, unsubs: [], queue: [], sessionId: remote.sessionId };
    bmLiveState.peers[remote.uid] = peerObj;

    if (bmLiveState.localStream) {
        bmLiveState.localStream.getTracks().forEach(track => pc.addTrack(track, bmLiveState.localStream));
    }

    const remoteStream = new MediaStream();
    pc.ontrack = (event) => {
        event.streams[0].getTracks().forEach(t => remoteStream.addTrack(t));
        attachRemoteVideo(remote.uid, remote.name, remoteStream);
    };

    const connRef = roomRef.collection("connections").doc(pairId);
    const myCandCol = connRef.collection(isOfferer ? "offerCandidates" : "answerCandidates");
    const remoteCandCol = connRef.collection(isOfferer ? "answerCandidates" : "offerCandidates");

    pc.onicecandidate = (event) => {
        if (event.candidate) myCandCol.add(event.candidate.toJSON()).catch(() => {});
    };

    const flushCandidates = async () => {
        while (peerObj.queue.length > 0 && pc.remoteDescription) {
            const c = peerObj.queue.shift();
            await pc.addIceCandidate(new RTCIceCandidate(c)).catch(() => {});
        }
    };

    peerObj.unsubs.push(
        remoteCandCol.onSnapshot((snap) => {
            snap.docChanges().forEach(change => {
                if (change.type === 'added') {
                    const data = change.doc.data();
                    if (pc.remoteDescription) pc.addIceCandidate(new RTCIceCandidate(data)).catch(() => {});
                    else peerObj.queue.push(data);
                }
            });
        })
    );

    if (isOfferer) {
        pc.createOffer({ offerToReceiveAudio: true, offerToReceiveVideo: true })
            .then(offer => pc.setLocalDescription(offer).then(() => offer))
            .then(offer => connRef.set({ offer: { type: offer.type, sdp: offer.sdp }, createdAt: Date.now() }))
            .catch(err => console.error("Offer hatası:", err));

        peerObj.unsubs.push(
            connRef.onSnapshot(async (doc) => {
                const data = doc.data();
                if (data && data.answer && !pc.currentRemoteDescription) {
                    await pc.setRemoteDescription(new RTCSessionDescription(data.answer)).catch(() => {});
                    await flushCandidates();
                }
            })
        );
    } else {
        peerObj.unsubs.push(
            connRef.onSnapshot(async (doc) => {
                const data = doc.data();
                if (data && data.offer && !pc.currentRemoteDescription) {
                    try {
                        await pc.setRemoteDescription(new RTCSessionDescription(data.offer));
                        await flushCandidates();
                        const answer = await pc.createAnswer();
                        await pc.setLocalDescription(answer);
                        await connRef.update({ answer: { type: answer.type, sdp: answer.sdp } });
                    } catch (err) {
                        console.error("Answer hatası:", err);
                    }
                }
            })
        );
    }
}

function attachRemoteVideo(uid, name, stream) {
    const container = document.getElementById('bm-remote-videos');
    let box = document.getElementById('bm-peer-box-' + uid);
    if (!box) {
        box = document.createElement('div');
        box.id = 'bm-peer-box-' + uid;
        box.title = 'Büyütmek için tıkla';
        box.className = 'relative flex-shrink-0 w-40 lg:w-full h-full lg:h-36 bg-slate-900 rounded-xl overflow-hidden border-2 border-slate-700 hover:border-emerald-400 cursor-pointer transition-all group';
        box.onclick = () => toggleBmSpotlight(uid);
        box.innerHTML = `<video autoplay playsinline class="w-full h-full object-cover pointer-events-none"></video>
                         <span class="bm-peer-name absolute bottom-1 left-1.5 text-[11px] bg-black/65 px-2 py-0.5 rounded pointer-events-none"></span>
                         <span class="absolute top-1 right-1 text-[10px] bg-black/65 text-white px-1.5 py-0.5 rounded opacity-80 group-hover:opacity-100 pointer-events-none">⤢</span>`;
        container.appendChild(box);
    }
    box.querySelector('video').srcObject = stream;
    const nameEl = box.querySelector('.bm-peer-name') || box.querySelector('span');
    if (nameEl) nameEl.innerText = name || "Katılımcı";

    if (bmLiveState.spotlightId === uid) {
        const spotVid = document.getElementById('bm-spotlight-video');
        if (spotVid) spotVid.srcObject = stream;
    }
}

// ---------------- KAMERA BÜYÜTME / TAHTA KÜÇÜLTME (SWAP MODU) ----------------
function toggleBmSpotlight(targetId) {
    if (!bmLiveState.active) return;

    if (bmLiveState.spotlightId === targetId) {
        closeBmSpotlight();
        return;
    }

    let srcVideo = null;
    let displayName = '';

    if (targetId === 'local') {
        srcVideo = document.getElementById('bm-local-video');
        displayName = document.getElementById('bm-local-label')?.innerText || bmLiveState.myName || 'Sen';
    } else {
        const box = document.getElementById('bm-peer-box-' + targetId);
        srcVideo = box?.querySelector('video');
        displayName = box?.querySelector('.bm-peer-name')?.innerText || 'Katılımcı';
    }

    if (!srcVideo || !srcVideo.srcObject) return;

    bmLiveState.spotlightId = targetId;

    const spotLayer = document.getElementById('bm-spotlight-layer');
    const spotVideo = document.getElementById('bm-spotlight-video');
    const spotName = document.getElementById('bm-spotlight-name');
    const wbContainer = document.getElementById('bm-wb-container');

    if (spotVideo) {
        spotVideo.srcObject = srcVideo.srcObject;
        spotVideo.play().catch(() => {});
    }
    if (spotName) spotName.innerText = displayName;
    if (spotLayer) spotLayer.classList.remove('hidden');
    if (wbContainer) wbContainer.classList.add('bm-spotlight-active');

    updateBmSpotlightBorders();
}

function closeBmSpotlight() {
    bmLiveState.spotlightId = null;

    const spotLayer = document.getElementById('bm-spotlight-layer');
    const spotVideo = document.getElementById('bm-spotlight-video');
    const wbContainer = document.getElementById('bm-wb-container');

    if (spotLayer) spotLayer.classList.add('hidden');
    if (spotVideo) spotVideo.srcObject = null;
    if (wbContainer) wbContainer.classList.remove('bm-spotlight-active');

    updateBmSpotlightBorders();
    if (typeof applyWbZoomTransform === 'function') applyWbZoomTransform();
}

function updateBmSpotlightBorders() {
    const localBox = document.getElementById('bm-local-box');
    if (localBox) {
        localBox.classList.toggle('border-emerald-400', bmLiveState.spotlightId === 'local');
        localBox.classList.toggle('border-slate-700', bmLiveState.spotlightId !== 'local');
    }
    document.querySelectorAll('[id^="bm-peer-box-"]').forEach(box => {
        const uid = box.id.replace('bm-peer-box-', '');
        box.classList.toggle('border-emerald-400', bmLiveState.spotlightId === uid);
        box.classList.toggle('border-slate-700', bmLiveState.spotlightId !== uid);
    });
}

function cleanupBmPeer(uid) {
    const p = bmLiveState.peers[uid];
    if (!p) return;
    p.unsubs.forEach(u => { try { u(); } catch (_) {} });
    try { p.pc.close(); } catch (_) {}
    delete bmLiveState.peers[uid];
    document.getElementById('bm-peer-box-' + uid)?.remove();
    if (bmLiveState.spotlightId === uid) closeBmSpotlight();
}

async function resetBalMathRoomData(roomId) {
    if (!roomId) return;
    const roomRef = db.collection("live_rooms").doc(roomId);

    const deleteCollectionDocs = async (colRef) => {
        const snap = await colRef.get();
        if (snap.empty) return;
        const docs = snap.docs;
        for (let i = 0; i < docs.length; i += 400) {
            const batch = db.batch();
            docs.slice(i, i + 400).forEach(d => batch.delete(d.ref));
            await batch.commit();
        }
    };

    await Promise.all([
        deleteCollectionDocs(roomRef.collection("strokes")),
        deleteCollectionDocs(roomRef.collection("pages")),
        deleteCollectionDocs(roomRef.collection("chat"))
    ]).catch(err => console.warn("Tahta temizleme uyarısı:", err));

    await roomRef.set({
        active: false,
        currentPage: 1,
        totalPages: 1,
        bgMode: 'grid',
        allowStudentDraw: false,
        startedAt: null,
        laser: null,
        updatedAt: Date.now()
    }, { merge: true }).catch(() => {});
}

async function closeBalMathLiveClass(silent = false) {
    if (!bmLiveState.active) return;

    let shouldResetOnClose = false;
    if (!silent && bmLiveState.isStaff && bmLiveState.roomId) {
        shouldResetOnClose = confirm(
            "Dersi tamamen bitirip tahtayı ve süreyi sıfırlamak istiyor musunuz?\n\n" +
            "• TAMAM: Dersi bitir ve sıfırla (sonraki ders temiz başlar)\n" +
            "• İPTAL: Tahtayı koruyarak sadece çık"
        );
    }

    const closingRoomId = bmLiveState.roomId;
    const closingUid = bmLiveState.myUid;

    bmLiveState.active = false;
    closeWbPopovers();

    if (bmLiveState.heartbeatTimer) { clearInterval(bmLiveState.heartbeatTimer); bmLiveState.heartbeatTimer = null; }
    if (bmLiveState.lessonTimerInterval) { clearInterval(bmLiveState.lessonTimerInterval); bmLiveState.lessonTimerInterval = null; }
    if (bmLiveState.laserTimeout) { clearTimeout(bmLiveState.laserTimeout); bmLiveState.laserTimeout = null; }

    bmLiveState.unsubs.forEach(u => { try { u(); } catch (_) {} });
    bmLiveState.unsubs = [];

    Object.keys(bmLiveState.peers).forEach(uid => cleanupBmPeer(uid));

    if (bmLiveState.localStream) { bmLiveState.localStream.getTracks().forEach(t => t.stop()); bmLiveState.localStream = null; }
    if (bmLiveState.screenStream) { bmLiveState.screenStream.getTracks().forEach(t => t.stop()); bmLiveState.screenStream = null; }

    if (closingRoomId && closingUid) {
        await db.collection("live_rooms").doc(closingRoomId)
            .collection("participants").doc(closingUid).delete().catch(() => {});
    }

    if (shouldResetOnClose && closingRoomId) {
        await resetBalMathRoomData(closingRoomId);
    }

    bmLiveState.startedAt = null;
    bmLiveState.laser = null;
    bmLiveState.strokes = [];
    bmLiveState.pageImages = {};
    bmLiveState.redoStack = {};
    bmLiveState.roomId = null;
    bmLiveState.currentStroke = null;
    bmLiveState.bgMode = 'grid';
    clearWbCanvasDisplay();
    resetBmPaket2OnClose();

    document.getElementById('bm-remote-videos').innerHTML = '';
    document.getElementById('balmath-live-modal').classList.add('hidden');
    document.body.style.overflow = '';
}

window.addEventListener('beforeunload', () => {
    if (bmLiveState.active && bmLiveState.roomId && bmLiveState.myUid) {
        db.collection("live_rooms").doc(bmLiveState.roomId)
            .collection("participants").doc(bmLiveState.myUid).delete().catch(() => {});
    }
});

// ---------------- MEDYA & ÜST ÇUBUK KONTROLLERİ ----------------
function setBmStatus(txt) {
    const el = document.getElementById('bm-live-status');
    if (el) el.innerText = txt;
}

function updateBmLessonTimer() {
    const el = document.getElementById('bm-live-timer');
    if (!el || !bmLiveState.startedAt) return;
    const sec = Math.max(0, Math.floor((Date.now() - bmLiveState.startedAt) / 1000));
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    const pad = n => String(n).padStart(2, '0');
    el.innerText = h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

function updateBmMediaButtons() {
    const micBtn = document.getElementById('bm-btn-mic');
    const camBtn = document.getElementById('bm-btn-cam');
    const aoBtn = document.getElementById('bm-btn-audioonly');
    if (micBtn) {
        micBtn.innerText = bmLiveState.micEnabled ? "🎤 Açık" : "🔇 Kapalı";
        micBtn.className = `px-2.5 py-1 rounded-lg text-xs font-semibold ${bmLiveState.micEnabled ? 'bg-slate-800 hover:bg-slate-700' : 'bg-red-900/80 hover:bg-red-800'}`;
    }
    if (camBtn) {
        camBtn.innerText = bmLiveState.camEnabled ? "📷 Açık" : "🚫 Kapalı";
        camBtn.className = `px-2.5 py-1 rounded-lg text-xs font-semibold ${bmLiveState.camEnabled ? 'bg-slate-800 hover:bg-slate-700' : 'bg-red-900/80 hover:bg-red-800'}`;
    }
    if (aoBtn) {
        aoBtn.className = `px-2.5 py-1 rounded-lg text-xs font-semibold ${bmLiveState.audioOnly ? 'bg-amber-600 text-white' : 'bg-slate-800 hover:bg-slate-700'}`;
    }
}

function toggleBmMic() {
    const tracks = bmLiveState.localStream?.getAudioTracks() || [];
    if (!tracks.length) return alert("Mikrofon bulunamadı veya izin verilmedi.");
    bmLiveState.micEnabled = !bmLiveState.micEnabled;
    tracks.forEach(t => t.enabled = bmLiveState.micEnabled);
    updateBmMediaButtons();
}

function toggleBmCam() {
    const tracks = bmLiveState.localStream?.getVideoTracks() || [];
    if (!tracks.length) return alert("Kamera bulunamadı veya izin verilmedi.");
    bmLiveState.camEnabled = !bmLiveState.camEnabled;
    if (bmLiveState.camEnabled) bmLiveState.audioOnly = false;
    tracks.forEach(t => t.enabled = bmLiveState.camEnabled);
    updateBmMediaButtons();
}

function toggleBmAudioOnly() {
    bmLiveState.audioOnly = !bmLiveState.audioOnly;
    const tracks = bmLiveState.localStream?.getVideoTracks() || [];
    if (bmLiveState.audioOnly) {
        bmLiveState.camEnabled = false;
        tracks.forEach(t => t.enabled = false);
        bmLiveState.videosHidden = true;
    } else {
        bmLiveState.videosHidden = false;
    }
    applyVideosPanelVisibility();
    updateBmMediaButtons();
}

function toggleBmVideosPanel() {
    bmLiveState.videosHidden = !bmLiveState.videosHidden;
    applyVideosPanelVisibility();
}

function applyVideosPanelVisibility() {
    const panel = document.getElementById('bm-videos-panel');
    const btn = document.getElementById('bm-btn-toggle-videos');
    if (panel) panel.classList.toggle('hidden', bmLiveState.videosHidden);
    if (btn) btn.innerText = bmLiveState.videosHidden ? "👁️ Kameraları Göster" : "👁️ Kameraları Gizle";
}

async function toggleBmScreenShare() {
    if (!navigator.mediaDevices?.getDisplayMedia) {
        alert("Bu cihaz/tarayıcı ekran paylaşımını desteklemiyor. Tablette 'Soru ▾' menüsünden görsel ekleyebilirsiniz.");
        return;
    }
    if (bmLiveState.screenStream) { stopBmScreenShare(); return; }
    try {
        const sStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
        bmLiveState.screenStream = sStream;
        const screenTrack = sStream.getVideoTracks()[0];
        replaceOutgoingVideoTrack(screenTrack);
        document.getElementById('bm-local-video').srcObject = sStream;
        document.getElementById('bm-btn-screen').innerText = "⏹️ Paylaşımı Bitir";
        screenTrack.onended = () => stopBmScreenShare();
    } catch (_) {}
}

function stopBmScreenShare() {
    if (bmLiveState.screenStream) { bmLiveState.screenStream.getTracks().forEach(t => t.stop()); bmLiveState.screenStream = null; }
    const camTrack = bmLiveState.localStream?.getVideoTracks()[0];
    if (camTrack) replaceOutgoingVideoTrack(camTrack);
    document.getElementById('bm-local-video').srcObject = bmLiveState.localStream;
    const btn = document.getElementById('bm-btn-screen');
    if (btn) btn.innerText = "🖥️ Ekran";
}

function replaceOutgoingVideoTrack(newTrack) {
    Object.values(bmLiveState.peers).forEach(({ pc }) => {
        const sender = pc.getSenders().find(s => s.track && s.track.kind === 'video');
        if (sender) sender.replaceTrack(newTrack).catch(() => {});
    });
}

// ---------------- KATMANLI ARAÇ ÇUBUĞU & SEÇİMLER ----------------
function closeWbPopovers() {
    document.querySelectorAll('.bm-wb-popover').forEach(p => p.classList.add('hidden'));
}

function toggleWbPopover(id) {
    const target = document.getElementById(id);
    if (!target) return;
    const wasHidden = target.classList.contains('hidden');
    closeWbPopovers();
    if (wasHidden) target.classList.remove('hidden');
}

function onWbToolClick(tool, popoverId) {
    if (bmLiveState.tool === tool) {
        toggleWbPopover(popoverId);
    } else {
        selectWbTool(tool);
        closeWbPopovers();
    }
}

function selectWbTool(tool) {
    if (bmLiveState.spotlightId) closeBmSpotlight();
    bmLiveState.tool = tool;
    updateWbToolHighlights();
}

function selectWbHighlighter() {
    bmLiveState.tool = 'highlighter';
    closeWbPopovers();
    updateWbToolHighlights();
}

function selectWbShape(shapeType) {
    bmLiveState.lastShape = shapeType;
    bmLiveState.tool = shapeType;
    closeWbPopovers();
    updateWbToolHighlights();
}

function setWbColor(hex) {
    bmLiveState.color = hex;
    if (bmLiveState.tool === 'eraser' || bmLiveState.tool === 'strokeEraser' || bmLiveState.tool === 'moveImage' || bmLiveState.tool === 'laser') {
        bmLiveState.tool = 'pen';
    }
    const dot = document.getElementById('bm-pen-dot');
    if (dot) dot.style.background = hex;
    closeWbPopovers();
    updateWbToolHighlights();
}

function setWbWidth(w) {
    bmLiveState.width = w;
    if (bmLiveState.tool !== 'pen' && !BM_SHAPE_TYPES.includes(bmLiveState.tool)) {
        bmLiveState.tool = 'pen';
    }
    closeWbPopovers();
    updateWbToolHighlights();
}

function setWbEraserSize(sz) {
    bmLiveState.eraserSize = sz;
    bmLiveState.tool = 'eraser';
    closeWbPopovers();
    updateWbToolHighlights();
}

function toggleWbPenOnly() {
    bmLiveState.penOnly = !bmLiveState.penOnly;
    const btn = document.getElementById('bm-btn-penonly');
    if (btn) {
        btn.innerText = bmLiveState.penOnly ? "✒️ Sadece Kalem ✓" : "✒️ Sadece Kalem";
        btn.className = `px-2 py-1.5 rounded-lg font-semibold ${bmLiveState.penOnly ? 'bg-emerald-600 text-white' : 'bg-slate-800 hover:bg-slate-700'}`;
    }
}

function updateWbToolHighlights() {
    const t = bmLiveState.tool;
    const isShape = BM_SHAPE_TYPES.includes(t);
    const setBtn = (id, active, activeCls = 'bg-blue-600 text-white') => {
        const el = document.getElementById(id);
        if (!el) return;
        el.classList.remove('bg-blue-600', 'bg-amber-600', 'bg-red-600', 'bg-indigo-600', 'bg-slate-800', 'hover:bg-slate-700');
        if (active) el.classList.add(...activeCls.split(' '));
        else el.classList.add('bg-slate-800', 'hover:bg-slate-700');
    };

    setBtn('bm-tool-pen', t === 'pen');
    setBtn('bm-tool-highlighter', t === 'highlighter', 'bg-amber-600 text-white');
    setBtn('bm-tool-eraser', t === 'eraser' || t === 'strokeEraser');
    setBtn('bm-tool-shape', isShape);
    setBtn('bm-tool-lasso', t === 'lasso', 'bg-indigo-600 text-white');
    setBtn('bm-tool-text', t === 'text', 'bg-indigo-600 text-white');
    setBtn('bm-tool-laser', t === 'laser', 'bg-red-600 text-white');

    if (t !== 'lasso' && typeof clearWbSelection === 'function') clearWbSelection(true);
    if (t !== 'text' && typeof closeWbTextBox === 'function') closeWbTextBox();

    const eraserBtn = document.getElementById('bm-tool-eraser');
    if (eraserBtn) {
        if (t === 'strokeEraser') eraserBtn.innerText = "⚡ Çizgi Silgisi ▾";
        else if (t === 'eraser') eraserBtn.innerText = "🧽 Hassas Silgi ▾";
        else eraserBtn.innerText = "🧽 Silgi ▾";
    }

    const shapeNames = {
        line: '📏 Çizgi', dashed: '┄ Kesikli', arrow: '➡️ Ok',
        triangle: '🔺 Üçgen', rightTriangle: '📐 Dik Üçgen',
        rect: '▭ Dikdörtgen', circle: '⭕ Çember', numberLine: '↔️ Sayı Doğrusu'
    };
    const shapeBtn = document.getElementById('bm-tool-shape');
    if (shapeBtn) shapeBtn.innerText = (isShape ? shapeNames[t] : '📐 Şekil') + ' ▾';

    const hintBanner = document.getElementById('bm-wb-hint-banner');
    const hintText = document.getElementById('bm-wb-hint-text');
    if (hintBanner && hintText) {
        if (t === 'moveImage') {
            hintText.innerText = "✋ Soruyu sürükleyip istediğiniz köşeye yerleştirin";
            hintBanner.classList.remove('hidden');
        } else if (t === 'laser') {
            hintText.innerText = "🔴 Lazer İşaretçi Aktif (Tahtada gezdirerek gösterin)";
            hintBanner.classList.remove('hidden');
        } else if (t === 'lasso') {
            hintText.innerText = "🪢 Taşımak istediğiniz çizimleri etrafından çevirin";
            hintBanner.classList.remove('hidden');
        } else if (t === 'text') {
            hintText.innerText = "🔤 Yazı eklemek istediğiniz yere tahtada tıklayın";
            hintBanner.classList.remove('hidden');
        } else {
            hintBanner.classList.add('hidden');
        }
    }

    const canvas = document.getElementById('bm-wb-canvas');
    if (canvas) {
        canvas.style.cursor = t === 'moveImage' ? 'grab' : (t === 'text' ? 'text' : (t === 'laser' ? 'pointer' : 'crosshair'));
    }
}

// ---------------- ÇOKLU SAYFA & ODA KONTROLLERİ ----------------
function canUserDrawOnWb() {
    return bmLiveState.isStaff || bmLiveState.allowStudentDraw;
}

function updateWbUiFromRoom() {
    const lockBanner = document.getElementById('bm-wb-lock-banner');
    if (lockBanner) lockBanner.classList.toggle('hidden', canUserDrawOnWb());

    const permBtn = document.getElementById('bm-btn-student-draw');
    if (permBtn) {
        permBtn.innerText = bmLiveState.allowStudentDraw ? "🔓 Öğrenci Kalemi: Açık" : "🔒 Öğrenci Kalemi";
        permBtn.className = `px-2.5 py-1.5 rounded-lg font-semibold ${bmLiveState.allowStudentDraw ? 'bg-emerald-700 hover:bg-emerald-600' : 'bg-slate-800 hover:bg-slate-700'}`;
    }

    const pageLbl = document.getElementById('bm-page-label');
    if (pageLbl) pageLbl.innerText = `${bmLiveState.viewPage}/${bmLiveState.totalPages}`;

    const followBtn = document.getElementById('bm-btn-follow');
    if (followBtn) {
        followBtn.innerText = bmLiveState.followTeacher ? "🔗 Takip: Açık" : "🔓 Serbest";
        followBtn.className = `px-2 py-1.5 rounded-lg font-semibold ${bmLiveState.followTeacher ? 'bg-emerald-800 text-emerald-100' : 'bg-slate-800 text-slate-300'}`;
    }

    updateQuestionControlsUi();
}

function changeWbPage(delta) {
    const next = bmLiveState.viewPage + delta;
    if (next < 1 || next > bmLiveState.totalPages) return;
    bmLiveState.viewPage = next;
    clearWbSelection(false);
    if (bmLiveState.isStaff && bmLiveState.roomId) {
        db.collection("live_rooms").doc(bmLiveState.roomId).update({ currentPage: next }).catch(() => {});
    } else {
        bmLiveState.followTeacher = (next === bmLiveState.teacherPage);
    }
    if (bmLiveState.tool === 'moveImage') selectWbTool('pen');
    updateWbUiFromRoom();
    renderWbCanvas();
}

function addWbPage() {
    if (!bmLiveState.isStaff || !bmLiveState.roomId) return;
    const nextTotal = bmLiveState.totalPages + 1;
    bmLiveState.totalPages = nextTotal;
    bmLiveState.viewPage = nextTotal;
    clearWbSelection(false);
    db.collection("live_rooms").doc(bmLiveState.roomId).update({
        totalPages: nextTotal,
        currentPage: nextTotal
    }).catch(() => {});
    if (bmLiveState.tool === 'moveImage') selectWbTool('pen');
    updateWbUiFromRoom();
    renderWbCanvas();
}

function toggleWbFollowTeacher() {
    bmLiveState.followTeacher = !bmLiveState.followTeacher;
    if (bmLiveState.followTeacher) bmLiveState.viewPage = bmLiveState.teacherPage;
    updateWbUiFromRoom();
    renderWbCanvas();
}

function toggleStudentDrawPermission() {
    if (!bmLiveState.isStaff || !bmLiveState.roomId) return;
    db.collection("live_rooms").doc(bmLiveState.roomId).update({
        allowStudentDraw: !bmLiveState.allowStudentDraw
    }).catch(() => {});
}

function setWbBgMode(mode) {
    if (!bmLiveState.isStaff || !bmLiveState.roomId) return;
    closeWbPopovers();
    db.collection("live_rooms").doc(bmLiveState.roomId).update({ bgMode: mode }).catch(() => {});
}

// ---------------- SORU FOTOĞRAFI (YÜKLE, ÖĞRENCİDEN ÇEK, TAŞI, BOYUTLANDIR, DÖNDÜR) ----------------
function getCurrentPageImg() {
    return bmLiveState.pageImages[bmLiveState.viewPage] || null;
}

function updateQuestionControlsUi() {
    const qBox = document.getElementById('bm-q-controls');
    const slider = document.getElementById('bm-q-scale-slider');
    const valLbl = document.getElementById('bm-q-scale-val');
    const cur = getCurrentPageImg();
    if (!qBox) return;
    qBox.classList.toggle('hidden', !cur);
    if (cur && slider && valLbl) {
        const pct = Math.round((cur.scale || 0.45) * 100);
        slider.value = pct;
        valLbl.innerText = `%${pct}`;
    }
}

function uploadWbQuestionImage(event) {
    const file = event.target.files?.[0];
    if (!file || !bmLiveState.isStaff || !bmLiveState.roomId) return;
    processAndSetWbImageFile(file);
    event.target.value = '';
    closeWbPopovers();
}

function processAndSetWbImageFile(file) {
    const reader = new FileReader();
    reader.onload = (e) => compressAndSaveWbImageUrl(e.target.result);
    reader.readAsDataURL(file);
}

function compressAndSaveWbImageUrl(srcUrl) {
    const saveDirectly = (dataStr) => {
        if (!bmLiveState.roomId) return;
        db.collection("live_rooms").doc(bmLiveState.roomId)
            .collection("pages").doc(`page_${bmLiveState.viewPage}`)
            .set({
                data: dataStr,
                x: 0.03,
                y: 0.04,
                scale: 0.45,
                rot: 0,
                updatedAt: Date.now()
            }).catch(err => {
                console.error("Soru görseli kayıt hatası:", err);
                alert("Görsel boyutu çok büyük veya bağlantı hatası oluştu.");
            });
    };

    const img = new Image();
    if (!srcUrl.startsWith('data:')) img.crossOrigin = 'anonymous';
    img.onload = () => {
        try {
            const maxDim = 960;
            let w = img.width, h = img.height;
            if (w > maxDim || h > maxDim) {
                const ratio = Math.min(maxDim / w, maxDim / h);
                w = Math.round(w * ratio);
                h = Math.round(h * ratio);
            }
            const off = document.createElement('canvas');
            off.width = w; off.height = h;
            off.getContext('2d').drawImage(img, 0, 0, w, h);
            saveDirectly(off.toDataURL('image/jpeg', 0.72));
        } catch (_) {
            saveDirectly(srcUrl);
        }
    };
    img.onerror = () => saveDirectly(srcUrl);
    img.src = srcUrl;
}

function previewWbQuestionScale(val) {
    const cur = getCurrentPageImg();
    if (!cur) return;
    cur.scale = parseInt(val, 10) / 100;
    const lbl = document.getElementById('bm-q-scale-val');
    if (lbl) lbl.innerText = `%${val}`;
    renderWbCanvas();
}

function commitWbQuestionScale(val) {
    if (!bmLiveState.isStaff || !bmLiveState.roomId) return;
    db.collection("live_rooms").doc(bmLiveState.roomId)
        .collection("pages").doc(`page_${bmLiveState.viewPage}`)
        .update({ scale: parseInt(val, 10) / 100 }).catch(() => {});
}

function rotateWbQuestionImage() {
    const cur = getCurrentPageImg();
    if (!cur || !bmLiveState.isStaff || !bmLiveState.roomId) return;
    const nextRot = ((cur.rot || 0) + 90) % 360;
    cur.rot = nextRot;
    renderWbCanvas();
    db.collection("live_rooms").doc(bmLiveState.roomId)
        .collection("pages").doc(`page_${bmLiveState.viewPage}`)
        .update({ rot: nextRot }).catch(() => {});
}

function removeWbQuestionImage() {
    if (!bmLiveState.isStaff || !bmLiveState.roomId) return;
    if (bmLiveState.tool === 'moveImage') selectWbTool('pen');
    db.collection("live_rooms").doc(bmLiveState.roomId)
        .collection("pages").doc(`page_${bmLiveState.viewPage}`)
        .delete().catch(() => {});
}

function openWbStudentQuestionPicker() {
    closeWbPopovers();
    const modal = document.getElementById('bm-qpicker-modal');
    const listEl = document.getElementById('bm-qpicker-list');
    if (!modal || !listEl) return;

    let allQ = (typeof sysQuestions !== 'undefined' && Array.isArray(sysQuestions)) ? sysQuestions : [];
    if (loggedInTeacher) {
        const myStudentIds = (typeof window.getFilteredStudentsForCurrentUser === 'function' ? window.getFilteredStudentsForCurrentUser() : sysStudents).map(s => s.id);
        allQ = allQ.filter(q => myStudentIds.includes(q.studentId));
    }
    const imgQuestions = allQ.filter(q => q.image || q.imageUrl || q.questionImage || q.photo || q.img || q.fileUrl);

    if (!imgQuestions.length) {
        listEl.innerHTML = `<div class="col-span-full text-center text-slate-400 py-8">Sistemde görselli öğrenci sorusu bulunamadı. "Cihazdan Soru Yükle" veya Ctrl+V ile soru ekleyebilirsiniz.</div>`;
    } else {
        listEl.innerHTML = imgQuestions.slice(0, 20).map((q, idx) => {
            const src = safeUrl(q.image || q.imageUrl || q.questionImage || q.photo || q.img || q.fileUrl);
            const stName = q.studentName || q.name || 'Öğrenci';
            const topic = q.subject || q.topic || q.lesson || 'Matematik Sorusu';
            return `
                <button type="button" onclick="pickStudentQuestionForWb(${idx})" class="text-left bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl p-2.5 flex flex-col gap-2 transition cursor-pointer">
                    <img src="${escapeHtml(src)}" class="w-full h-32 object-contain bg-white rounded-lg">
                    <div>
                        <div class="font-bold text-white truncate">${escapeHtml(stName)}</div>
                        <div class="text-slate-400 truncate">${escapeHtml(topic)}</div>
                    </div>
                </button>`;
        }).join('');
        window._bmPickableQuestions = imgQuestions.slice(0, 20);
    }
    modal.classList.remove('hidden');
}

function pickStudentQuestionForWb(idx) {
    const q = window._bmPickableQuestions?.[idx];
    if (!q) return;
    const src = q.image || q.imageUrl || q.questionImage || q.photo || q.img || q.fileUrl;
    if (src) compressAndSaveWbImageUrl(src);
    closeWbStudentQuestionPicker();
}

function closeWbStudentQuestionPicker() {
    document.getElementById('bm-qpicker-modal')?.classList.add('hidden');
}

// ---------------- GERİ AL, İLERİ AL, TEMİZLE & DIŞA AKTAR ----------------
async function undoWbStroke() {
    if (!bmLiveState.roomId) return;
    const p = bmLiveState.viewPage;
    const pageStrokes = bmLiveState.strokes.filter(s => (s.page || 1) === p);
    const candidates = bmLiveState.isStaff
        ? pageStrokes
        : pageStrokes.filter(s => s.uid === bmLiveState.myUid);
    if (!candidates.length) return;
    const last = candidates[candidates.length - 1];

    if (!bmLiveState.redoStack[p]) bmLiveState.redoStack[p] = [];
    const copy = { ...last };
    delete copy.id;
    bmLiveState.redoStack[p].push(copy);

    await db.collection("live_rooms").doc(bmLiveState.roomId).collection("strokes").doc(last.id).delete().catch(() => {});
}

async function redoWbStroke() {
    if (!bmLiveState.roomId || !canUserDrawOnWb()) return;
    const p = bmLiveState.viewPage;
    const stack = bmLiveState.redoStack[p];
    if (!stack || !stack.length) return;
    const item = stack.pop();
    await db.collection("live_rooms").doc(bmLiveState.roomId).collection("strokes").add({
        ...item,
        createdAt: Date.now()
    }).catch(() => {});
}

async function clearWbCurrentPage() {
    if (!bmLiveState.isStaff || !bmLiveState.roomId) return;
    const p = bmLiveState.viewPage;
    if (!confirm(`Sayfa ${p} üzerindeki tüm çizimler temizlensin mi? (Soru fotoğrafı korunur)`)) return;
    const toDelete = bmLiveState.strokes.filter(s => (s.page || 1) === p);
    if (!toDelete.length) return;
    const batch = db.batch();
    toDelete.forEach(s => {
        batch.delete(db.collection("live_rooms").doc(bmLiveState.roomId).collection("strokes").doc(s.id));
    });
    bmLiveState.redoStack[p] = [];
    clearWbSelection(false);
    await batch.commit().catch(() => {});
}

function downloadWbImage() {
    const canvas = document.getElementById('bm-wb-canvas');
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `BalMath-Sayfa-${bmLiveState.viewPage}-${new Date().toISOString().slice(0, 10)}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
}

function exportWbAllPagesPdf() {
    const images = [];
    const offCanvas = document.createElement('canvas');
    offCanvas.width = 1600;
    offCanvas.height = 1000;

    for (let p = 1; p <= bmLiveState.totalPages; p++) {
        renderWbPageToCanvas(offCanvas, p, false);
        try {
            images.push({ page: p, url: offCanvas.toDataURL('image/png') });
        } catch (err) {
            alert("Harici bağlantılı bir görsel nedeniyle PDF oluşturulamadı; sayfayı PNG olarak kaydedebilirsiniz.");
            return;
        }
    }

    const win = window.open('', '_blank');
    if (!win) {
        alert("Tarayıcı yeni pencereyi engelledi. Lütfen açılır pencerelere izin verip tekrar deneyin.");
        return;
    }
    win.document.write(`
        <!DOCTYPE html>
        <html lang="tr">
        <head>
            <meta charset="UTF-8">
            <title>BalMath Ders Notları (${new Date().toLocaleDateString('tr-TR')})</title>
            <style>
                @page { size: landscape; margin: 0; }
                body { margin: 0; background: #1e293b; }
                .page { width: 100vw; height: 100vh; display: flex; align-items: center; justify-content: center; page-break-after: always; background: #fff; }
                .page img { max-width: 100%; max-height: 100%; object-fit: contain; }
                @media print { body { background: #fff; } }
            </style>
        </head>
        <body>
            ${images.map(it => `<div class="page"><img src="${it.url}"></div>`).join('')}
            <script>window.onload = () => setTimeout(() => window.print(), 300);<\/script>
        </body>
        </html>
    `);
    win.document.close();
}

// ---------------- LAZER İŞARETÇİ ----------------
function scheduleLaserFade() {
    if (bmLiveState.laserTimeout) clearTimeout(bmLiveState.laserTimeout);
    bmLiveState.laserTimeout = setTimeout(() => {
        if (bmLiveState.laser && (Date.now() - bmLiveState.laser.t >= 1450)) {
            bmLiveState.laser = null;
            renderWbCanvas();
        }
    }, 1500);
}

function emitLaserPoint(pt) {
    if (!bmLiveState.isStaff || !bmLiveState.roomId) return;
    const now = Date.now();
    bmLiveState.laser = { x: pt.x, y: pt.y, t: now, uid: bmLiveState.myUid };
    scheduleLaserFade();
    renderWbCanvas();

    if (now - bmLiveState.lastLaserSend > 120) {
        bmLiveState.lastLaserSend = now;
        db.collection("live_rooms").doc(bmLiveState.roomId).update({
            laser: bmLiveState.laser
        }).catch(() => {});
    }
}

// =========================================================================
// PAKET 2 MOTORU: ZOOM/PAN + KEMENT + METİN/SEMBOL + SOHBET + EK ŞEKİLLER
// =========================================================================
function initBmPaket2State() {
    bmLiveState.zoom = 1;
    bmLiveState.panX = 0;
    bmLiveState.panY = 0;
    bmLiveState.activePointers = new Map();
    bmLiveState.pinchState = null;
    bmLiveState.lassoPoly = null;
    bmLiveState.selectedStrokeIds = [];
    bmLiveState.lassoDrag = null;
    bmLiveState.pendingTextPt = null;
    bmLiveState.chatMessages = [];
    bmLiveState.chatOpen = false;
    bmLiveState.unreadChatCount = 0;
    bmLiveState.lastSeenChatTs = Date.now();
    bmLiveState.toastTimer = null;
    applyWbZoomTransform();
    updateBmChatBadge();
    renderBmChatList();
    document.getElementById('bm-chat-drawer')?.classList.add('hidden');
    document.getElementById('bm-lasso-bar')?.classList.add('hidden');
    document.getElementById('bm-text-modal')?.classList.add('hidden');
    document.getElementById('bm-reaction-toast')?.classList.add('hidden');
    closeBmSpotlight();
}

function resetBmPaket2OnClose() {
    if (bmLiveState.toastTimer) { clearTimeout(bmLiveState.toastTimer); bmLiveState.toastTimer = null; }
    bmLiveState.zoom = 1;
    bmLiveState.panX = 0;
    bmLiveState.panY = 0;
    bmLiveState.selectedStrokeIds = [];
    bmLiveState.lassoPoly = null;
    bmLiveState.lassoDrag = null;
    bmLiveState.chatMessages = [];
    bmLiveState.chatOpen = false;
    bmLiveState.unreadChatCount = 0;
    applyWbZoomTransform();
    document.getElementById('bm-chat-drawer')?.classList.add('hidden');
    document.getElementById('bm-lasso-bar')?.classList.add('hidden');
    document.getElementById('bm-text-modal')?.classList.add('hidden');
    document.getElementById('bm-reaction-toast')?.classList.add('hidden');
    updateBmChatBadge();
    closeBmSpotlight();
}

function applyWbZoomTransform() {
    const canvas = document.getElementById('bm-wb-canvas');
    if (!canvas) return;
    const z = bmLiveState.zoom || 1;
    if (z <= 1.001) {
        bmLiveState.zoom = 1;
        bmLiveState.panX = 0;
        bmLiveState.panY = 0;
    } else {
        const maxPan = 420 * (z - 1);
        bmLiveState.panX = Math.max(-maxPan, Math.min(maxPan, bmLiveState.panX || 0));
        bmLiveState.panY = Math.max(-maxPan, Math.min(maxPan, bmLiveState.panY || 0));
    }
    canvas.style.transform = `translate(${bmLiveState.panX}px, ${bmLiveState.panY}px) scale(${bmLiveState.zoom})`;
    canvas.style.transformOrigin = 'center center';
    const lbl = document.getElementById('bm-zoom-val');
    if (lbl) lbl.innerText = `${Math.round(bmLiveState.zoom * 100)}%`;
}

function stepWbZoom(delta) {
    bmLiveState.zoom = Math.max(1, Math.min(3.5, Math.round(((bmLiveState.zoom || 1) + delta) * 100) / 100));
    applyWbZoomTransform();
}

function resetWbZoom() {
    bmLiveState.zoom = 1;
    bmLiveState.panX = 0;
    bmLiveState.panY = 0;
    applyWbZoomTransform();
}

// ---------------- METİN & MATEMATİK SEMBOLLERİ ----------------
function openWbTextBox(pt) {
    bmLiveState.pendingTextPt = pt;
    const box = document.getElementById('bm-text-modal');
    const inp = document.getElementById('bm-text-input');
    if (!box || !inp) return;
    inp.value = '';
    box.classList.remove('hidden');
    setTimeout(() => inp.focus(), 40);
}

function closeWbTextBox() {
    bmLiveState.pendingTextPt = null;
    document.getElementById('bm-text-modal')?.classList.add('hidden');
}

function insertWbMathSymbol(sym) {
    const inp = document.getElementById('bm-text-input');
    if (!inp) return;
    const start = inp.selectionStart ?? inp.value.length;
    const end = inp.selectionEnd ?? inp.value.length;
    inp.value = inp.value.slice(0, start) + sym + inp.value.slice(end);
    inp.focus();
    inp.setSelectionRange(start + sym.length, start + sym.length);
}

function commitWbTextStroke() {
    const inp = document.getElementById('bm-text-input');
    const sizeEl = document.getElementById('bm-text-size');
    const text = (inp?.value || '').trim();
    const pt = bmLiveState.pendingTextPt;
    closeWbTextBox();
    if (!text || !pt || !bmLiveState.roomId || !canUserDrawOnWb()) return;

    const fontSize = parseInt(sizeEl?.value || '36', 10);
    bmLiveState.redoStack[bmLiveState.viewPage] = [];
    db.collection("live_rooms").doc(bmLiveState.roomId).collection("strokes").add({
        uid: bmLiveState.myUid,
        page: bmLiveState.viewPage,
        type: 'text',
        text: text,
        fontSize: fontSize,
        color: bmLiveState.color,
        points: [pt],
        createdAt: Date.now()
    }).catch(err => console.error("Metin kaydı hatası:", err));
}

// ---------------- KEMENT (SEÇ, TAŞI, ÇOĞALT, SİL) ----------------
function pointInPolygon(pt, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const xi = poly[i].x, yi = poly[i].y;
        const xj = poly[j].x, yj = poly[j].y;
        const intersect = ((yi > pt.y) !== (yj > pt.y))
            && (pt.x < ((xj - xi) * (pt.y - yi)) / ((yj - yi) || 1e-9) + xi);
        if (intersect) inside = !inside;
    }
    return inside;
}

function getStrokeBoundsNorm(s) {
    const pts = s.points || [];
    if (!pts.length) return null;
    if (s.type === 'text') {
        const lines = String(s.text || '').split('\n');
        const maxChars = Math.max(1, ...lines.map(l => l.length));
        const fs = s.fontSize || 36;
        const wNorm = Math.min(0.6, (maxChars * fs * 0.58) / 1600);
        const hNorm = Math.min(0.4, (lines.length * fs * 1.25) / 1000);
        return { minX: pts[0].x, maxX: pts[0].x + wNorm, minY: pts[0].y - (fs / 1000), maxY: pts[0].y + hNorm - (fs / 1000) };
    }
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    pts.forEach(p => {
        if (p.x < minX) minX = p.x;
        if (p.x > maxX) maxX = p.x;
        if (p.y < minY) minY = p.y;
        if (p.y > maxY) maxY = p.y;
    });
    return { minX, maxX, minY, maxY };
}

function getSelectedStrokesBounds() {
    const ids = new Set(bmLiveState.selectedStrokeIds || []);
    if (!ids.size) return null;
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    let found = false;
    bmLiveState.strokes.forEach(s => {
        if (!ids.has(s.id) || (s.page || 1) !== bmLiveState.viewPage) return;
        const b = getStrokeBoundsNorm(s);
        if (!b) return;
        found = true;
        if (b.minX < minX) minX = b.minX;
        if (b.maxX > maxX) maxX = b.maxX;
        if (b.minY < minY) minY = b.minY;
        if (b.maxY > maxY) maxY = b.maxY;
    });
    return found ? { minX, maxX, minY, maxY } : null;
}

function updateLassoActionBar() {
    const bar = document.getElementById('bm-lasso-bar');
    const cnt = document.getElementById('bm-lasso-count');
    const n = (bmLiveState.selectedStrokeIds || []).length;
    if (!bar) return;
    bar.classList.toggle('hidden', n === 0);
    if (cnt) cnt.innerText = `${n} çizim seçili`;
}

function clearWbSelection(redraw = true) {
    bmLiveState.selectedStrokeIds = [];
    bmLiveState.lassoPoly = null;
    bmLiveState.lassoDrag = null;
    updateLassoActionBar();
    if (redraw) renderWbCanvas();
}

async function duplicateSelectedWbStrokes() {
    const ids = new Set(bmLiveState.selectedStrokeIds || []);
    if (!ids.size || !bmLiveState.roomId || !canUserDrawOnWb()) return;
    const selected = bmLiveState.strokes.filter(s => ids.has(s.id));
    const col = db.collection("live_rooms").doc(bmLiveState.roomId).collection("strokes");
    const batch = db.batch();
    const newIds = [];
    selected.forEach((s, idx) => {
        const ref = col.doc();
        newIds.push(ref.id);
        const shiftedPts = (s.points || []).map(p => ({
            x: Math.round((p.x + 0.025) * 10000) / 10000,
            y: Math.round((p.y + 0.025) * 10000) / 10000
        }));
        const copy = { ...s, uid: bmLiveState.myUid, points: shiftedPts, createdAt: Date.now() + idx };
        delete copy.id;
        batch.set(ref, copy);
    });
    await batch.commit().catch(err => console.error("Çoğaltma hatası:", err));
    bmLiveState.selectedStrokeIds = newIds;
    updateLassoActionBar();
}

async function deleteSelectedWbStrokes() {
    const ids = bmLiveState.selectedStrokeIds || [];
    if (!ids.length || !bmLiveState.roomId) return;
    const col = db.collection("live_rooms").doc(bmLiveState.roomId).collection("strokes");
    const batch = db.batch();
    ids.forEach(id => batch.delete(col.doc(id)));
    clearWbSelection();
    await batch.commit().catch(err => console.error("Toplu silme hatası:", err));
}

// ---------------- DERS İÇİ SOHBET & HIZLI TEPKİLER ----------------
function toggleBmChatDrawer() {
    bmLiveState.chatOpen = !bmLiveState.chatOpen;
    const drawer = document.getElementById('bm-chat-drawer');
    if (drawer) drawer.classList.toggle('hidden', !bmLiveState.chatOpen);
    if (bmLiveState.chatOpen) {
        bmLiveState.unreadChatCount = 0;
        bmLiveState.lastSeenChatTs = Date.now();
        updateBmChatBadge();
        renderBmChatList();
    }
}

function updateBmChatBadge() {
    const badge = document.getElementById('bm-chat-badge');
    if (!badge) return;
    const n = bmLiveState.unreadChatCount || 0;
    badge.innerText = n > 9 ? '9+' : String(n);
    badge.classList.toggle('hidden', n === 0);
}

function playBmNotifyTone() {
    try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(660, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.12);
        gain.gain.setValueAtTime(0.08, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.26);
    } catch (_) {}
}

function showBmReactionToast(text) {
    const el = document.getElementById('bm-reaction-toast');
    if (!el) return;
    el.innerText = text;
    el.classList.remove('hidden');
    if (bmLiveState.toastTimer) clearTimeout(bmLiveState.toastTimer);
    bmLiveState.toastTimer = setTimeout(() => el.classList.add('hidden'), 4000);
}

function handleBmChatSnapshot(msgs) {
    const prevLen = (bmLiveState.chatMessages || []).length;
    bmLiveState.chatMessages = msgs;

    if (msgs.length > prevLen) {
        const newest = msgs[msgs.length - 1];
        if (newest && newest.uid !== bmLiveState.myUid && (newest.createdAt || 0) > (bmLiveState.lastSeenChatTs || 0)) {
            playBmNotifyTone();
            if (newest.reaction) {
                showBmReactionToast(`${newest.name}: ${newest.reaction}`);
            } else if (!bmLiveState.chatOpen) {
                showBmReactionToast(`💬 ${newest.name}: ${newest.text.slice(0, 45)}`);
            }
            if (!bmLiveState.chatOpen) {
                bmLiveState.unreadChatCount = (bmLiveState.unreadChatCount || 0) + 1;
                updateBmChatBadge();
            } else {
                bmLiveState.lastSeenChatTs = Date.now();
            }
        }
    }
    renderBmChatList();
}

function renderBmChatList() {
    const list = document.getElementById('bm-chat-list');
    if (!list) return;
    const msgs = bmLiveState.chatMessages || [];
    if (!msgs.length) {
        list.innerHTML = `<div class="text-center text-slate-500 py-8">Henüz mesaj yok. Cevabınızı yazabilir veya yukarıdan hızlı tepki gönderebilirsiniz.</div>`;
        return;
    }
    list.innerHTML = msgs.map(m => {
        const isMe = m.uid === bmLiveState.myUid;
        const safeName = typeof escapeHtml === 'function' ? escapeHtml(m.name || '') : (m.name || '');
        const safeText = typeof escapeHtml === 'function' ? escapeHtml(m.reaction || m.text || '') : (m.reaction || m.text || '');
        if (m.reaction) {
            return `<div class="text-center py-1 px-2 rounded-lg bg-slate-800/80 border border-slate-700 text-amber-300 font-bold">${safeName} · ${safeText}</div>`;
        }
        return `
            <div class="flex flex-col ${isMe ? 'items-end' : 'items-start'}">
                <span class="text-[10px] text-slate-400 mb-0.5 px-1">${safeName}</span>
                <div class="max-w-[85%] px-3 py-1.5 rounded-xl break-words ${isMe ? 'bg-emerald-700 text-white' : 'bg-slate-800 text-slate-100 border border-slate-700'}">${safeText}</div>
            </div>`;
    }).join('');
    list.scrollTop = list.scrollHeight;
}

function sendBmChatMessage(event) {
    event.preventDefault();
    const inp = document.getElementById('bm-chat-input');
    const text = (inp?.value || '').trim();
    if (!text || !bmLiveState.roomId || !bmLiveState.myUid) return;
    inp.value = '';
    db.collection("live_rooms").doc(bmLiveState.roomId).collection("chat").add({
        uid: bmLiveState.myUid,
        name: bmLiveState.myName || 'Katılımcı',
        role: bmLiveState.isStaff ? 'teacher' : 'student',
        text: text,
        createdAt: Date.now()
    }).catch(err => console.error("Sohbet gönderim hatası:", err));
}

function sendBmQuickReaction(label) {
    if (!bmLiveState.roomId || !bmLiveState.myUid) return;
    showBmReactionToast(`Sen: ${label}`);
    db.collection("live_rooms").doc(bmLiveState.roomId).collection("chat").add({
        uid: bmLiveState.myUid,
        name: bmLiveState.myName || 'Katılımcı',
        role: bmLiveState.isStaff ? 'teacher' : 'student',
        reaction: label,
        text: label,
        createdAt: Date.now()
    }).catch(() => {});
}

// ---------------- ÇİZGİ SİLGİSİ (DOKUN-SİL) HESAPLAMASI ----------------
function distPointToSeg(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1, dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) return Math.hypot(px - x1, py - y1);
    let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function tryStrokeEraseAt(pt) {
    const W = 1600, H = 1000;
    const px = pt.x * W, py = pt.y * H;
    const threshold = 20;
    const p = bmLiveState.viewPage;

    const candidates = bmLiveState.strokes.filter(s =>
        (s.page || 1) === p
        && s.type !== 'eraser'
        && !bmLiveState.deletingIds.has(s.id)
        && (bmLiveState.isStaff || s.uid === bmLiveState.myUid)
    );

    for (const s of candidates) {
        const pts = s.points || [];
        if (!pts.length) continue;
        let hit = false;

        if (s.type === 'text') {
            const b = getStrokeBoundsNorm(s);
            if (b && pt.x >= b.minX - 0.01 && pt.x <= b.maxX + 0.01 && pt.y >= b.minY - 0.01 && pt.y <= b.maxY + 0.01) {
                hit = true;
            }
        } else if (['rect', 'circle', 'triangle', 'rightTriangle', 'numberLine'].includes(s.type) && pts.length >= 2) {
            const x0 = pts[0].x * W, y0 = pts[0].y * H, x1 = pts[1].x * W, y1 = pts[1].y * H;
            if (s.type === 'rect') {
                hit = distPointToSeg(px, py, x0, y0, x1, y0) < threshold
                   || distPointToSeg(px, py, x1, y0, x1, y1) < threshold
                   || distPointToSeg(px, py, x1, y1, x0, y1) < threshold
                   || distPointToSeg(px, py, x0, y1, x0, y0) < threshold;
            } else if (s.type === 'triangle') {
                const mx = (x0 + x1) / 2;
                hit = distPointToSeg(px, py, mx, y0, x0, y1) < threshold
                   || distPointToSeg(px, py, x0, y1, x1, y1) < threshold
                   || distPointToSeg(px, py, x1, y1, mx, y0) < threshold;
            } else if (s.type === 'rightTriangle') {
                hit = distPointToSeg(px, py, x0, y0, x0, y1) < threshold
                   || distPointToSeg(px, py, x0, y1, x1, y1) < threshold
                   || distPointToSeg(px, py, x1, y1, x0, y0) < threshold;
            } else if (s.type === 'numberLine') {
                hit = distPointToSeg(px, py, x0, y0, x1, y0) < threshold + 10;
            } else if (s.type === 'circle') {
                const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
                const rx = Math.max(10, Math.abs(x1 - x0) / 2), ry = Math.max(10, Math.abs(y1 - y0) / 2);
                const normDist = Math.hypot((px - cx) / rx, (py - cy) / ry);
                hit = Math.abs(normDist - 1) < (threshold / Math.min(rx, ry));
            }
        } else if (pts.length === 1) {
            hit = Math.hypot(px - pts[0].x * W, py - pts[0].y * H) < threshold;
        } else {
            for (let i = 0; i < pts.length - 1; i++) {
                if (distPointToSeg(px, py, pts[i].x * W, pts[i].y * H, pts[i + 1].x * W, pts[i + 1].y * H) < threshold + (s.width || 4) / 2) {
                    hit = true;
                    break;
                }
            }
        }

        if (hit) {
            bmLiveState.deletingIds.add(s.id);
            if (!bmLiveState.redoStack[p]) bmLiveState.redoStack[p] = [];
            const copy = { ...s };
            delete copy.id;
            bmLiveState.redoStack[p].push(copy);

            db.collection("live_rooms").doc(bmLiveState.roomId).collection("strokes").doc(s.id).delete()
                .finally(() => bmLiveState.deletingIds.delete(s.id));
        }
    }
}

// ---------------- CANVAS POINTER, PINCH-ZOOM & KEMENT OLAYLARI ----------------
function bindWbCanvasEvents() {
    const canvas = document.getElementById('bm-wb-canvas');
    const container = document.getElementById('bm-wb-container');
    const modal = document.getElementById('balmath-live-modal');
    if (!canvas) return;
    if (!bmLiveState.activePointers) bmLiveState.activePointers = new Map();

    const blockBrowserMenus = (e) => {
        if (!bmLiveState.active) return;
        if (e.target && e.target.closest('input, textarea, select, #bm-chat-list')) return;
        e.preventDefault();
    };
    if (modal) {
        modal.addEventListener('contextmenu', blockBrowserMenus, { passive: false });
        modal.addEventListener('selectstart', blockBrowserMenus, { passive: false });
    }
    canvas.addEventListener('contextmenu', (e) => e.preventDefault(), { passive: false });
    canvas.addEventListener('touchstart', (e) => { if (bmLiveState.active) e.preventDefault(); }, { passive: false });
    canvas.addEventListener('touchmove', (e) => { if (bmLiveState.active) e.preventDefault(); }, { passive: false });

    if (container) {
        container.addEventListener('touchstart', (e) => {
            if (!bmLiveState.active) return;
            if (e.target && e.target.closest('button, input, textarea, label, select, #bm-chat-drawer, #bm-text-modal')) return;
            e.preventDefault();
        }, { passive: false });
        container.addEventListener('touchmove', (e) => {
            if (!bmLiveState.active) return;
            if (e.target && e.target.closest('button, input, textarea, label, select, #bm-chat-drawer, #bm-text-modal')) return;
            e.preventDefault();
        }, { passive: false });

        container.addEventListener('wheel', (e) => {
            if (!bmLiveState.active) return;
            if (e.target && e.target.closest('#bm-chat-drawer, #bm-text-modal')) return;
            e.preventDefault();
            if (e.ctrlKey || e.metaKey || bmLiveState.zoom === 1) {
                const delta = e.deltaY < 0 ? 0.15 : -0.15;
                stepWbZoom(delta);
            } else {
                bmLiveState.panX = (bmLiveState.panX || 0) - e.deltaX;
                bmLiveState.panY = (bmLiveState.panY || 0) - e.deltaY;
                applyWbZoomTransform();
            }
        }, { passive: false });
    }

    document.getElementById('bm-text-input')?.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && (e.ctrlKey || !e.shiftKey)) {
            e.preventDefault();
            commitWbTextStroke();
        }
    });

    const getNormPos = (e) => {
        const rect = canvas.getBoundingClientRect();
        return {
            x: Math.round(((e.clientX - rect.left) / rect.width) * 10000) / 10000,
            y: Math.round(((e.clientY - rect.top) / rect.height) * 10000) / 10000
        };
    };

    canvas.addEventListener('pointerdown', (e) => {
        closeWbPopovers();
        if (!bmLiveState.active) return;
        e.preventDefault();
        if (window.getSelection) { try { window.getSelection().removeAllRanges(); } catch (_) {} }

        bmLiveState.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY, type: e.pointerType });

        if (bmLiveState.activePointers.size === 2) {
            bmLiveState.isDrawing = false;
            bmLiveState.currentStroke = null;
            bmLiveState.lassoPoly = null;
            bmLiveState.lassoDrag = null;
            const pts = Array.from(bmLiveState.activePointers.values());
            const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) || 1;
            const midX = (pts[0].x + pts[1].x) / 2;
            const midY = (pts[0].y + pts[1].y) / 2;
            bmLiveState.pinchState = {
                startDist: dist,
                startZoom: bmLiveState.zoom || 1,
                startMidX: midX,
                startMidY: midY,
                startPanX: bmLiveState.panX || 0,
                startPanY: bmLiveState.panY || 0
            };
            renderWbCanvas();
            return;
        }

        if (bmLiveState.tool === 'laser' && bmLiveState.isStaff) {
            try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
            bmLiveState.isDrawing = true;
            emitLaserPoint(getNormPos(e));
            return;
        }

        if (bmLiveState.tool === 'moveImage' && bmLiveState.isStaff) {
            const curImg = getCurrentPageImg();
            if (!curImg) return;
            try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
            const pt = getNormPos(e);
            bmLiveState.dragImgState = { startPt: pt, origX: curImg.x ?? 0.03, origY: curImg.y ?? 0.04 };
            return;
        }

        if (!canUserDrawOnWb()) return;
        if (bmLiveState.penOnly && e.pointerType === 'touch') return;

        const pt = getNormPos(e);

        if (bmLiveState.tool === 'text') {
            openWbTextBox(pt);
            return;
        }

        try { canvas.setPointerCapture(e.pointerId); } catch (_) {}

        if (bmLiveState.tool === 'lasso') {
            const selBox = getSelectedStrokesBounds();
            if (selBox && pt.x >= selBox.minX - 0.02 && pt.x <= selBox.maxX + 0.02 && pt.y >= selBox.minY - 0.02 && pt.y <= selBox.maxY + 0.02) {
                bmLiveState.lassoDrag = { startPt: pt, dx: 0, dy: 0 };
            } else {
                clearWbSelection(false);
                bmLiveState.lassoPoly = [pt];
            }
            bmLiveState.isDrawing = true;
            renderWbCanvas();
            return;
        }

        if (bmLiveState.tool === 'strokeEraser') {
            bmLiveState.isDrawing = true;
            tryStrokeEraseAt(pt);
            return;
        }

        const isShape = BM_SHAPE_TYPES.includes(bmLiveState.tool);
        bmLiveState.isDrawing = true;
        bmLiveState.currentStroke = {
            uid: bmLiveState.myUid,
            page: bmLiveState.viewPage,
            type: bmLiveState.tool,
            color: bmLiveState.tool === 'highlighter' ? '#facc15' : bmLiveState.color,
            width: bmLiveState.tool === 'eraser' ? bmLiveState.eraserSize : (bmLiveState.tool === 'highlighter' ? 22 : bmLiveState.width),
            points: isShape ? [pt, pt] : [pt]
        };
        renderWbCanvas();
    });

    canvas.addEventListener('pointermove', (e) => {
        if (!bmLiveState.active) return;
        e.preventDefault();

        if (bmLiveState.activePointers.has(e.pointerId)) {
            bmLiveState.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY, type: e.pointerType });
        }

        if (bmLiveState.activePointers.size === 2 && bmLiveState.pinchState) {
            const pts = Array.from(bmLiveState.activePointers.values());
            const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) || 1;
            const midX = (pts[0].x + pts[1].x) / 2;
            const midY = (pts[0].y + pts[1].y) / 2;
            const ps = bmLiveState.pinchState;
            bmLiveState.zoom = Math.max(1, Math.min(3.5, ps.startZoom * (dist / ps.startDist)));
            bmLiveState.panX = ps.startPanX + (midX - ps.startMidX);
            bmLiveState.panY = ps.startPanY + (midY - ps.startMidY);
            applyWbZoomTransform();
            return;
        }

        if (bmLiveState.dragImgState && bmLiveState.tool === 'moveImage') {
            const curImg = getCurrentPageImg();
            if (!curImg) return;
            const pt = getNormPos(e);
            curImg.x = Math.max(-0.2, Math.min(0.85, bmLiveState.dragImgState.origX + (pt.x - bmLiveState.dragImgState.startPt.x)));
            curImg.y = Math.max(-0.2, Math.min(0.85, bmLiveState.dragImgState.origY + (pt.y - bmLiveState.dragImgState.startPt.y)));
            renderWbCanvas();
            return;
        }

        if (!bmLiveState.isDrawing) return;
        if (bmLiveState.tool === 'laser') {
            emitLaserPoint(getNormPos(e));
            return;
        }
        if (bmLiveState.penOnly && e.pointerType === 'touch') return;

        if (bmLiveState.tool === 'lasso') {
            const pt = getNormPos(e);
            if (bmLiveState.lassoDrag) {
                bmLiveState.lassoDrag.dx = pt.x - bmLiveState.lassoDrag.startPt.x;
                bmLiveState.lassoDrag.dy = pt.y - bmLiveState.lassoDrag.startPt.y;
            } else if (bmLiveState.lassoPoly) {
                const last = bmLiveState.lassoPoly[bmLiveState.lassoPoly.length - 1];
                if (Math.hypot(pt.x - last.x, pt.y - last.y) >= 0.004) bmLiveState.lassoPoly.push(pt);
            }
            renderWbCanvas();
            return;
        }

        if (bmLiveState.tool === 'strokeEraser') {
            tryStrokeEraseAt(getNormPos(e));
            return;
        }

        if (!bmLiveState.currentStroke) return;
        const isShape = BM_SHAPE_TYPES.includes(bmLiveState.currentStroke.type);
        if (isShape) {
            bmLiveState.currentStroke.points[1] = getNormPos(e);
            renderWbCanvas();
        } else {
            const events = (typeof e.getCoalescedEvents === 'function' && e.getCoalescedEvents().length)
                ? e.getCoalescedEvents()
                : [e];
            const pts = bmLiveState.currentStroke.points;
            let added = false;
            for (const ev of events) {
                const pt = getNormPos(ev);
                const last = pts[pts.length - 1];
                if (Math.hypot(pt.x - last.x, pt.y - last.y) >= 0.0018) {
                    pts.push(pt);
                    added = true;
                }
            }
            if (added) renderWbCanvas();
        }
    });

    const finishPointer = (e) => {
        if (e && e.pointerId !== undefined) {
            bmLiveState.activePointers.delete(e.pointerId);
            try { canvas.releasePointerCapture(e.pointerId); } catch (_) {}
        }
        if (bmLiveState.activePointers.size < 2) {
            bmLiveState.pinchState = null;
        }

        if (bmLiveState.dragImgState) {
            const curImg = getCurrentPageImg();
            bmLiveState.dragImgState = null;
            if (curImg && bmLiveState.isStaff && bmLiveState.roomId) {
                db.collection("live_rooms").doc(bmLiveState.roomId)
                    .collection("pages").doc(`page_${bmLiveState.viewPage}`)
                    .update({ x: curImg.x, y: curImg.y }).catch(() => {});
            }
            return;
        }

        if (!bmLiveState.isDrawing) return;
        bmLiveState.isDrawing = false;

        if (bmLiveState.tool === 'lasso') {
            if (bmLiveState.lassoDrag) {
                const { dx, dy } = bmLiveState.lassoDrag;
                bmLiveState.lassoDrag = null;
                if (Math.hypot(dx, dy) > 0.002 && bmLiveState.roomId) {
                    const ids = new Set(bmLiveState.selectedStrokeIds || []);
                    const col = db.collection("live_rooms").doc(bmLiveState.roomId).collection("strokes");
                    const batch = db.batch();
                    bmLiveState.strokes.forEach(s => {
                        if (!ids.has(s.id)) return;
                        const movedPts = (s.points || []).map(p => ({
                            x: Math.round((p.x + dx) * 10000) / 10000,
                            y: Math.round((p.y + dy) * 10000) / 10000
                        }));
                        s.points = movedPts;
                        batch.update(col.doc(s.id), { points: movedPts });
                    });
                    batch.commit().catch(err => console.error("Kement taşıma hatası:", err));
                }
                renderWbCanvas();
                return;
            }
            if (bmLiveState.lassoPoly && bmLiveState.lassoPoly.length >= 3) {
                const poly = bmLiveState.lassoPoly;
                const p = bmLiveState.viewPage;
                const matched = [];
                bmLiveState.strokes.forEach(s => {
                    if ((s.page || 1) !== p || s.type === 'eraser') return;
                    if (!bmLiveState.isStaff && s.uid !== bmLiveState.myUid) return;
                    const pts = s.points || [];
                    const b = getStrokeBoundsNorm(s);
                    const center = b ? { x: (b.minX + b.maxX) / 2, y: (b.minY + b.maxY) / 2 } : null;
                    if ((center && pointInPolygon(center, poly)) || pts.some(pt => pointInPolygon(pt, poly))) {
                        matched.push(s.id);
                    }
                });
                bmLiveState.selectedStrokeIds = matched;
            }
            bmLiveState.lassoPoly = null;
            updateLassoActionBar();
            renderWbCanvas();
            return;
        }

        if (!bmLiveState.currentStroke) return;
        const strokeToSave = bmLiveState.currentStroke;
        bmLiveState.currentStroke = null;

        const isShape = BM_SHAPE_TYPES.includes(strokeToSave.type);
        if (isShape && strokeToSave.points.length >= 2) {
            const d = Math.hypot(strokeToSave.points[1].x - strokeToSave.points[0].x, strokeToSave.points[1].y - strokeToSave.points[0].y);
            if (d < 0.004) { renderWbCanvas(); return; }
        }

        bmLiveState.redoStack[strokeToSave.page] = [];
        if (strokeToSave.points.length >= 1 && bmLiveState.roomId) {
            db.collection("live_rooms").doc(bmLiveState.roomId).collection("strokes").add({
                ...strokeToSave,
                createdAt: Date.now()
            }).catch(err => console.error("Çizim kaydı hatası:", err));
        }
    };

    canvas.addEventListener('pointerup', finishPointer);
    canvas.addEventListener('pointercancel', finishPointer);

    window.addEventListener('paste', (e) => {
        if (!bmLiveState.active || !bmLiveState.isStaff) return;
        const items = e.clipboardData?.items;
        if (!items) return;
        for (const item of items) {
            if (item.type.startsWith('image/')) {
                const file = item.getAsFile();
                if (file) processAndSetWbImageFile(file);
                break;
            }
        }
    });
}

// ---------------- ÇİZİM MOTORU ----------------
function renderWbCanvas() {
    const canvas = document.getElementById('bm-wb-canvas');
    if (!canvas) return;
    renderWbPageToCanvas(canvas, bmLiveState.viewPage, true);
}

function renderWbPageToCanvas(targetCanvas, pageNum, includeLiveEffects) {
    const ctx = targetCanvas.getContext('2d');
    const W = targetCanvas.width, H = targetCanvas.height;

    if (bmLiveState.bgMode === 'dark') {
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 0, W, H);
    } else {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, W, H);

        if (bmLiveState.bgMode === 'grid' || bmLiveState.bgMode === 'coord') {
            ctx.strokeStyle = '#e2e8f0';
            ctx.lineWidth = 1;
            ctx.beginPath();
            for (let x = 0; x <= W; x += 40) { ctx.moveTo(x, 0); ctx.lineTo(x, H); }
            for (let y = 0; y <= H; y += 40) { ctx.moveTo(0, y); ctx.lineTo(W, y); }
            ctx.stroke();
        } else if (bmLiveState.bgMode === 'dots') {
            ctx.fillStyle = '#cbd5e1';
            for (let x = 40; x < W; x += 40) {
                for (let y = 40; y < H; y += 40) {
                    ctx.beginPath();
                    ctx.arc(x, y, 2.2, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
        }

        if (bmLiveState.bgMode === 'coord') {
            const cx = W / 2, cy = H / 2;
            ctx.save();
            ctx.strokeStyle = '#334155';
            ctx.fillStyle = '#334155';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(40, cy); ctx.lineTo(W - 40, cy);
            ctx.moveTo(cx, H - 40); ctx.lineTo(cx, 40);
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(W - 35, cy); ctx.lineTo(W - 52, cy - 8); ctx.lineTo(W - 52, cy + 8); ctx.closePath(); ctx.fill();
            ctx.beginPath();
            ctx.moveTo(cx, 35); ctx.lineTo(cx - 8, 52); ctx.lineTo(cx + 8, 52); ctx.closePath(); ctx.fill();

            ctx.lineWidth = 1.5;
            ctx.beginPath();
            for (let x = cx % 40; x < W - 50; x += 40) { if (x > 50) { ctx.moveTo(x, cy - 5); ctx.lineTo(x, cy + 5); } }
            for (let y = cy % 40; y < H - 50; y += 40) { if (y > 50) { ctx.moveTo(cx - 5, y); ctx.lineTo(cx + 5, y); } }
            ctx.stroke();

            ctx.font = 'bold 22px sans-serif';
            ctx.fillText('x', W - 38, cy + 28);
            ctx.fillText('y', cx + 14, 48);
            ctx.font = '18px sans-serif';
            ctx.fillText('O', cx - 22, cy + 22);
            ctx.restore();
        }
    }

    const pageImg = bmLiveState.pageImages[pageNum];
    if (pageImg && pageImg.imgObj) {
        const img = pageImg.imgObj;
        const scaleFrac = pageImg.scale || 0.45;
        const maxW = W * scaleFrac;
        const maxH = H * scaleFrac * 1.25;
        const fit = Math.min(maxW / img.width, maxH / img.height);
        const dw = img.width * fit;
        const dh = img.height * fit;
        const dx = (pageImg.x ?? 0.03) * W;
        const dy = (pageImg.y ?? 0.04) * H;
        const rot = ((pageImg.rot || 0) * Math.PI) / 180;

        ctx.save();
        ctx.translate(dx + dw / 2, dy + dh / 2);
        ctx.rotate(rot);
        ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
        if (includeLiveEffects && bmLiveState.tool === 'moveImage' && bmLiveState.isStaff) {
            ctx.strokeStyle = '#3b82f6';
            ctx.lineWidth = 3;
            ctx.setLineDash([10, 6]);
            ctx.strokeRect(-dw / 2 - 4, -dh / 2 - 4, dw + 8, dh + 8);
        }
        ctx.restore();
    }

    const inkCtx = bmInkCanvas.getContext('2d');
    inkCtx.clearRect(0, 0, W, H);

    const selectedSet = new Set(includeLiveEffects ? (bmLiveState.selectedStrokeIds || []) : []);
    const dragDx = (includeLiveEffects && bmLiveState.lassoDrag) ? bmLiveState.lassoDrag.dx : 0;
    const dragDy = (includeLiveEffects && bmLiveState.lassoDrag) ? bmLiveState.lassoDrag.dy : 0;

    const pageStrokes = bmLiveState.strokes.filter(s => (s.page || 1) === pageNum);
    const allStrokes = (includeLiveEffects && bmLiveState.currentStroke && bmLiveState.currentStroke.page === pageNum)
        ? [...pageStrokes, bmLiveState.currentStroke]
        : pageStrokes;

    allStrokes.forEach(s => {
        const isSel = selectedSet.has(s.id);
        drawSingleWbStroke(inkCtx, s, W, H, isSel ? dragDx : 0, isSel ? dragDy : 0);
    });
    ctx.drawImage(bmInkCanvas, 0, 0);

    if (includeLiveEffects) {
        if (bmLiveState.lassoPoly && bmLiveState.lassoPoly.length > 1) {
            ctx.save();
            ctx.strokeStyle = '#6366f1';
            ctx.fillStyle = 'rgba(99, 102, 241, 0.12)';
            ctx.lineWidth = 2.5;
            ctx.setLineDash([8, 6]);
            ctx.beginPath();
            ctx.moveTo(bmLiveState.lassoPoly[0].x * W, bmLiveState.lassoPoly[0].y * H);
            for (let i = 1; i < bmLiveState.lassoPoly.length; i++) {
                ctx.lineTo(bmLiveState.lassoPoly[i].x * W, bmLiveState.lassoPoly[i].y * H);
            }
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.restore();
        }
        if (selectedSet.size > 0) {
            const b = getSelectedStrokesBounds();
            if (b) {
                ctx.save();
                ctx.strokeStyle = '#3b82f6';
                ctx.fillStyle = 'rgba(59, 130, 246, 0.06)';
                ctx.lineWidth = 2.5;
                ctx.setLineDash([10, 6]);
                const rx = (b.minX + dragDx) * W - 12;
                const ry = (b.minY + dragDy) * H - 12;
                const rw = (b.maxX - b.minX) * W + 24;
                const rh = (b.maxY - b.minY) * H + 24;
                ctx.fillRect(rx, ry, rw, rh);
                ctx.strokeRect(rx, ry, rw, rh);
                ctx.restore();
            }
        }
    }

    if (includeLiveEffects && bmLiveState.laser && (Date.now() - bmLiveState.laser.t < 1500)) {
        const lx = bmLiveState.laser.x * W;
        const ly = bmLiveState.laser.y * H;
        ctx.save();
        const grad = ctx.createRadialGradient(lx, ly, 2, lx, ly, 24);
        grad.addColorStop(0, 'rgba(239, 68, 68, 1)');
        grad.addColorStop(0.4, 'rgba(239, 68, 68, 0.55)');
        grad.addColorStop(1, 'rgba(239, 68, 68, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(lx, ly, 24, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(lx, ly, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}

function drawSingleWbStroke(ctx, s, W, H, offX = 0, offY = 0) {
    const pts = s.points;
    if (!pts || !pts.length) return;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = s.width || 3.8;

    const strokeType = s.type || (s.highlighter ? 'highlighter' : 'pen');
    const resolvedColor = (bmLiveState.bgMode === 'dark' && s.color === '#0f172a') ? '#f8fafc' : (s.color || '#0f172a');

    if (strokeType === 'text') {
        const fs = s.fontSize || 36;
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = resolvedColor;
        ctx.font = `700 ${fs}px Inter, sans-serif`;
        const lines = String(s.text || '').split('\n');
        const baseX = (pts[0].x + offX) * W;
        const baseY = (pts[0].y + offY) * H;
        lines.forEach((line, idx) => ctx.fillText(line, baseX, baseY + idx * (fs * 1.25)));
        ctx.restore();
        return;
    }

    if (strokeType === 'eraser') {
        ctx.globalCompositeOperation = 'destination-out';
        ctx.strokeStyle = 'rgba(0,0,0,1)';
    } else {
        ctx.globalCompositeOperation = 'source-over';
        ctx.strokeStyle = resolvedColor;
        ctx.fillStyle = resolvedColor;
        ctx.globalAlpha = strokeType === 'highlighter' ? 0.35 : 1;
    }

    if (BM_SHAPE_TYPES.includes(strokeType) && pts.length >= 2) {
        const x0 = (pts[0].x + offX) * W, y0 = (pts[0].y + offY) * H;
        const x1 = (pts[1].x + offX) * W, y1 = (pts[1].y + offY) * H;
        if (strokeType === 'dashed') ctx.setLineDash([16, 12]);

        ctx.beginPath();
        if (strokeType === 'line' || strokeType === 'dashed' || strokeType === 'arrow') {
            ctx.moveTo(x0, y0);
            ctx.lineTo(x1, y1);
            ctx.stroke();
            if (strokeType === 'arrow') {
                const angle = Math.atan2(y1 - y0, x1 - x0);
                const headLen = Math.max(16, (s.width || 4) * 4);
                ctx.beginPath();
                ctx.moveTo(x1, y1);
                ctx.lineTo(x1 - headLen * Math.cos(angle - Math.PI / 6), y1 - headLen * Math.sin(angle - Math.PI / 6));
                ctx.moveTo(x1, y1);
                ctx.lineTo(x1 - headLen * Math.cos(angle + Math.PI / 6), y1 - headLen * Math.sin(angle + Math.PI / 6));
                ctx.stroke();
            }
        } else if (strokeType === 'rect') {
            ctx.strokeRect(x0, y0, x1 - x0, y1 - y0);
        } else if (strokeType === 'circle') {
            const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
            const rx = Math.abs(x1 - x0) / 2, ry = Math.abs(y1 - y0) / 2;
            ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
            ctx.stroke();
        } else if (strokeType === 'triangle') {
            ctx.moveTo((x0 + x1) / 2, y0);
            ctx.lineTo(x0, y1);
            ctx.lineTo(x1, y1);
            ctx.closePath();
            ctx.stroke();
        } else if (strokeType === 'rightTriangle') {
            ctx.moveTo(x0, y0);
            ctx.lineTo(x0, y1);
            ctx.lineTo(x1, y1);
            ctx.closePath();
            ctx.stroke();
            const sq = Math.min(26, Math.abs(x1 - x0) * 0.25, Math.abs(y1 - y0) * 0.25);
            if (sq >= 6) {
                const sx = Math.sign(x1 - x0) || 1;
                const sy = Math.sign(y0 - y1) || -1;
                ctx.beginPath();
                ctx.moveTo(x0 + sx * sq, y1);
                ctx.lineTo(x0 + sx * sq, y1 + sy * sq);
                ctx.lineTo(x0, y1 + sy * sq);
                ctx.stroke();
            }
        } else if (strokeType === 'numberLine') {
            const leftX = Math.min(x0, x1), rightX = Math.max(x0, x1);
            const len = rightX - leftX;
            ctx.moveTo(leftX, y0);
            ctx.lineTo(rightX, y0);
            ctx.stroke();
            const head = 14;
            ctx.beginPath();
            ctx.moveTo(rightX, y0); ctx.lineTo(rightX - head, y0 - 7);
            ctx.moveTo(rightX, y0); ctx.lineTo(rightX - head, y0 + 7);
            ctx.moveTo(leftX, y0); ctx.lineTo(leftX + head, y0 - 7);
            ctx.moveTo(leftX, y0); ctx.lineTo(leftX + head, y0 + 7);
            const inner = Math.max(0, len - 56);
            const steps = Math.max(4, Math.min(14, Math.round(inner / 65)));
            if (inner > 40) {
                const stepW = inner / steps;
                for (let i = 0; i <= steps; i++) {
                    const tx = leftX + 28 + i * stepW;
                    ctx.moveTo(tx, y0 - 9);
                    ctx.lineTo(tx, y0 + 9);
                }
            }
            ctx.stroke();
        }
        ctx.restore();
        return;
    }

    ctx.beginPath();
    ctx.moveTo((pts[0].x + offX) * W, (pts[0].y + offY) * H);
    if (pts.length === 1) {
        ctx.lineTo((pts[0].x + offX) * W + 0.1, (pts[0].y + offY) * H + 0.1);
    } else {
        for (let i = 1; i < pts.length - 1; i++) {
            const xc = ((pts[i].x + pts[i + 1].x) / 2 + offX) * W;
            const yc = ((pts[i].y + pts[i + 1].y) / 2 + offY) * H;
            ctx.quadraticCurveTo((pts[i].x + offX) * W, (pts[i].y + offY) * H, xc, yc);
        }
        const last = pts[pts.length - 1];
        ctx.lineTo((last.x + offX) * W, (last.y + offY) * H);
    }
    ctx.stroke();
    ctx.restore();
}