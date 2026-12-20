// // =========================================================================
// BALMATH SESSİZ KÜTÜPHANE (TAM EKRAN KARE MASA STÜDYOSU + ORTAM SESİ)
// =========================================================================
let studyRoomState = {
    members: [],
    listenerStarted: false,
    permAlerted: false,
    inRoom: false,
    modalOpen: false,
    mode: 'idle',        // 'idle' | 'focusing' | 'break' | 'free' | 'paused' | 'supervising'
    freeStartedAt: null,
    localEndsAt: null,
    heartbeatTimer: null,
    uiTickTimer: null,
    ambientType: 'off',
    audioCtx: null,
    audioNode: null,
    gainNode: null
};

const STUDY_AVATAR_GRADIENTS = [
    'from-indigo-500 to-blue-600',
    'from-emerald-500 to-teal-600',
    'from-violet-500 to-purple-600',
    'from-sky-500 to-cyan-600',
    'from-rose-500 to-pink-600',
    'from-amber-500 to-orange-600'
];

function studyEsc(str) {
    if (typeof escapeHtml === 'function') return escapeHtml(str || '');
    return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function getStudyAvatarGradient(seedStr) {
    const s = String(seedStr || 'a');
    let hash = 0;
    for (let i = 0; i < s.length; i++) hash = ((hash << 5) - hash) + s.charCodeAt(i);
    return STUDY_AVATAR_GRADIENTS[Math.abs(hash) % STUDY_AVATAR_GRADIENTS.length];
}

function getStudyTodayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function formatStudyShortName(fullName) {
    const parts = String(fullName || 'Öğrenci').trim().split(/\s+/);
    if (parts.length <= 1) return parts[0] || 'Öğrenci';
    return `${parts[0]} ${parts[parts.length - 1].charAt(0).toUpperCase()}.`;
}

function syncGoalInputs(source) {
    const libEl = document.getElementById('lib-goal-input');
    const pomoEl = document.getElementById('pomo-goal-input');
    const modalEl = document.getElementById('study-modal-goal-input');

    let val = '';
    if (source === 'lib' && libEl) val = libEl.value;
    else if (source === 'pomo' && pomoEl) val = pomoEl.value;
    else if (source === 'modal' && modalEl) val = modalEl.value;

    if (source !== 'lib' && libEl) libEl.value = val;
    if (source !== 'pomo' && pomoEl) pomoEl.value = val;
    if (source !== 'modal' && modalEl) modalEl.value = val;

    if (studyRoomState.inRoom && studyRoomState.mode !== 'supervising') {
        writeMyStudyRoomPresence();
    }
}

function getCurrentStudyGoal() {
    const g1 = document.getElementById('study-modal-goal-input')?.value?.trim() || '';
    const g2 = document.getElementById('lib-goal-input')?.value?.trim() || '';
    const g3 = document.getElementById('pomo-goal-input')?.value?.trim() || '';
    return g1 || g2 || g3 || 'Sessiz Etüt Çalışması';
}

function upsertLocalStudyMember(uid, data) {
    const idx = studyRoomState.members.findIndex(m => m.id === uid || m.uid === uid);
    const entry = { id: uid, ...data };
    if (idx >= 0) studyRoomState.members[idx] = { ...studyRoomState.members[idx], ...entry };
    else studyRoomState.members.push(entry);
}

function openStudyRoomModal() {
    const modal = document.getElementById('balmath-study-modal');
    if (!modal) return;
    startStudyRoomListener();
    studyRoomState.modalOpen = true;
    modal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';

    const isSup = studyRoomState.mode === 'supervising';
    document.getElementById('study-modal-goal-wrap')?.classList.toggle('hidden', isSup);
    document.getElementById('study-modal-timer-controls')?.classList.toggle('hidden', isSup);

    const modalGoal = document.getElementById('study-modal-goal-input');
    const libGoal = document.getElementById('lib-goal-input');
    if (modalGoal && libGoal && !modalGoal.value) modalGoal.value = libGoal.value;

    updateLibraryControlButtons();
    renderStudyRoomViews();
}

function minimizeStudyRoomModal() {
    studyRoomState.modalOpen = false;
    document.getElementById('balmath-study-modal')?.classList.add('hidden');
    document.body.style.overflow = '';
    if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
    }
    updateLibraryControlButtons();
}

function toggleStudyModalLeaderboard() {
    const lb = document.getElementById('study-modal-lb-drawer');
    if (!lb) return;
    const willOpen = lb.classList.contains('hidden');
    if (willOpen && typeof closeStudyChatDrawer === 'function') closeStudyChatDrawer();
    lb.classList.toggle('hidden');
}
function toggleStudyFullscreen() {
    const modal = document.getElementById('balmath-study-modal');
    if (!modal) return;
    if (!document.fullscreenElement) {
        if (modal.requestFullscreen) modal.requestFullscreen().catch(() => {});
        else if (modal.webkitRequestFullscreen) modal.webkitRequestFullscreen();
    } else {
        if (document.exitFullscreen) document.exitFullscreen().catch(() => {});
    }
}

function toggleStudyModalPlayPause() {
    if (studyRoomState.mode === 'free') {
        flushLiveFocusTime();
        studyRoomState.freePausedElapsedMs = studyRoomState.freeStartedAt
            ? Math.max(0, Date.now() - studyRoomState.freeStartedAt)
            : 0;
        studyRoomState.pausedFromFree = true;
        studyRoomState.mode = 'paused';
        studyRoomState.lastFocusTickAt = null;
        writeMyStudyRoomPresence();
        updateLibraryControlButtons();
        return;
    }
    if (studyRoomState.mode === 'paused' && studyRoomState.pausedFromFree) {
        studyRoomState.pausedFromFree = false;
        studyRoomState.mode = 'free';
        studyRoomState.freeStartedAt = Date.now() - (studyRoomState.freePausedElapsedMs || 0);
        studyRoomState.lastFocusTickAt = Date.now();
        writeMyStudyRoomPresence();
        updateLibraryControlButtons();
        return;
    }
    if (typeof toggleFocusTimer === 'function') toggleFocusTimer();
    updateLibraryControlButtons();
}

function switchStudyModalPreset(presetId, mins, isWork) {
    flushLiveFocusTime();
    studyRoomState.freeStartedAt = null;
    studyRoomState.pausedFromFree = false;
    studyRoomState.freePausedElapsedMs = 0;
    studyRoomState.mode = isWork ? 'focusing' : 'break';
    studyRoomState.localEndsAt = Date.now() + mins * 60 * 1000;
    if (isWork) studyRoomState.creditedInCurrentPomo = 0;
    if (typeof selectFocusPreset === 'function') selectFocusPreset(presetId, mins, isWork);
    if (typeof toggleFocusTimer === 'function') toggleFocusTimer();
    writeMyStudyRoomPresence();
    updateLibraryControlButtons();
}

function switchStudyModalFree() {
    flushLiveFocusTime();
    if (typeof focusInterval !== 'undefined' && focusInterval && typeof toggleFocusTimer === 'function') {
        toggleFocusTimer();
    }
    studyRoomState.inRoom = true;
    studyRoomState.mode = 'free';
    studyRoomState.pausedFromFree = false;
    studyRoomState.freePausedElapsedMs = 0;
    studyRoomState.freeStartedAt = Date.now();
    studyRoomState.lastFocusTickAt = Date.now();
    studyRoomState.localEndsAt = null;
    startStudyHeartbeat();
    writeMyStudyRoomPresence();
    updateLibraryControlButtons();
}
function startStudyRoomListener() {
    if (!auth || !auth.currentUser || studyRoomState.listenerStarted) return;
    studyRoomState.listenerStarted = true;

    if (studyRoomState.uiTickTimer) clearInterval(studyRoomState.uiTickTimer);
   studyRoomState.uiTickTimer = setInterval(() => {
        flushLiveFocusTime();
        renderStudyRoomViews();
        updateMyLibraryMiniTimer();
        if (typeof updateStudyChatUi === 'function') updateStudyChatUi();
    }, 1000);

    const unsub = db.collection("study_room").onSnapshot((snap) => {
        studyRoomState.members = snap.docs.map(d => ({ id: d.id, ...d.data() }));

        const uid = auth.currentUser?.uid;
        const todayKey = getStudyTodayKey();
        if (uid) {
            const mine = studyRoomState.members.find(m => m.uid === uid || m.id === uid);
            if (mine && mine.todayDate === todayKey) {
                const localStats = typeof loadFocusDailyStats === 'function' ? loadFocusDailyStats() : { sessions: 0, minutes: 0 };
                const mergedMins = Math.max(localStats.minutes || 0, mine.todayMinutes || 0);
                const mergedSess = Math.max(localStats.sessions || 0, mine.todaySessions || 0);
                const libMinEl = document.getElementById('lib-my-today-mins');
                if (libMinEl) libMinEl.innerText = `${mergedMins} dk`;
                const modalTodayEl = document.getElementById('study-modal-my-today');
                if (modalTodayEl) modalTodayEl.innerText = `${mergedMins} dk`;
                const sEl = document.getElementById('pomo-today-sessions');
                const mEl = document.getElementById('pomo-today-minutes');
                if (sEl) sEl.innerText = mergedSess;
                if (mEl) mEl.innerText = `${mergedMins} dk`;
            }
        }
        renderStudyRoomViews();
    }, (err) => {
        console.error("Sessiz kütüphane okuma hatası:", err);
        if (err && err.code === 'permission-denied' && !studyRoomState.permAlerted) {
            studyRoomState.permAlerted = true;
            alert("Sessiz Kütüphane yetki hatası: Firebase Console → Firestore Rules kısmına 'study_room' kuralını ekleyip Publish (Yayınla) yapmanız gerekiyor.");
        }
    });

    if (typeof activeUnsubscribes !== 'undefined' && Array.isArray(activeUnsubscribes)) {
        activeUnsubscribes.push(() => {
            try { unsub(); } catch (_) {}
            studyRoomState.listenerStarted = false;
            if (studyRoomState.heartbeatTimer) { clearInterval(studyRoomState.heartbeatTimer); studyRoomState.heartbeatTimer = null; }
            if (studyRoomState.uiTickTimer) { clearInterval(studyRoomState.uiTickTimer); studyRoomState.uiTickTimer = null; }
            setStudyAmbientSound('off');
        });
    }
}

async function writeMyStudyRoomPresence(extraFields = {}) {
    const authUser = auth.currentUser;
    if (!authUser) return;

    const isStaff = !!(isFounderAdmin || loggedInTeacher);
    const fullName = isFounderAdmin
        ? "Furkan Hoca"
        : (loggedInTeacher ? loggedInTeacher.name : (loggedInStudent ? loggedInStudent.name : (authUser.displayName || "Öğrenci")));
    const grade = isStaff
        ? (isFounderAdmin ? "Kurucu Gözetmen" : `${loggedInTeacher?.branch || 'Eğitmen'} Gözetmen`)
        : (loggedInStudent?.grade || "VIP Öğrenci");

    const todayKey = getStudyTodayKey();
    const existing = studyRoomState.members.find(m => m.id === authUser.uid || m.uid === authUser.uid);
    const localStats = typeof loadFocusDailyStats === 'function' ? loadFocusDailyStats() : { sessions: 0, minutes: 0 };
    const baseMins = (existing && existing.todayDate === todayKey)
        ? Math.max(existing.todayMinutes || 0, localStats.minutes || 0)
        : (localStats.minutes || 0);
    const baseSess = (existing && existing.todayDate === todayKey)
        ? Math.max(existing.todaySessions || 0, localStats.sessions || 0)
        : (localStats.sessions || 0);

    const activeEnd = (typeof focusEndTime !== 'undefined' && focusEndTime) ? focusEndTime : studyRoomState.localEndsAt;

    const payload = {
        uid: authUser.uid,
        name: fullName,
        shortName: isStaff ? fullName : formatStudyShortName(fullName),
        grade: grade,
        role: isStaff ? 'teacher' : 'student',
        status: studyRoomState.mode,
        goal: studyRoomState.mode === 'supervising' ? 'Etüt Gözetmeni' : getCurrentStudyGoal(),
        endsAt: (studyRoomState.mode === 'focusing' || studyRoomState.mode === 'break') ? (activeEnd || null) : null,
        startedAt: studyRoomState.mode === 'free' ? (studyRoomState.freeStartedAt || Date.now()) : Date.now(),
        todayDate: todayKey,
        todayMinutes: baseMins,
        todaySessions: baseSess,
        lastSeen: studyRoomState.inRoom ? Date.now() : 0,
        ...extraFields
    };

    // Giren kişi kendini gecikmesiz anında ekranda görsün
    upsertLocalStudyMember(authUser.uid, payload);
    renderStudyRoomViews();

    await db.collection("study_room").doc(authUser.uid).set(payload, { merge: true }).catch(err => {
        console.error("Kütüphane kayıt hatası:", err);
        if (err && err.code === 'permission-denied' && !studyRoomState.permAlerted) {
            studyRoomState.permAlerted = true;
            alert("Masaya kayıt yetki hatası: Firebase Rules içine 'study_room' kuralını ekleyip Publish yapın.");
        }
    });
}

function startStudyHeartbeat() {
    if (studyRoomState.heartbeatTimer) clearInterval(studyRoomState.heartbeatTimer);
    studyRoomState.heartbeatTimer = setInterval(() => {
        if (studyRoomState.inRoom) writeMyStudyRoomPresence();
    }, 30000);
}

// Öğrenci: "Masaya Otur" → Kendini kaydeder ve tam ekran stüdyoyu açar
async function joinStudyRoomFromLibrary() {
    if (!auth.currentUser) {
        alert("Sessiz Kütüphaneye katılmak için oturumunuzun açık olması gerekir.");
        return;
    }

    startStudyRoomListener();

    if (studyRoomState.inRoom) {
        openStudyRoomModal();
        return;
    }

    const modeVal = document.getElementById('lib-mode-select')?.value || 'focus25';
    syncGoalInputs('lib');

    studyRoomState.inRoom = true;
    startStudyHeartbeat();

    if (modeVal === 'free') {
        if (typeof focusInterval !== 'undefined' && focusInterval && typeof toggleFocusTimer === 'function') {
            toggleFocusTimer();
        }
        studyRoomState.mode = 'free';
        studyRoomState.freeStartedAt = Date.now();
        studyRoomState.localEndsAt = null;
    } else {
        const mins = modeVal === 'focus50' ? 50 : 25;
        studyRoomState.mode = 'focusing';
        studyRoomState.freeStartedAt = null;
        studyRoomState.localEndsAt = Date.now() + mins * 60 * 1000;
        if (typeof selectFocusPreset === 'function') selectFocusPreset(modeVal, mins, true);
        if (typeof toggleFocusTimer === 'function') toggleFocusTimer();
    }

    openStudyRoomModal();
    await writeMyStudyRoomPresence();
    updateLibraryControlButtons();
}

function syncFocusTimerToStudyRoom(nextMode) {
    if (!loggedInStudent || !auth.currentUser) return;
    startStudyRoomListener();
    if (nextMode === 'focusing' || nextMode === 'break') {
        studyRoomState.inRoom = true;
        studyRoomState.mode = nextMode;
        studyRoomState.freeStartedAt = null;
        if (typeof focusEndTime !== 'undefined' && focusEndTime) {
            studyRoomState.localEndsAt = focusEndTime;
        }
        startStudyHeartbeat();
        writeMyStudyRoomPresence();
    } else if (studyRoomState.inRoom && studyRoomState.mode !== 'free') {
        studyRoomState.mode = 'paused';
        writeMyStudyRoomPresence();
    }
    updateLibraryControlButtons();
}

function creditStudyFocusMinutes(addMins, addSessions = 0) {
    if ((addMins <= 0 && addSessions <= 0) || !loggedInStudent) return;

    const stats = typeof loadFocusDailyStats === 'function' ? loadFocusDailyStats() : { sessions: 0, minutes: 0 };
    const todayKey = getStudyTodayKey();
    const uid = auth.currentUser?.uid;
    const existing = uid ? studyRoomState.members.find(m => m.id === uid || m.uid === uid) : null;
    const serverMins = (existing && existing.todayDate === todayKey) ? (existing.todayMinutes || 0) : 0;
    const serverSess = (existing && existing.todayDate === todayKey) ? (existing.todaySessions || 0) : 0;

    const nextMins = Math.max(stats.minutes || 0, serverMins) + addMins;
    const nextSess = Math.max(stats.sessions || 0, serverSess) + addSessions;

    try {
        if (typeof getFocusStorageKey === 'function') {
            localStorage.setItem(getFocusStorageKey(), JSON.stringify({ sessions: nextSess, minutes: nextMins }));
        }
    } catch (e) {}

    if (typeof loadFocusDailyStats === 'function') loadFocusDailyStats();
    const libMinEl = document.getElementById('lib-my-today-mins');
    if (libMinEl) libMinEl.innerText = `${nextMins} dk`;
    const modalTodayEl = document.getElementById('study-modal-my-today');
    if (modalTodayEl) modalTodayEl.innerText = `${nextMins} dk`;

    if (uid) {
        upsertLocalStudyMember(uid, {
            todayDate: todayKey,
            todayMinutes: nextMins,
            todaySessions: nextSess
        });
        renderStudyRoomViews();

        if (studyRoomState.inRoom) {
            writeMyStudyRoomPresence({
                todayDate: todayKey,
                todayMinutes: nextMins,
                todaySessions: nextSess
            });
        } else {
            db.collection("study_room").doc(uid).set({
                uid: uid,
                name: loggedInStudent.name || "Öğrenci",
                shortName: formatStudyShortName(loggedInStudent.name || "Öğrenci"),
                grade: loggedInStudent.grade || "VIP Öğrenci",
                role: 'student',
                todayDate: todayKey,
                todayMinutes: nextMins,
                todaySessions: nextSess
            }, { merge: true }).catch(() => {});
        }
    }
}

function flushLiveFocusTime() {
    if (!loggedInStudent || !auth.currentUser) return;
    const isPomoWork = (typeof focusInterval !== 'undefined' && !!focusInterval)
        && (typeof focusIsWorkMode !== 'undefined' && !!focusIsWorkMode);
    const isFreeStudy = studyRoomState.inRoom && studyRoomState.mode === 'free';

    if (!isPomoWork && !isFreeStudy) {
        studyRoomState.lastFocusTickAt = null;
        return;
    }

    const now = Date.now();
    if (!studyRoomState.lastFocusTickAt) {
        studyRoomState.lastFocusTickAt = now;
        return;
    }

    const deltaSec = (now - studyRoomState.lastFocusTickAt) / 1000;
    studyRoomState.lastFocusTickAt = now;
    if (deltaSec <= 0 || deltaSec > 14400) return;

    studyRoomState.pendingFocusSec = (studyRoomState.pendingFocusSec || 0) + deltaSec;
    if (studyRoomState.pendingFocusSec >= 60) {
        const wholeMins = Math.floor(studyRoomState.pendingFocusSec / 60);
        studyRoomState.pendingFocusSec -= wholeMins * 60;
        if (isPomoWork) {
            studyRoomState.creditedInCurrentPomo = (studyRoomState.creditedInCurrentPomo || 0) + wholeMins;
        }
        creditStudyFocusMinutes(wholeMins, 0);
    }
}



async function leaveStudyRoom(silent = false) {
    flushLiveFocusTime();

    if (!silent && typeof focusInterval !== 'undefined' && focusInterval && typeof toggleFocusTimer === 'function') {
        toggleFocusTimer();
    }

    studyRoomState.inRoom = false;
    studyRoomState.mode = 'idle';
    studyRoomState.freeStartedAt = null;
    studyRoomState.localEndsAt = null;
    studyRoomState.lastFocusTickAt = null;
    if (studyRoomState.heartbeatTimer) { clearInterval(studyRoomState.heartbeatTimer); studyRoomState.heartbeatTimer = null; }
    setStudyAmbientSound('off');
    minimizeStudyRoomModal();

    if (auth.currentUser) {
        upsertLocalStudyMember(auth.currentUser.uid, { status: 'offline', endsAt: null, lastSeen: 0 });
        renderStudyRoomViews();
        await db.collection("study_room").doc(auth.currentUser.uid).set({
            status: 'offline',
            endsAt: null,
            lastSeen: 0
        }, { merge: true }).catch(() => {});
    }
    updateLibraryControlButtons();
}

// Öğretmen / Koç: Gözetmen olarak tam ekran salona katıl
async function toggleStaffLibrarySupervisor() {
    if (!auth.currentUser) return;
    startStudyRoomListener();
    if (studyRoomState.inRoom && studyRoomState.mode === 'supervising') {
        if (!studyRoomState.modalOpen) openStudyRoomModal();
        else await leaveStudyRoom(true);
    } else {
        studyRoomState.inRoom = true;
        studyRoomState.mode = 'supervising';
        startStudyHeartbeat();
        openStudyRoomModal();
        await writeMyStudyRoomPresence();
    }
    updateLibraryControlButtons();
}

function updateLibraryControlButtons() {
    const joinBtn = document.getElementById('lib-btn-join');
    const leaveBtn = document.getElementById('lib-btn-leave');
    const pill = document.getElementById('lib-my-status-pill');
    const miniTimer = document.getElementById('lib-my-timer-mini');

    if (joinBtn) {
        joinBtn.classList.remove('hidden');
        joinBtn.innerText = studyRoomState.inRoom ? '🖥️ Etüt Salonuna Dön' : '📚 Masaya Otur';
    }
    if (leaveBtn) leaveBtn.classList.toggle('hidden', !studyRoomState.inRoom);

    if (pill) {
        const map = {
            idle: ['Masada Değilsin', 'bg-slate-800 text-slate-300 border-slate-700'],
            focusing: ['🔥 Odaklanıyorsun', 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'],
            break: ['☕ Moladasın', 'bg-amber-500/20 text-amber-300 border-amber-400/40'],
            free: ['📖 Serbest Etüt Aktif', 'bg-indigo-500/20 text-indigo-300 border-indigo-400/40'],
            paused: ['⏸️ Duraklatıldı', 'bg-slate-700 text-slate-200 border-slate-600']
        };
        const [txt, cls] = map[studyRoomState.mode] || map.idle;
        pill.innerText = txt;
        pill.className = `text-[11px] font-extrabold uppercase tracking-wider px-3 py-1 rounded-full border ${cls}`;
    }
    if (miniTimer) miniTimer.classList.toggle('hidden', !studyRoomState.inRoom);

    const ppBtn = document.getElementById('study-modal-playpause');
    const modeLbl = document.getElementById('study-modal-my-mode-lbl');
    const dot = document.getElementById('study-modal-status-dot');
    if (ppBtn) {
        const running = (studyRoomState.mode === 'focusing' || studyRoomState.mode === 'break' || studyRoomState.mode === 'free');
        ppBtn.innerText = running ? '⏸ Duraklat' : '▶ Devam Et';
        ppBtn.className = running
            ? 'px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs cursor-pointer transition-all'
            : 'px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs cursor-pointer transition-all';
    }
    if (modeLbl && dot) {
        const modeMap = {
            focusing: ['🔥 Odakta', 'text-emerald-300 bg-emerald-500/15', 'bg-emerald-400 animate-pulse'],
            break: ['☕ Molada', 'text-amber-300 bg-amber-500/15', 'bg-amber-400 animate-pulse'],
            free: ['📖 Serbest', 'text-indigo-300 bg-indigo-500/15', 'bg-indigo-400 animate-pulse'],
            supervising: ['👀 Gözetmen', 'text-amber-300 bg-amber-500/15', 'bg-amber-400 animate-pulse'],
            paused: ['⏸ Durakladı', 'text-slate-300 bg-slate-800', 'bg-slate-500']
        };
        const [lbl, lCls, dCls] = modeMap[studyRoomState.mode] || modeMap.paused;
        modeLbl.innerText = lbl;
        modeLbl.className = `text-[11px] font-bold px-2 py-0.5 rounded-lg ${lCls}`;
        dot.className = `w-2.5 h-2.5 rounded-full ${dCls}`;
    }

    const supBtn = document.getElementById('admin-lib-supervise-btn');
    if (supBtn) {
        const isSup = studyRoomState.inRoom && studyRoomState.mode === 'supervising';
        supBtn.innerText = isSup ? '🖥️ Etüt Salonuna Dön' : '👨‍🏫 Gözetmen Olarak Katıl';
        supBtn.className = isSup
            ? 'self-start sm:self-auto px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-md transition-all cursor-pointer whitespace-nowrap'
            : 'self-start sm:self-auto px-5 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-md transition-all cursor-pointer whitespace-nowrap';
    }
    updateMyLibraryMiniTimer();
}

function updateMyLibraryMiniTimer() {
    let timeStr = '00:00';
    if (studyRoomState.mode === 'supervising') {
        const d = new Date();
        timeStr = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    } else if (studyRoomState.mode === 'free' && studyRoomState.freeStartedAt) {
        const sec = Math.max(0, Math.floor((Date.now() - studyRoomState.freeStartedAt) / 1000));
        timeStr = `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
    } else if (studyRoomState.mode === 'paused' && studyRoomState.pausedFromFree) {
        const sec = Math.max(0, Math.floor((studyRoomState.freePausedElapsedMs || 0) / 1000));
        timeStr = `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
    } else if (typeof focusRemainingSec === 'number') {
        timeStr = `${String(Math.floor(focusRemainingSec / 60)).padStart(2, '0')}:${String(focusRemainingSec % 60).padStart(2, '0')}`;
        } else if (studyRoomState.localEndsAt) {
            const sec = Math.max(0, Math.ceil((studyRoomState.localEndsAt - Date.now()) / 1000));
            timeStr = `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
        }

        const miniTimer = document.getElementById('lib-my-timer-mini');
        if (miniTimer && studyRoomState.inRoom) miniTimer.innerText = `⏱️ ${timeStr}`;

        const modalTimer = document.getElementById('study-modal-my-timer');
        if (modalTimer) modalTimer.innerText = timeStr;
    }

    function formatDeskTimeLabel(m, now) {
        if (m.status === 'supervising') return '👀 Gözetmen Aktif';
        if (m.status === 'focusing' && m.endsAt && m.endsAt > now) {
            const rem = Math.ceil((m.endsAt - now) / 1000);
            return `🔥 ${String(Math.floor(rem / 60)).padStart(2, '0')}:${String(rem % 60).padStart(2, '0')}`;
        }
        if (m.status === 'break' && m.endsAt && m.endsAt > now) {
            const rem = Math.ceil((m.endsAt - now) / 1000);
            return `☕ ${String(Math.floor(rem / 60)).padStart(2, '0')}:${String(rem % 60).padStart(2, '0')}`;
        }
        if (m.status === 'free') {
            const el = Math.max(0, Math.floor((now - (m.startedAt || now)) / 60000));
            return `📖 ${el} dk`;
        }
        return '⏸️ Kısa Ara';
    }

    function renderStudyRoomViews() {
        const now = Date.now();
        const todayKey = getStudyTodayKey();
        const myUid = auth.currentUser?.uid;

        const activeMembers = studyRoomState.members
            .filter(m => m.status && m.status !== 'offline' && (now - (m.lastSeen || 0) < 90000))
            .sort((a, b) => {
                    if (a.role === 'teacher' && b.role !== 'teacher') return -1;
                    if (b.role === 'teacher' && a.role !== 'teacher') return 1;
                    if ((a.uid === myUid || a.id === myUid) && b.uid !== myUid) return -1;
                    if ((b.uid === myUid || b.id === myUid) && a.uid !== myUid) return 1;
                    return 0;
                });

            const activeStudentsOnly = activeMembers.filter(m => m.role !== 'teacher');

            const todayRanked = studyRoomState.members
                .filter(m => m.role !== 'teacher' && m.todayDate === todayKey && (m.todayMinutes || 0) > 0)
                .sort((a, b) => (b.todayMinutes || 0) - (a.todayMinutes || 0));

            // --- 0. TAM EKRAN STÜDYO KARE PANELLERİ ---
            const modalCount = document.getElementById('study-modal-count');
            if (modalCount) modalCount.innerText = `${activeMembers.length} Kişi Masada`;

            const gridEl = document.getElementById('study-modal-grid');
            if (gridEl && studyRoomState.modalOpen) {
                if (activeMembers.length <= 2) {
                    gridEl.className = 'w-full max-w-3xl mx-auto grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6 my-auto';
                } else if (activeMembers.length <= 6) {
                    gridEl.className = 'w-full max-w-5xl mx-auto grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-5 my-auto';
                } else {
                    gridEl.className = 'w-full max-w-6xl mx-auto grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 my-auto';
                }

                if (activeMembers.length === 0) {
                    gridEl.innerHTML = `
                        <div class="col-span-full text-center py-16 border-2 border-dashed border-slate-800 rounded-3xl bg-slate-900/40">
                            <p class="text-lg font-bold text-slate-200">Masalar hazırlanıyor...</p>
                        </div>`;
                } else {
                    gridEl.innerHTML = activeMembers.map(m => {
                            const isMe = m.uid === myUid || m.id === myUid;
                            const isStaffCard = m.role === 'teacher';
                            const displayName = isMe ? `${m.shortName || m.name} (Sen)` : (m.shortName || formatStudyShortName(m.name));
                            const initial = (m.name || 'Ö').trim().charAt(0).toUpperCase();
                            const grad = isStaffCard ? 'from-amber-400 to-orange-500 text-slate-950' : `${getStudyAvatarGradient(m.uid || m.name)} text-white`;
                            const minsToday = (m.todayDate === todayKey ? (m.todayMinutes || 0) : 0);
                            const statusBadge = formatDeskTimeLabel(m, now);

                            let frameCls = 'border-slate-800 bg-slate-900/80';
                            let ringCls = '';
                            if (isStaffCard) {
                                frameCls = 'border-amber-400/50 bg-gradient-to-b from-amber-500/10 to-slate-900/90 shadow-lg shadow-amber-500/10';
                                ringCls = 'ring-4 ring-amber-400/30';
                            } else if (m.status === 'focusing' || m.status === 'free') {
                                frameCls = isMe
                                    ? 'border-emerald-400/70 bg-gradient-to-b from-emerald-500/15 to-slate-900/90 shadow-xl shadow-emerald-500/15'
                                    : 'border-emerald-500/35 bg-gradient-to-b from-slate-800/80 to-slate-900/90';
                                ringCls = 'ring-4 ring-emerald-400/30';
                            } else if (m.status === 'break') {
                                frameCls = 'border-amber-500/35 bg-slate-900/80';
                                ringCls = 'ring-4 ring-amber-400/20';
                            }

                            return `
                                <div class="relative aspect-square sm:aspect-[4/3] min-h-[185px] rounded-2xl sm:rounded-3xl border-2 ${frameCls} p-4 flex flex-col items-center justify-between overflow-hidden transition-all">
                                    <div class="w-full flex items-center justify-between gap-1 z-10">
                                        <span class="font-mono text-[11px] font-extrabold px-2.5 py-1 rounded-full bg-slate-950/75 border border-white/10 ${isStaffCard ? 'text-amber-300' : (m.status === 'break' ? 'text-amber-300' : 'text-emerald-300')}">
                                            ${statusBadge}
                                        </span>
                                        ${!isStaffCard ? `<span class="text-[10px] font-bold text-slate-400 bg-slate-950/60 px-2 py-1 rounded-full">${minsToday} dk</span>` : `<span class="text-[10px] font-extrabold text-amber-300 bg-amber-500/15 px-2 py-0.5 rounded-full">GÖZETMEN</span>`}
                                    </div>

                                    <div class="flex flex-col items-center text-center my-auto px-1">
                                        <div class="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-gradient-to-br ${grad} ${ringCls} flex items-center justify-center font-black text-2xl sm:text-3xl shadow-2xl mb-3">
                                            ${studyEsc(initial)}
                                        </div>
                                        <div class="font-extrabold text-sm sm:text-base text-white leading-tight line-clamp-1">${studyEsc(displayName)}</div>
                                        <div class="text-[11px] text-slate-400 mt-0.5 line-clamp-1">${studyEsc(m.grade || '')}</div>
                                    </div>

                                    <div class="w-full bg-slate-950/75 border border-white/5 rounded-xl px-3 py-1.5 text-center">
                                            <p class="text-[11px] text-slate-300 font-medium truncate" title="${studyEsc(m.goal || '')}">
                                                🎯 ${studyEsc(m.goal || 'Sessiz Etüt')}
                                            </p>
                                        </div>
                                    </div>`;
                            }).join('');
                        }
                    }

                    const modalLbEl = document.getElementById('study-modal-leaderboard');
                    if (modalLbEl) {
                        if (todayRanked.length === 0) {
                            modalLbEl.innerHTML = `<p class="text-slate-500 text-center py-6">Bugün ilk odak seansını tamamlayan burada yer alacak.</p>`;
                        } else {
                            const medals = ['🥇', '🥈', '🥉', '4.', '5.'];
                            modalLbEl.innerHTML = todayRanked.slice(0, 10).map((m, idx) => `
                                <div class="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-900 border border-slate-800">
                                    <div class="flex items-center gap-2 min-w-0">
                                        <span class="font-black w-5 text-center">${medals[idx] || (idx + 1) + '.'}</span>
                                        <span class="font-bold text-slate-100 truncate">${studyEsc(m.shortName || formatStudyShortName(m.name))}</span>
                                    </div>
                                    <span class="font-mono font-extrabold text-emerald-400 shrink-0">${m.todayMinutes} dk</span>
                                </div>`).join('');
                        }
                    }

                    // --- 1. ÖĞRENCİ PANELİ ÖNİZLEME EKRANI ---
                    const countEl = document.getElementById('lib-online-count');
                    if (countEl) countEl.innerText = `${activeMembers.length} Kişi Masada`;

                    const desksEl = document.getElementById('lib-active-desks');
                    if (desksEl) {
                        if (activeMembers.length === 0) {
                            desksEl.innerHTML = `
                                <div class="col-span-full text-center py-9 border-2 border-dashed border-slate-700/80 rounded-2xl bg-slate-900/40">
                                    <p class="text-slate-200 font-bold text-base mb-1">Kütüphane şu an sessiz 🌙</p>
                                    <p class="text-slate-400 text-xs">Masaya Otur'a basarak tam ekran etüt salonunu başlatabilirsin.</p>
                                </div>`;
                        } else {
                            desksEl.innerHTML = activeMembers.map(m => {
                                const isMe = m.uid === myUid || m.id === myUid;
                                const isStaffCard = m.role === 'teacher';
                                const displayName = isMe ? `${m.shortName || m.name} (Sen)` : (m.shortName || formatStudyShortName(m.name));
                                const initial = (m.name || 'Ö').trim().charAt(0).toUpperCase();
                                const statusBadge = formatDeskTimeLabel(m, now);
                                const minsToday = (m.todayDate === todayKey ? (m.todayMinutes || 0) : 0);
                                const borderCls = isStaffCard
                                    ? 'border-amber-400/40 bg-amber-500/10'
                                    : (isMe ? 'border-emerald-400/50 bg-emerald-500/10' : 'border-slate-700/80 bg-slate-800/60');

                                return `
                                    <div class="rounded-2xl border ${borderCls} p-4 flex flex-col justify-between gap-3 transition-all">
                                        <div class="flex items-center gap-3">
                                            <div class="w-10 h-10 rounded-full bg-gradient-to-br ${isStaffCard ? 'from-amber-400 to-orange-500 text-slate-950' : getStudyAvatarGradient(m.uid || m.name) + ' text-white'} flex items-center justify-center font-black text-base shrink-0">
                                                ${studyEsc(initial)}
                                            </div>
                                            <div class="min-w-0 flex-1">
                                                <div class="font-extrabold text-sm text-white truncate">${studyEsc(displayName)}</div>
                                                <div class="text-[11px] text-slate-400 truncate">${studyEsc(m.grade || '')}</div>
                                            </div>
                                        </div>
                                        <div class="text-xs text-slate-200 bg-slate-950/50 border border-slate-800 rounded-xl px-3 py-2 truncate">
                                            🎯 ${studyEsc(m.goal || 'Sessiz Etüt')}
                                        </div>
                                        <div class="flex items-center justify-between text-[11px] font-bold">
                                            <span class="${isStaffCard ? 'text-amber-300' : 'text-emerald-300'} font-mono">${statusBadge}</span>
                                            ${!isStaffCard ? `<span class="text-slate-400">Bugün: ${minsToday} dk</span>` : ''}
                                        </div>
                                    </div>`;
                            }).join('');
                        }
                    }

                    const lbEl = document.getElementById('lib-today-leaderboard');
                    if (lbEl) {
                        if (todayRanked.length === 0) {
                            lbEl.innerHTML = `<p class="text-xs text-slate-400">Bugün ilk odak seansını tamamlayan burada yer alacak.</p>`;
                        } else {
                            const medals = ['🥇', '🥈', '🥉', '4.', '5.'];
                            lbEl.innerHTML = todayRanked.slice(0, 5).map((m, idx) => `
                                <div class="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-slate-800/60 border border-slate-700/60 text-xs sm:text-sm">
                                    <div class="flex items-center gap-2.5 min-w-0">
                                        <span class="font-black w-6 text-center">${medals[idx] || (idx + 1) + '.'}</span>
                                        <span class="font-bold text-white truncate">${studyEsc(m.shortName || formatStudyShortName(m.name))}</span>
                                        <span class="text-[11px] text-slate-400 hidden sm:inline">${studyEsc(m.grade || '')}</span>
                                    </div>
                                    <span class="font-mono font-extrabold text-emerald-400 shrink-0">${m.todayMinutes} dk</span>
                                </div>`).join('');
                        }
                    }

                    // --- 2. YÖNETİCİ / ÖĞRETMEN TAKİP EKRANI ---
                    const adminBadge = document.getElementById('admin-lib-badge');
                    if (adminBadge) {
                        if (activeStudentsOnly.length > 0) {
                            adminBadge.innerText = activeStudentsOnly.length;
                            adminBadge.classList.remove('hidden');
                        } else {
                            adminBadge.classList.add('hidden');
                        }
                    }

                    const statActive = document.getElementById('admin-lib-stat-active');
                    const statUsers = document.getElementById('admin-lib-stat-today-users');
                    const statMins = document.getElementById('admin-lib-stat-total-mins');
                    const totalTodayMins = todayRanked.reduce((acc, m) => acc + (m.todayMinutes || 0), 0);
                    if (statActive) statActive.innerText = activeStudentsOnly.length;
                    if (statUsers) statUsers.innerText = todayRanked.length;
                    if (statMins) statMins.innerText = `${totalTodayMins} dk`;

                    const adminActiveEl = document.getElementById('admin-lib-active-list');
                    if (adminActiveEl) {
                        if (activeStudentsOnly.length === 0) {
                            adminActiveEl.innerHTML = `<div class="col-span-full text-center py-8 border-2 border-dashed border-gray-200 rounded-2xl bg-gray-50 text-gray-500 text-sm">Şu an kütüphanede aktif öğrenci bulunmuyor.</div>`;
                        } else {
                            adminActiveEl.innerHTML = activeStudentsOnly.map(m => `
                                <div class="p-4 rounded-2xl border border-indigo-100 bg-indigo-50/40 flex items-center justify-between gap-3">
                                    <div class="min-w-0">
                                        <div class="font-extrabold text-[#1A365D] truncate">${studyEsc(m.name)} <span class="text-xs font-semibold text-gray-500">(${studyEsc(m.grade || '')})</span></div>
                                        <div class="text-xs text-gray-600 mt-1 truncate">🎯 ${studyEsc(m.goal || 'Sessiz Etüt')}</div>
                                    </div>
                                    <div class="text-right shrink-0">
                                        <div class="text-xs font-extrabold text-emerald-700 bg-emerald-100 px-2.5 py-1 rounded-lg font-mono">${formatDeskTimeLabel(m, now)}</div>
                                        <div class="text-[11px] text-gray-500 font-semibold mt-1">Bugün: ${m.todayDate === todayKey ? (m.todayMinutes || 0) : 0} dk</div>
                                    </div>
                                </div>`).join('');
                        }
                    }

                    const adminTodayEl = document.getElementById('admin-lib-today-list');
                    if (adminTodayEl) {
                        if (todayRanked.length === 0) {
                            adminTodayEl.innerHTML = `<div class="text-center py-6 border-2 border-dashed border-gray-200 rounded-2xl bg-gray-50 text-gray-400 text-sm">Bugün tamamlanmış odak kaydı henüz yok.</div>`;
                        } else {
                            adminTodayEl.innerHTML = todayRanked.map((m, idx) => `
                                <div class="flex items-center justify-between p-3.5 rounded-xl border border-gray-200 bg-white text-sm">
                                    <div class="flex items-center gap-3 min-w-0">
                                        <span class="w-7 h-7 rounded-lg bg-slate-100 text-[#1A365D] font-extrabold text-xs flex items-center justify-center">${idx + 1}</span>
                                        <div class="min-w-0">
                                            <span class="font-bold text-gray-900">${studyEsc(m.name)}</span>
                                            <span class="text-xs text-gray-500 ml-2">${studyEsc(m.grade || '')}</span>
                                        </div>
                                    </div>
                                    <div class="text-right shrink-0">
                                        <span class="font-extrabold text-[#1A365D]">${m.todayMinutes} dk</span>
                                        <span class="text-xs text-gray-400 ml-2">(${m.todaySessions || 0} seans)</span>
                                    </div>
                                </div>`).join('');
                        }
                    }
                }


                // Oturum açıldığında dinleyiciyi otomatik başlat
                if (typeof auth !== 'undefined' && auth && typeof auth.onAuthStateChanged === 'function') {
                    auth.onAuthStateChanged((u) => {
                        if (u) startStudyRoomListener();
                    });
                }

                window.addEventListener('beforeunload', () => {
                    if (studyRoomState.inRoom && auth.currentUser) {
                        db.collection("study_room").doc(auth.currentUser.uid).set({
                            status: 'offline',
                            endsAt: null,
                            lastSeen: 0
                        }, { merge: true }).catch(() => {});
                    }
                });

                // ---------------- DAHİLİ ORTAM SESLERİ (PANEL + TAM EKRAN SENKRON) ----------------
                function setStudyAmbientSound(type) {
                    studyRoomState.ambientType = type;

                    if (studyRoomState.audioNode) {
                        try { studyRoomState.audioNode.stop(); } catch (_) {}
                        try { studyRoomState.audioNode.disconnect(); } catch (_) {}
                        studyRoomState.audioNode = null;
                    }
                    if (studyRoomState.audioCtx) {
                        try { studyRoomState.audioCtx.close(); } catch (_) {}
                        studyRoomState.audioCtx = null;
                    }

                    ['off', 'rain', 'library'].forEach(k => {
                        [document.getElementById('amb-btn-' + k), document.getElementById('m-amb-' + k)].forEach(btn => {
                            if (!btn) return;
                            const isModalBtn = btn.id.startsWith('m-');
                            const pad = isModalBtn ? 'px-2.5 py-2 rounded-xl' : 'px-3 py-1.5 rounded-lg';
                            btn.className = k === type
                                ? `${pad} text-xs font-bold bg-indigo-600 text-white border border-indigo-400 cursor-pointer`
                                : `${pad} text-xs font-bold bg-slate-800 text-slate-300 border border-slate-700 hover:bg-slate-700 cursor-pointer`;
                        });
                    });

                    if (type === 'off') return;

                    try {
                        const AudioCtx = window.AudioContext || window.webkitAudioContext;
                        if (!AudioCtx) return;
                        const ctx = new AudioCtx();
                        const bufferSize = ctx.sampleRate * 3;
                        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
                        const data = buffer.getChannelData(0);

                        let lastOut = 0;
                        for (let i = 0; i < bufferSize; i++) {
                            const white = Math.random() * 2 - 1;
                            lastOut = (lastOut + (type === 'rain' ? 0.05 : 0.02) * white) / (type === 'rain' ? 1.05 : 1.02);
                            data[i] = lastOut * 2.5;
                        }

                        const noise = ctx.createBufferSource();
                        noise.buffer = buffer;
                        noise.loop = true;

                        const filter = ctx.createBiquadFilter();
                        filter.type = type === 'rain' ? 'bandpass' : 'lowpass';
                        filter.frequency.value = type === 'rain' ? 900 : 320;

                        const gain = ctx.createGain();
                        gain.gain.value = type === 'rain' ? 0.14 : 0.22;

                        noise.connect(filter);
                        filter.connect(gain);
                        gain.connect(ctx.destination);
                        noise.start();

                        studyRoomState.audioCtx = ctx;
                        studyRoomState.audioNode = noise;
                        studyRoomState.gainNode = gain;
                    } catch (e) {
                        console.warn("Ortam sesi başlatılamadı:", e);
                    }
                }



                // =========================================================================
                // SESSİZ KÜTÜPHANE MOLA SOHBETİ MOTORU
                // =========================================================================
                let studyChatState = {
                    started: false,
                    open: false,
                    locked: false,
                    messages: [],
                    unreadCount: 0,
                    lastSeenTs: Date.now(),
                    lastSentAt: 0,
                    prevCanChat: null
                    };

                    function isStudyChatStaff() {
                        return !!(typeof isFounderAdmin !== 'undefined' && isFounderAdmin)
                            || !!(typeof loggedInTeacher !== 'undefined' && loggedInTeacher);
                    }

                    function canUserAccessStudyChat() {
                        if (isStudyChatStaff()) return true;
                        return studyRoomState.mode === 'break' || studyRoomState.mode === 'paused';
                    }

                    function closeStudyChatDrawer() {
                        studyChatState.open = false;
                        document.getElementById('study-modal-chat-drawer')?.classList.add('hidden');
                    }

                    function toggleStudyModalChat() {
                        const drawer = document.getElementById('study-modal-chat-drawer');
                        if (!drawer) return;
                        startStudyChatListeners();

                        studyChatState.open = !studyChatState.open;
                        if (studyChatState.open) {
                            document.getElementById('study-modal-lb-drawer')?.classList.add('hidden');
                            drawer.classList.remove('hidden');
                            if (canUserAccessStudyChat()) {
                                studyChatState.unreadCount = 0;
                                studyChatState.lastSeenTs = Date.now();
                            }
                        } else {
                            drawer.classList.add('hidden');
                        }
                        updateStudyChatUi();
                        renderStudyChatMessages();
                    }

                    function startStudyChatListeners() {
                        if (!auth || !auth.currentUser || studyChatState.started) return;
                        studyChatState.started = true;

                        // 1. Kilit ayarını dinle
                        const unsubMeta = db.collection("study_room_meta").doc("config").onSnapshot((doc) => {
                            studyChatState.locked = !!(doc.exists && doc.data()?.chatLocked);
                            updateStudyChatUi();
                        }, () => {});

                        // 2. Mesajları dinle (tek alan sıralaması → ekstra index gerektirmez)
                        const unsubChat = db.collection("study_room_chat")
                            .orderBy("createdAt", "desc")
                            .limit(80)
                            .onSnapshot((snap) => {
                                const todayKey = getStudyTodayKey();
                                const myUid = auth.currentUser?.uid;
                                const prevLen = studyChatState.messages.length;

                                const list = snap.docs
                                    .map(d => ({ id: d.id, ...d.data() }))
                                    .filter(m => m.dateKey === todayKey)
                                    .reverse();

                                studyChatState.messages = list;

                                if (list.length > prevLen && canUserAccessStudyChat()) {
                                    const newest = list[list.length - 1];
                                    if (newest && newest.uid !== myUid && (newest.createdAt || 0) > studyChatState.lastSeenTs) {
                                        if (!studyChatState.open) {
                                            studyChatState.unreadCount += 1;
                                        } else {
                                            studyChatState.lastSeenTs = Date.now();
                                        }
                                    }
                                }
                                updateStudyChatUi();
                                renderStudyChatMessages();
                            }, (err) => {
                                console.warn("Mola sohbeti dinleyici uyarısı:", err);
                            });

                        if (typeof activeUnsubscribes !== 'undefined' && Array.isArray(activeUnsubscribes)) {
                            activeUnsubscribes.push(() => {
                                try { unsubMeta(); } catch (_) {}
                                try { unsubChat(); } catch (_) {}
                                studyChatState.started = false;
                                studyChatState.messages = [];
                                studyChatState.unreadCount = 0;
                                closeStudyChatDrawer();
                            });
                        }
                    }

                    function updateStudyChatUi() {
                        const isStaff = isStudyChatStaff();
                        const canChat = canUserAccessStudyChat();

                        // Öğrenci moladan tekrar odağa döndüğünde sohbet çekmecesini otomatik kapat
                        if (!isStaff && studyChatState.prevCanChat === true && !canChat && studyChatState.open) {
                            closeStudyChatDrawer();
                        }
                        if (!studyRoomState.modalOpen && studyChatState.open) {
                            closeStudyChatDrawer();
                        }
                        studyChatState.prevCanChat = canChat;

                        // Üst bar butonu & bildirim rozeti (Odaktayken rozet asla çıkmaz)
                        const btnLbl = document.getElementById('study-modal-chat-btn-lbl');
                        if (btnLbl) {
                            btnLbl.innerHTML = canChat
                                ? `💬 <span class="hidden md:inline">Sohbet</span>`
                                : `🔒 <span class="hidden md:inline">Mola Sohbeti</span>`;
                        }
                        const badge = document.getElementById('study-modal-chat-badge');
                        if (badge) {
                            const showBadge = canChat && !studyChatState.open && studyChatState.unreadCount > 0;
                            badge.classList.toggle('hidden', !showBadge);
                            badge.innerText = studyChatState.unreadCount > 9 ? '9+' : String(studyChatState.unreadCount);
                        }

                        // Odak kalkanı vs Açık sohbet görünümü
                        document.getElementById('study-chat-focus-shield')?.classList.toggle('hidden', canChat);
                        document.getElementById('study-chat-active-wrap')?.classList.toggle('hidden', !canChat);

                        // Gözetmen kilit kontrolleri
                        const lockBtn = document.getElementById('study-chat-lock-btn');
                        if (lockBtn) {
                            lockBtn.classList.toggle('hidden', !isStaff);
                            lockBtn.innerText = studyChatState.locked ? '🔓 Sohbeti Aç' : '🔒 Kilitle';
                        }
                        document.getElementById('study-chat-locked-pill')?.classList.toggle('hidden', !studyChatState.locked);

                        const blockedForMe = studyChatState.locked && !isStaff;
                        document.getElementById('study-chat-form')?.classList.toggle('hidden', blockedForMe);
                        document.getElementById('study-chat-quick-bar')?.classList.toggle('hidden', blockedForMe);
                        document.getElementById('study-chat-locked-notice')?.classList.toggle('hidden', !blockedForMe);
                    }

                    function renderStudyChatMessages() {
                        const listEl = document.getElementById('study-chat-messages');
                        if (!listEl || !canUserAccessStudyChat()) return;

                        const myUid = auth.currentUser?.uid;
                        const isStaff = isStudyChatStaff();
                        const msgs = studyChatState.messages || [];

                        if (!msgs.length) {
                            listEl.innerHTML = `<div class="text-center text-slate-500 py-10">Bugün henüz mesaj yok. Moladaki arkadaşlarına selam verebilirsin ☕</div>`;
                            return;
                        }

                        listEl.innerHTML = msgs.map(m => {
                            const isMe = m.uid === myUid;
                            const isTeacherMsg = m.role === 'teacher';
                            const canDel = isStaff || isMe;
                            const t = m.createdAt ? new Date(m.createdAt) : new Date();
                            const timeStr = `${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}`;

                            const bubbleCls = isTeacherMsg
                                ? 'bg-amber-500/15 border border-amber-400/40 text-amber-100'
                                : (isMe ? 'bg-emerald-600/90 text-white' : 'bg-slate-800/90 border border-slate-700 text-slate-100');

                            return `
                                <div class="flex flex-col ${isMe ? 'items-end' : 'items-start'}">
                                    <div class="flex items-center gap-1.5 mb-0.5 px-1">
                                        <span class="text-[10px] font-bold ${isTeacherMsg ? 'text-amber-300' : 'text-slate-400'}">
                                            ${studyEsc(m.name || 'Öğrenci')}${isTeacherMsg ? ' · Gözetmen' : ''}
                                        </span>
                                        <span class="text-[9px] text-slate-500">${timeStr}</span>
                                        ${canDel ? `<button type="button" onclick="deleteStudyChatMessage('${m.id}')" class="text-[10px] text-slate-500 hover:text-red-400 cursor-pointer" title="Sil">🗑️</button>` : ''}
                                    </div>
                                    <div class="max-w-[86%] px-3 py-2 rounded-2xl break-words leading-relaxed ${bubbleCls}">
                                        ${studyEsc(m.text || '')}
                                    </div>
                                </div>`;
                        }).join('');

                        listEl.scrollTop = listEl.scrollHeight;
                    }

                    async function postStudyChatText(rawText) {
                        const authUser = auth.currentUser;
                        if (!authUser) return;

                        const isStaff = isStudyChatStaff();
                        if (!canUserAccessStudyChat()) return;
                        if (studyChatState.locked && !isStaff) return;

                        const text = String(rawText || '').trim().slice(0, 160);
                        if (!text) return;

                        const now = Date.now();
                        if (!isStaff && (now - studyChatState.lastSentAt < 5000)) {
                            const waitSec = Math.ceil((5000 - (now - studyChatState.lastSentAt)) / 1000);
                            alert(`Yeni mesaj göndermek için ${waitSec} saniye bekleyin.`);
                            return;
                        }

                        studyChatState.lastSentAt = now;
                        const fullName = isFounderAdmin
                            ? "Furkan Hoca"
                            : (loggedInTeacher ? loggedInTeacher.name : (loggedInStudent ? loggedInStudent.name : "Öğrenci"));
                        const displayName = isStaff ? fullName : formatStudyShortName(fullName);

                        await db.collection("study_room_chat").add({
                            uid: authUser.uid,
                            name: displayName,
                            role: isStaff ? 'teacher' : 'student',
                            text: text,
                            dateKey: getStudyTodayKey(),
                            createdAt: now
                        }).catch(err => {
                            console.error("Mola mesajı gönderilemedi:", err);
                            if (err && err.code === 'permission-denied') {
                                alert("Sohbet şu an kilitli veya Firebase Rules kısmında 'study_room_chat' kuralı eksik.");
                            }
                        });
                    }

                    function sendStudyChatMessage(event) {
                        event.preventDefault();
                        const inp = document.getElementById('study-chat-input');
                        if (!inp) return;
                        const text = inp.value;
                        inp.value = '';
                        postStudyChatText(text);
                    }

                    function sendStudyChatQuick(text) {
                        postStudyChatText(text);
                    }

                    async function deleteStudyChatMessage(msgId) {
                        if (!msgId) return;
                        await db.collection("study_room_chat").doc(msgId).delete().catch(err => {
                            console.warn("Mesaj silinemedi:", err);
                        });
                    }

                    async function toggleStudyChatLock() {
                        if (!isStudyChatStaff()) return;
                        await db.collection("study_room_meta").doc("config").set({
                            chatLocked: !studyChatState.locked,
                            updatedAt: Date.now()
                        }, { merge: true }).catch(err => {
                            console.error("Kilit değiştirilemedi:", err);
                        });
                    }

                    if (typeof auth !== 'undefined' && auth && typeof auth.onAuthStateChanged === 'function') {
                        auth.onAuthStateChanged((u) => {
                            if (u) startStudyChatListeners();
                        });
                    }
