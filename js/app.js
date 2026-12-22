const CONFIG = {
            adminEmail: "furkanballi0@gmail.com"
        };

        const TRIAL_DURATION_DAYS = 3;
        const TRIAL_MAX_QUESTIONS = 3;

        function getStudentTrialQuestionUsage() {
            if (!loggedInStudent) return 0;
            const pendingCount = Array.isArray(sysQuestions)
                ? sysQuestions.filter(q => q.studentId === loggedInStudent.id).length
                : 0;
            const solvedCount = Array.isArray(sysStudentSolutions) ? sysStudentSolutions.length : 0;
            return pendingCount + solvedCount;
        }

        function updateStudentTrialBanner() {
            const trialBanner = document.getElementById('student-trial-banner');
            const trialText = document.getElementById('student-trial-remaining-text');
            const quotaText = document.getElementById('student-trial-quota-text');
            if (!trialBanner || !trialText) return;

            if (loggedInStudent && loggedInStudent.isTrial && loggedInStudent.trialExpiresAt) {
                const remDays = Math.max(1, Math.ceil((loggedInStudent.trialExpiresAt - Date.now()) / (24 * 60 * 60 * 1000)));
                const usedQs = getStudentTrialQuestionUsage();
                const leftQs = Math.max(0, TRIAL_MAX_QUESTIONS - usedQs);

                trialText.innerText = `Ücretsiz deneme sürenizin bitmesine ${remDays} gün kaldı.`;
                if (quotaText) {
                    quotaText.innerText = leftQs > 0
                        ? `Kalan örnek soru hakkın: ${leftQs} / ${TRIAL_MAX_QUESTIONS} · Sessiz Kütüphane ve Deneme Analizi açıktır.`
                        : `${TRIAL_MAX_QUESTIONS} örnek soru hakkın doldu · VIP üyelikle sınırsız soru çözümüne geçebilirsin.`;
                }
                trialBanner.classList.remove('hidden');
            } else {
                trialBanner.classList.add('hidden');
            }
        }

        function openVipUpgradeWhatsApp() {
            const match = (document.getElementById('floating-wa-btn')?.href || '').match(/wa\.me\/(\d+)/);
            const phone = match ? match[1] : '';
            const name = loggedInStudent?.name || 'Öğrenci';
            const grade = loggedInStudent?.grade ? ` (${loggedInStudent.grade})` : '';
            const email = loggedInStudent?.email ? `\nE-posta: ${loggedInStudent.email}` : '';

            const msg = `Merhaba Furkan Hocam, BalMath Akademi 3 günlük deneme hesabımı inceledim. Tam VIP üyeliğe geçmek ve paket/ödeme bilgisi almak istiyorum.\n\nÖğrenci: ${name}${grade}${email}`;

            if (!phone) {
                navigateTo('contact');
                return;
            }
            window.open(`https://wa.me/${phone}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
        }

        function blockTrialVipFeature(featureName) {
            const msg = `${featureName} özelliği yalnızca tam VIP üyelerimiz içindir.\n\n3 günlük deneme sürecinde ${TRIAL_MAX_QUESTIONS} örnek soru çözümü, Sessiz Kütüphane, Odak Sayacı ve Deneme Analizi açıktır.\n\nVIP üyeliğe geçmek için WhatsApp'tan iletişime geçmek ister misiniz?`;
            if (confirm(msg)) {
                openVipUpgradeWhatsApp();
            }
        }

        function toIsoDateLocal(dateObj) {
            const y = dateObj.getFullYear();
            const m = String(dateObj.getMonth() + 1).padStart(2, '0');
            const d = String(dateObj.getDate()).padStart(2, '0');
            return `${y}-${m}-${d}`;
        }

        function formatIsoDateToTr(isoDate) {
            if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return '';
            const [y, m, d] = isoDate.split('-');
            return `${d}.${m}.${y}`;
        }

        function getDaysUntilIsoDate(isoDate) {
            if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return null;
            const [y, m, d] = isoDate.split('-').map(Number);
            const target = new Date(y, m - 1, d);
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            return Math.round((target.getTime() - today.getTime()) / (24 * 60 * 60 * 1000));
        }

        function extendEditMembershipDays(days = 30) {
            const input = document.getElementById('edit-std-membership-end');
            if (!input) return;

            let baseDate = new Date();
            baseDate.setHours(0, 0, 0, 0);

            if (input.value && /^\d{4}-\d{2}-\d{2}$/.test(input.value)) {
                const [y, m, d] = input.value.split('-').map(Number);
                const parsed = new Date(y, m - 1, d);
                if (parsed.getTime() > baseDate.getTime()) {
                    baseDate = parsed;
                }
            }

            baseDate.setDate(baseDate.getDate() + days);
            input.value = toIsoDateLocal(baseDate);
        }

        const firebaseConfig = {
            apiKey: "AIzaSyCGHLVcxSfsI69K5a1c2L5X2FEOw-qzoIA",
            authDomain: "balmath-5d98b.firebaseapp.com",
            projectId: "balmath-5d98b",
            storageBucket: "balmath-5d98b.firebasestorage.app",
            messagingSenderId: "530442874380",
            appId: "1:530442874380:web:69a2fa3e644b60b2ef4829"
        };
        
       firebase.initializeApp(firebaseConfig);

const auth = firebase.auth();
const db = firebase.firestore();
        emailjs.init("0dbj7plv8MULZfLHH"); 
        const EMAILJS_SERVICE_ID = "default_service";
        const EMAILJS_TEMPLATE_ID = "template_d8ah6w5";
        const SITE_URL = "https://balmathakademi.github.io/balmathakademi/";

        function sendBalMathEmail({ toEmail, toName, fromName, subject, message }) {
            const cleanEmail = String(toEmail || "").trim().toLowerCase();
            if (!cleanEmail || !cleanEmail.includes("@")) return Promise.resolve(false);
            if (typeof emailjs === "undefined") {
                console.warn("EmailJS kütüphanesi yüklenemedi.");
                return Promise.resolve(false);
            }

            return emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, {
                to_email: cleanEmail,
                to_name: toName || "BalMath Kullanıcısı",
                from_name: fromName || "BalMath Akademi",
                subject: subject || "BalMath Akademi Bilgilendirme",
                message: message || ""
            }).then((res) => {
                console.info("Mail gönderildi:", cleanEmail, res.status);
                return true;
            }).catch((err) => {
                console.error("Mail gönderim hatası:", cleanEmail, err);
                return false;
            });
        }

        let sysStudents = []; let sysAppointments = []; let sysMessages = []; let sysTeachers = []; 
        let sysStudentSolutions = []; let sysQuestions = [];
        let loggedInStudent = null; let loggedInTeacher = null; let isFounderAdmin = false; 
        let activeAdminChatStudentId = null; let studentSolutionsUnsubscribe = null; 
        let isFormDirty = false;

        window.onbeforeunload = function() { if(isFormDirty) return "Kaydedilmemiş veriniz var. Sayfadan ayrılmak istediğinize emin misiniz?"; };

        window.addEventListener('offline', () => { document.getElementById('offline-alert').classList.remove('hidden'); });
        window.addEventListener('online', () => { 
            document.getElementById('offline-alert').classList.add('hidden');
            const onAlert = document.getElementById('online-alert');
            onAlert.classList.remove('hidden');
            setTimeout(() => onAlert.classList.add('hidden'), 3000);
        });

        let idleTime = 0;
        document.onmousemove = document.onkeypress = document.ontouchstart = () => { idleTime = 0; };
        setInterval(() => {
            if (loggedInStudent || loggedInTeacher || isFounderAdmin || sessionStorage.getItem("balmath_teacher")) {
                idleTime++;
                if (idleTime >= 30) {
                    idleTime = 0;
                    alert("30 dakika boyunca işlem yapmadığınız için güvenlik amacıyla sistemden çıkışınız yapıldı.");
                    logout(true);
                }
            }
        }, 60000);

        function togglePasswordVisibility(id) {
            const input = document.getElementById(id);
            input.type = input.type === "password" ? "text" : "password";
        }

        document.addEventListener("DOMContentLoaded", () => {
            const phoneInput = document.getElementById('contact-phone');
            if(phoneInput) {
                phoneInput.addEventListener('input', function (e) {
                    let x = e.target.value.replace(/\D/g, '').match(/(\d{0,1})(\d{0,3})(\d{0,3})(\d{0,2})(\d{0,2})/);
                    if (!x[1]) { e.target.value = ''; return; }
                    if (x[1] !== '0') x[1] = '0'; 
                    e.target.value = !x[2] ? x[1] : x[1] + (x[2] ? ' (' + x[2] : '') + (x[3] ? ') ' + x[3] : '') + (x[4] ? ' ' + x[4] : '') + (x[5] ? ' ' + x[5] : '');
                });
            }
        });
        
        let activeUnsubscribes = [];

        function stopAllListeners() {
            activeUnsubscribes.forEach(unsub => {
                try { if (typeof unsub === 'function') unsub(); } catch (e) {}
            });
            activeUnsubscribes = [];
            if (studentSolutionsUnsubscribe) {
                try { studentSolutionsUnsubscribe(); } catch (e) {}
                studentSolutionsUnsubscribe = null;
            }
            sysStudents = [];
            sysTeachers = [];
            sysAppointments = [];
            sysMessages = [];
            sysQuestions = [];
            sysStudentSolutions = [];
            if (typeof sysTrials !== 'undefined') sysTrials = [];
            if (typeof sysBranchTrials !== 'undefined') sysBranchTrials = [];
            if (typeof sysTasks !== 'undefined') sysTasks = [];
            window.sysAdminSolutions = [];
        }

      

        function startAuthenticatedListeners(role, userId = null) {
            stopAllListeners();
            const getTs = (item) => item.timestamp?.toMillis ? item.timestamp.toMillis() : (item.clientTimestamp || 0);

            if (typeof startStudyRoomListener === 'function') startStudyRoomListener();
            if (typeof startStudyChatListeners === 'function') startStudyChatListeners();

           

            // 2. Randevular
            activeUnsubscribes.push(
                db.collection("appointments").onSnapshot((snapshot) => {
                    sysAppointments = [];
                    snapshot.forEach(doc => sysAppointments.push({ id: doc.id, ...doc.data() }));

                    if (role !== 'student') renderAdminData();
                    if (loggedInStudent) renderStudentDashboard();

                    const calendarPanel = document.getElementById('panel-calendar');
                    const selectedDateText = document.getElementById('selected-date-text');
                    if (loggedInStudent && calendarPanel && !calendarPanel.classList.contains('hidden')) {
                        if (selectedDateText && selectedDateText.innerText.trim() !== "") {
                            const txt = selectedDateText.innerText.trim();
                            const dayParts = txt.split(' ');
                            const d = parseInt(dayParts[0], 10);
                            const m = monthNames.indexOf(dayParts[1]);
                            const tStamp = (!isNaN(d) && m !== -1) ? new Date(currentDisplayDate.getFullYear(), m, d).getTime() : 0;
                            selectDay(null, txt, true, tStamp);
                        }
                    }
                })
            );

            if (role === 'student' && userId) {



                // SADECE GİRİŞ YAPAN ÖĞRENCİNİN KENDİ VERİLERİ VE ATANMIŞ HOCALARI (CANLI SENKRON)
                let teacherUnsubs = [];
                let prevTeacherKey = null;
                let teacherMap = {};

                const cleanupTeacherSubs = () => {
                    teacherUnsubs.forEach(u => { try { u(); } catch (_) {} });
                    teacherUnsubs = [];
                    teacherMap = {};
                };
                activeUnsubscribes.push(cleanupTeacherSubs);

                const syncAssignedTeachers = (studentData) => {
                    const assignedIds = [...new Set([studentData?.mathTeacherId, studentData?.coachId].filter(id => id && id !== 'furkan_admin'))];
                    const nextKey = assignedIds.slice().sort().join(',');
                    if (nextKey === prevTeacherKey) return;
                    prevTeacherKey = nextKey;

                    cleanupTeacherSubs();
                    if (assignedIds.length === 0) {
                        sysTeachers = [];
                        renderStudentChatTargets();
                        renderStudentDashboard();
                        return;
                    }

                    assignedIds.forEach(tid => {
                        const unsubT = db.collection("teachers").doc(tid).onSnapshot((tDoc) => {
                            if (tDoc.exists && !tDoc.data().deleted) {
                                teacherMap[tid] = { id: tDoc.id, ...tDoc.data() };
                            } else {
                                delete teacherMap[tid];
                            }
                            sysTeachers = Object.values(teacherMap);
                            renderStudentChatTargets();
                            renderStudentDashboard();
                        });
                        teacherUnsubs.push(unsubT);
                    });
                };

                activeUnsubscribes.push(
                    db.collection("students").doc(userId).onSnapshot((doc) => {
                        if (!doc.exists || doc.data().deleted === true) {
                            alert("Hesabınız pasif duruma alındığı için oturumunuz sonlandırıldı.");
                            logout(true);
                            return;
                        }

                        const updatedStudent = { id: doc.id, ...doc.data() };
                        if (updatedStudent.isTrial && updatedStudent.trialExpiresAt && Date.now() > updatedStudent.trialExpiresAt) {
                            alert("3 günlük ücretsiz deneme süreniz dolmuştur. VIP üyeliğe geçmek için iletişim formundan bize ulaşabilirsiniz.");
                            logout(true).then(() => navigateTo('contact'));
                            return;
                        }

                        loggedInStudent = updatedStudent;

                        // Profil kartı ve deneme bandını canlı güncelle
                        const nameEl = document.getElementById('student-name-display');
                        const gradeEl = document.getElementById('student-grade-display');
                        const pkgEl = document.getElementById('student-package-display');
                        const avatarEl = document.getElementById('student-avatar');
                        if (nameEl) nameEl.innerText = loggedInStudent.name || 'Öğrenci';
                        if (gradeEl) gradeEl.innerText = loggedInStudent.grade || '';
                        if (pkgEl) pkgEl.innerText = loggedInStudent.package || '';
                        if (avatarEl) avatarEl.innerText = (loggedInStudent.name || 'Ö').trim().charAt(0).toUpperCase();

                        updateStudentTrialBanner();

                        // Paket sekmelerini canlı güncelle
                        const pkg = loggedInStudent.package || "";
                        const isMathOnly = pkg.includes("Sadece Matematik");
                        const isCoachOnly = pkg.includes("Sadece Eğitim Koçluğu");
                        const setTabVis = (id, show) => {
                            const el = document.getElementById(id);
                            if (el) el.style.display = show ? 'flex' : 'none';
                        };
                        setTabVis('tab-btn-panel-upload', !isCoachOnly);
                        setTabVis('tab-btn-panel-new-solutions', !isCoachOnly);
                        setTabVis('tab-btn-panel-solutions', !isCoachOnly);
                        setTabVis('tab-btn-panel-live', true);
                        setTabVis('tab-btn-panel-library', !isMathOnly);
                        setTabVis('tab-btn-panel-chat', true);
                        setTabVis('tab-btn-panel-trials', !isMathOnly);
                        setTabVis('tab-btn-panel-branch-trials', !isMathOnly);

                        syncAssignedTeachers(loggedInStudent);
                        renderStudentDashboard();
                        renderStudentChatTargets();
                    })
                );

                activeUnsubscribes.push(
                    db.collection("questions").where("studentId", "==", userId).onSnapshot((snapshot) => {
                        sysQuestions = snapshot.docs
                            .map(doc => ({ id: doc.id, ...doc.data() }))
                            .sort((a, b) => getTs(b) - getTs(a));
                        try {
                            if (typeof renderStudentPendingQuestions === 'function') renderStudentPendingQuestions();
                        } catch (e) { console.error("Student questions render error:", e); }
                    })
                );

                activeUnsubscribes.push(
                    db.collection("messages").where("studentId", "==", userId).onSnapshot((snapshot) => {
                        sysMessages = snapshot.docs
                            .map(doc => ({ id: doc.id, ...doc.data() }))
                            .sort((a, b) => getTs(a) - getTs(b));
                        renderStudentChatTargets();
                        renderStudentChatWindow();
                    })
                );

                activeUnsubscribes.push(
                    db.collection("trials").where("studentId", "==", userId).onSnapshot((snapshot) => {
                        sysTrials = snapshot.docs
                            .map(doc => ({ id: doc.id, ...doc.data() }))
                            .sort((a, b) => getTs(a) - getTs(b));
                        if (typeof renderStudentTrials === 'function') renderStudentTrials();
                    })
                );

                activeUnsubscribes.push(
                    db.collection("branch_trials").where("studentId", "==", userId).onSnapshot((snapshot) => {
                        sysBranchTrials = snapshot.docs
                            .map(doc => ({ id: doc.id, ...doc.data() }))
                            .sort((a, b) => getTs(a) - getTs(b));
                        if (typeof window.renderStudentBranchTrials === 'function') window.renderStudentBranchTrials();
                    })
                );

                activeUnsubscribes.push(
                    db.collection("tasks").where("studentId", "==", userId).onSnapshot((snapshot) => {
                        sysTasks = snapshot.docs
                            .map(doc => ({ id: doc.id, ...doc.data() }))
                            .sort((a, b) => getTs(b) - getTs(a));
                        if (typeof window.renderStudentTasks === 'function') window.renderStudentTasks();
                    })
                );
            } else {
                // YÖNETİCİ VE ÖĞRETMEN DİNLEYİCİLERİ
                activeUnsubscribes.push(
                    db.collection("teachers").onSnapshot((snapshot) => {
                        sysTeachers = [];
                        snapshot.forEach(doc => {
                            if (!doc.data().deleted) sysTeachers.push({ id: doc.id, ...doc.data() });
                        });
                        if (loggedInTeacher) {
                            const updatedT = sysTeachers.find(x => x.id === loggedInTeacher.id);
                            if (updatedT) loggedInTeacher = updatedT;
                        }
                        updateTeacherDropdowns();
                        renderTeacherList();
                        renderAdminData();
                        renderAdminChatUserList();
                        if (typeof window.populateAdminTrialStudents === 'function') window.populateAdminTrialStudents();
                    })
                );

                activeUnsubscribes.push(
                    db.collection("students").onSnapshot((snapshot) => {
                        sysStudents = [];
                        snapshot.forEach(doc => {
                            const data = doc.data();
                            if (!data.deleted) sysStudents.push({ id: doc.id, ...data });
                        });
                        renderAdminData();
                        renderAdminChatUserList();
                        if (typeof window.populateAdminTrialStudents === 'function') window.populateAdminTrialStudents();
                    })
                );

                activeUnsubscribes.push(
                    db.collection("questions").orderBy("timestamp", "desc").onSnapshot((snapshot) => {
                        sysQuestions = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
                        try {
                            if (typeof renderAdminPendingQuestions === 'function') renderAdminPendingQuestions();
                        } catch (e) { console.error("Admin questions render error:", e); }
                    })
                );

                activeUnsubscribes.push(
                    db.collection("messages").orderBy("timestamp", "asc").onSnapshot((snapshot) => {
                        sysMessages = [];
                        let unreadContactForm = 0;
                        let unreadAdminChat = 0;
                        const currentTid = loggedInTeacher ? loggedInTeacher.id : "furkan_admin";

                        snapshot.forEach(doc => {
                            const msg = { id: doc.id, ...doc.data() };
                            sysMessages.push(msg);
                            if (msg.type === "contact" && msg.status === 'unread' && isFounderAdmin) unreadContactForm++;
                            if (msg.type === "chat" && msg.sender === "student" && msg.status === 'unread') {
                                if (msg.teacherId === currentTid || (!msg.teacherId && currentTid === "furkan_admin")) unreadAdminChat++;
                            }
                        });

                        const formBadge = document.getElementById('admin-msg-badge');
                        if (formBadge) {
                            if (unreadContactForm > 0) { formBadge.innerText = unreadContactForm; formBadge.classList.remove('hidden'); }
                            else formBadge.classList.add('hidden');
                        }

                        const chatBadge = document.getElementById('admin-chat-badge');
                        if (chatBadge) {
                            if (unreadAdminChat > 0) { chatBadge.innerText = unreadAdminChat; chatBadge.classList.remove('hidden'); }
                            else chatBadge.classList.add('hidden');
                        }

                        renderContactForms();
                        renderAdminChatUserList();
                        if (activeAdminChatStudentId) renderAdminChatWindow(activeAdminChatStudentId);
                    })
                );

                activeUnsubscribes.push(
                    db.collection("trials").orderBy("timestamp", "asc").onSnapshot((snapshot) => {
                        sysTrials = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
                        if (typeof window.populateAdminTrialStudents === 'function') window.populateAdminTrialStudents();
                        if (typeof window.renderAdminTrials === 'function') window.renderAdminTrials();
                    })
                );

                activeUnsubscribes.push(
                    db.collection("branch_trials").orderBy("timestamp", "asc").onSnapshot((snapshot) => {
                        sysBranchTrials = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
                        if (typeof window.renderAdminBranchTrials === 'function') window.renderAdminBranchTrials();
                    })
                );

                activeUnsubscribes.push(
                    db.collection("solutions").orderBy("timestamp", "desc").onSnapshot((snap) => {
                        window.sysAdminSolutions = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
                        renderAdminArchive();
                    })
                );

                activeUnsubscribes.push(
                    db.collection("tasks").orderBy("timestamp", "desc").onSnapshot((snapshot) => {
                        sysTasks = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
                        if (typeof window.renderAdminTasks === 'function') window.renderAdminTasks();
                    })
                );
            }
        }

        
        

        function escapeJsStr(str) {
            return String(str || '')
                .replace(/\\/g, '\\\\')
                .replace(/'/g, "\\'")
                .replace(/"/g, '&quot;')
                .replace(/\r?\n/g, ' ');
        }

        function escapeHtml(str) {
            return String(str || '')
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#39;');
        }


        function safeUrl(url) {
            const raw = String(url || '').trim();
            if (/^(https?:\/\/|data:image\/)/i.test(raw)) return raw;
            return '#';
        }
        
  let pendingQuestionFile = null;

    function setQuestionFile(file) {
        if (!file) return;
        if (!file.type.startsWith('image/')) {
            alert("Sadece resim formatında (JPG, PNG) yükleyiniz.");
            return;
        }
        if (file.size > 15 * 1024 * 1024) {
            alert("Maksimum 15 MB fotoğraf yükleyebilirsiniz.");
            return;
        }
        pendingQuestionFile = file;

        const reader = new FileReader();
        reader.onload = function(e) {
            const previewImg = document.getElementById('q-preview-img');
            const previewWrap = document.getElementById('q-preview-wrapper');
            const emptyBox = document.getElementById('q-dropzone-empty');
            const textEl = document.getElementById('q-image-text');

            if (previewImg) previewImg.src = e.target.result;
            if (textEl) textEl.innerText = file.name || "Yapıştırılan ekran görüntüsü";
            if (emptyBox) emptyBox.classList.add('hidden');
            if (previewWrap) previewWrap.classList.remove('hidden');
        };
        reader.readAsDataURL(file);
    }

    function previewImage(input) {
        if (input.files && input.files[0]) {
            setQuestionFile(input.files[0]);
        }
    }

    function handleQuestionDrop(event) {
        event.preventDefault();
        const dropzone = document.getElementById('q-dropzone');
        if (dropzone) dropzone.classList.remove('border-blue-500', 'bg-blue-50/50');
        if (event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0]) {
            setQuestionFile(event.dataTransfer.files[0]);
        }
    }

    function clearQuestionPreview() {
        pendingQuestionFile = null;
        const fileInput = document.getElementById('q-image-file');
        const previewImg = document.getElementById('q-preview-img');
        const previewWrap = document.getElementById('q-preview-wrapper');
        const emptyBox = document.getElementById('q-dropzone-empty');
        const textEl = document.getElementById('q-image-text');

        if (fileInput) fileInput.value = "";
        if (previewImg) previewImg.src = "";
        if (textEl) textEl.innerText = "";
        if (previewWrap) previewWrap.classList.add('hidden');
        if (emptyBox) emptyBox.classList.remove('hidden');
    }

    window.addEventListener('paste', (event) => {
        const uploadPanel = document.getElementById('panel-upload');
        if (!loggedInStudent || !uploadPanel || uploadPanel.classList.contains('hidden')) return;

        const items = event.clipboardData?.items;
        if (!items) return;

        for (let i = 0; i < items.length; i++) {
            if (items[i].type && items[i].type.startsWith('image/')) {
                const pastedFile = items[i].getAsFile();
                if (pastedFile) {
                    event.preventDefault();
                    setQuestionFile(pastedFile);
                    break;
                }
            }
        }
    });

    function uploadQuestion(event) {
        event.preventDefault();
        if (!loggedInStudent) return;

        if (loggedInStudent.isTrial) {
            const usedQs = getStudentTrialQuestionUsage();
            if (usedQs >= TRIAL_MAX_QUESTIONS) {
                if (confirm(`3 günlük ücretsiz deneme hesabınızda ${TRIAL_MAX_QUESTIONS} adet örnek soru çözüm hakkınızı kullandınız.\n\nSınırsız soru çözümü ve VIP üyelik için WhatsApp'tan iletişime geçmek ister misiniz?`)) {
                    openVipUpgradeWhatsApp();
                }
                return;
            }
        }

        const btn = document.getElementById('btn-upload-q');
        if (btn.disabled || btn.getAttribute('data-loading') === 'true') return;

        const fileInput = document.getElementById('q-image-file');
        const file = pendingQuestionFile || (fileInput && fileInput.files && fileInput.files[0]);
        if (!file) {
            alert("Lütfen önce yüklemek istediğiniz sorunun fotoğrafını seçin veya Ctrl+V ile yapıştırın.");
            return;
        }

        const noteText = (document.getElementById('q-student-note')?.value || '').trim();

        btn.disabled = true;
        btn.setAttribute('data-loading', 'true');
        btn.classList.add('opacity-75', 'cursor-not-allowed');
        btn.innerHTML = `<svg class="w-5 h-5 animate-spin mr-2 inline-block" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg> Fotoğraf İşleniyor...`;

        const IMGBB_API_KEY = "902bcbbb127d984ac69957c090a5fb06";
        const formData = new FormData();
        formData.append("image", file);

        fetch(`https://api.imgbb.com/1/upload?key=${IMGBB_API_KEY}`, {
            method: "POST",
            body: formData
        })
        .then(response => response.json())
        .then(result => {
            if (result.success) {
                const downloadURL = result.data.url;
                btn.innerHTML = `<svg class="w-5 h-5 animate-spin mr-2 inline-block" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg> İletiliyor...`;

                let myPendingCount = 0; let mySolvedCount = 0;
                if (typeof sysQuestions !== 'undefined') myPendingCount = sysQuestions.filter(q => q.studentId === loggedInStudent.id).length;
                if (typeof sysStudentSolutions !== 'undefined') mySolvedCount = sysStudentSolutions.length;
                const nextNum = myPendingCount + mySolvedCount + 1;

                db.collection("questions").add({
                    studentId: loggedInStudent.id,
                    studentName: loggedInStudent.name,
                    questionNumber: nextNum,
                    imageUrl: downloadURL,
                    note: noteText,
                    status: 'bekliyor',
                    clientTimestamp: Date.now(),
                    timestamp: firebase.firestore.FieldValue.serverTimestamp()
                }).then(() => {
                   let targetEmail = CONFIG.adminEmail;
                    let targetName = "Furkan Hoca";
                    if (loggedInStudent.mathTeacherId && loggedInStudent.mathTeacherId !== "furkan_admin") {
                        const assignedTeacher = sysTeachers.find(t => t.id === loggedInStudent.mathTeacherId);
                        if (assignedTeacher && assignedTeacher.email) {
                            targetEmail = assignedTeacher.email;
                            targetName = assignedTeacher.name;
                        }
                    }

                    const gradeTag = loggedInStudent.grade ? ` (${loggedInStudent.grade})` : "";
                    const trialTag = loggedInStudent.isTrial ? " [3 Günlük Deneme]" : "";
                    const noteLine = noteText ? `\nÖğrenci Notu: "${noteText}"` : "";

                    sendBalMathEmail({
                        toEmail: targetEmail,
                        toName: targetName,
                        fromName: loggedInStudent.name,
                        subject: `Yeni Soru Geldi: ${loggedInStudent.name} (Soru ${nextNum})`,
                        message:
                            `Merhaba ${targetName},\n\n` +
                            `${loggedInStudent.name}${gradeTag}${trialTag} panele yeni bir soru yükledi (Soru ${nextNum}).${noteLine}\n\n` +
                            `Çözüm bekleyenler havuzunu açmak için:`
                    });

                    alert("Mükemmel! Soru başarıyla panele düştü.");
                    try {
                        document.getElementById('form-upload-question').reset();
                        clearQuestionPreview();
                    } catch (e) {}

                    resetUploadButton(btn);
                    if (typeof renderStudentPendingQuestions === 'function') renderStudentPendingQuestions();
                }).catch(err => {
                    console.error(err); alert("Kayıt sırasında hata oluştu."); resetUploadButton(btn);
                });
            } else {
                alert("Yükleme hatası: Imgbb resmi reddetti."); resetUploadButton(btn);
            }
        })
        .catch(error => {
            console.error(error); alert("Bağlantı sorunu oluştu."); resetUploadButton(btn);
        });

        function resetUploadButton(buttonElement) {
            if (!buttonElement) return;
            buttonElement.innerHTML = `<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"></path></svg> Tek Tıkla Soruyu Gönder`;
            buttonElement.disabled = false;
            buttonElement.removeAttribute('data-loading');
            buttonElement.classList.remove('opacity-75', 'cursor-not-allowed');
        }
    }
    


      function renderStudentPendingQuestions() {
            const list = document.getElementById('student-pending-questions');
            if(!list || !loggedInStudent) return;
            
            const myPending = sysQuestions.filter(q => q.studentId === loggedInStudent.id && q.status === 'bekliyor');
            if (typeof updateStudentDashboardStats === 'function') updateStudentDashboardStats();
if (typeof updateStudentTrialBanner === 'function') updateStudentTrialBanner();
            if(myPending.length === 0) { list.innerHTML = '<p class="text-sm text-gray-500">Şu an çözüm bekleyen sorunuz bulunmuyor.</p>'; return; }
            
            let html = '';
            myPending.forEach(q => {
                const safeImg = safeUrl(q.imageUrl);
                html += `
                    <div class="border border-orange-100 p-4 rounded-xl flex items-center justify-between bg-orange-50/30 shadow-sm transition-all hover:shadow-md">
                        <div class="flex items-center gap-4">
                            <img src="${escapeHtml(safeImg)}" onclick="openImageZoom('${escapeJsStr(safeImg)}')" class="w-16 h-16 rounded-lg object-cover border border-gray-200 cursor-zoom-in hover:opacity-80 transition-opacity">
                            <div>
                                <span class="bg-gray-800 text-white text-xs font-bold px-3 py-1 rounded-md shadow-sm inline-block mb-1">Sıraya Alındı</span>
                                <span class="text-xs text-orange-600 block font-medium">Hocanızın çözmesi bekleniyor...</span>
                                ${q.note ? `<p class="text-xs text-gray-600 mt-1.5 bg-white border border-orange-100 rounded-lg px-2.5 py-1"><strong>Notun:</strong> ${escapeHtml(q.note)}</p>` : ''}
                            </div>
                        </div>
                        <button type="button" onclick="studentDeletePendingQ('${escapeJsStr(q.id)}', '${escapeJsStr(safeImg)}')" class="text-xs bg-red-100 text-red-700 font-bold px-4 py-2 rounded-lg hover:bg-red-200 transition-colors shadow-sm cursor-pointer">İptal Et / Sil</button>
                    </div>
                `;
            });
            list.innerHTML = html;
        }

   // ==========================================
        // YENİ NESİL KUSURSUZ DOMİNO MOTORU (GLOBAL)
        // ==========================================
        function runDominoEngine(studentId) {
            if(!studentId) return Promise.resolve();

            let p1 = db.collection("questions").where("studentId", "==", studentId).get();
            let p2 = db.collection("solutions").where("studentId", "==", studentId).get();
            
            return Promise.all([p1, p2]).then(results => {
                let allItems = [];
                results[0].forEach(doc => allItems.push({ id: doc.id, col: 'questions', ...doc.data() }));
                results[1].forEach(doc => allItems.push({ id: doc.id, col: 'solutions', ...doc.data() }));
                
                // Orijinal saate göre kusursuz sırala
                allItems.sort((a, b) => {
                    let tA = a.clientTimestamp || (a.timestamp?.toMillis ? a.timestamp.toMillis() : 0);
                    let tB = b.clientTimestamp || (b.timestamp?.toMillis ? b.timestamp.toMillis() : 0);
                    return tA - tB;
                });
                
                let batch = db.batch();
                allItems.forEach((item, index) => {
                    let correctNum = index + 1;
                    if(item.questionNumber !== correctNum) {
                        let ref = db.collection(item.col).doc(item.id);
                        batch.update(ref, { questionNumber: correctNum });
                    }
                });
                return batch.commit();
            }).catch(err => console.error("Domino hatası:", err));
        }

       function studentDeletePendingQ(questionId, imageUrl) {
            if(!confirm("Bu soruyu sıradan çıkarıp kalıcı olarak silmek istediğinize emin misiniz?")) return;

            db.collection("questions").doc(questionId).delete().then(() => {
                // Silme işleminden hemen sonra yeni Global Domino'yu tetikle!
                return runDominoEngine(loggedInStudent.id);
            }).then(() => {
                alert("Soru başarıyla silindi ve numaralar güncellendi.");
                if(typeof renderStudentPendingQuestions === 'function') {
                    renderStudentPendingQuestions();
                }
            }).catch(error => {
                console.error("Silme hatası:", error);
                alert("Silme sırasında bir hata oluştu.");
            });
        }

        

       document.getElementById('student-chat-input')?.addEventListener('input', (e) => {
            if (activeStudentChatTargetId) localStorage.setItem('studentDraft_' + activeStudentChatTargetId, e.target.value);
        });
        document.getElementById('admin-chat-input')?.addEventListener('input', (e) => {
            if (activeAdminChatStudentId) localStorage.setItem('adminDraft_' + activeAdminChatStudentId, e.target.value);
        });

        
        let activeStudentChatTargetId = null; // Başlangıçta boş olacak

        // ÖĞRENCİ AÇILIR MENÜSÜNÜ PAKETE GÖRE OLUŞTURMA
        function renderStudentChatTargets() {
            const selectEl = document.getElementById('student-chat-target-select');
            if(!selectEl || !loggedInStudent) return;
            
            const pkg = loggedInStudent.package || "";
            
            // GÜNCELLENDİ: Öğrencinin toplam okunmamış mesajlarını kapağa ekle
            const totalUnreadStudent = sysMessages.filter(m => m.type==="chat" && m.studentId===loggedInStudent.id && m.sender==="admin" && m.status==="unread").length;
            const studentChatBadge = document.getElementById('student-chat-badge');
            if (studentChatBadge) {
                if (totalUnreadStudent > 0) {
                    studentChatBadge.innerText = totalUnreadStudent;
                    studentChatBadge.classList.remove('hidden');
                } else {
                    studentChatBadge.classList.add('hidden');
                }
            }
            const defaultText = totalUnreadStudent > 0 ? `Eğitmen Seçin... 🔴 (${totalUnreadStudent} Yeni Mesaj)` : 'Eğitmen Seçin...';
            
            let html = `<option value="">${defaultText}</option>`;
            
            let unreadFurkan = sysMessages.filter(m => m.type==="chat" && m.studentId===loggedInStudent.id && m.sender==="admin" && m.status==="unread" && (m.teacherId==="furkan_admin" || !m.teacherId)).length;
            html += `<option value="furkan_admin">Furkan Balli (Kurucu) ${unreadFurkan > 0 ? '🔴' : ''}</option>`;
            
           if((pkg.includes("Matematik") || pkg.includes("Full VIP")) && loggedInStudent.mathTeacherId && loggedInStudent.mathTeacherId !== "furkan_admin") {
                const t = sysTeachers.find(x => x.id === loggedInStudent.mathTeacherId);
                if(t) {
                    let unreadMat = sysMessages.filter(m => m.type==="chat" && m.studentId===loggedInStudent.id && m.sender==="admin" && m.status==="unread" && m.teacherId===t.id).length;
                    html += `<option value="${escapeHtml(t.id)}">${escapeHtml(t.name)} (Matematik) ${unreadMat > 0 ? '🔴' : ''}</option>`;
                }
            }
            
            if((pkg.includes("Koçluk") || pkg.includes("Full VIP")) && loggedInStudent.coachId && loggedInStudent.coachId !== "furkan_admin") {
                const c = sysTeachers.find(x => x.id === loggedInStudent.coachId);
                if(c) {
                    let unreadKoc = sysMessages.filter(m => m.type==="chat" && m.studentId===loggedInStudent.id && m.sender==="admin" && m.status==="unread" && m.teacherId===c.id).length;
                    html += `<option value="${escapeHtml(c.id)}">${escapeHtml(c.name)} (Eğitim Koçu) ${unreadKoc > 0 ? '🔴' : ''}</option>`;
                }
            }
            
            selectEl.innerHTML = html;
            if (activeStudentChatTargetId) { selectEl.value = activeStudentChatTargetId; } 
            else { selectEl.value = ""; }
        }

        // ÖĞRENCİ HOCA SEÇTİĞİNDE
        function selectStudentChatTarget(teacherId) {
            const input = document.getElementById('student-chat-input');
            const btn = document.getElementById('student-chat-btn-send'); // Gönder butonu
            const container = document.getElementById('student-chat-history');
            const avatarEl = document.getElementById('student-chat-target-avatar');

            // EĞER "Eğitmen Seçin..." (BOŞ DEĞER) SEÇİLDİYSE EKRANI SIFIRLA
            if (!teacherId || teacherId === "") {
                activeStudentChatTargetId = null;
                
                // Avatarı soru işaretine çevir
                if(avatarEl) {
                    avatarEl.innerText = "?";
                    avatarEl.classList.remove('bg-green-600', 'text-white');
                    avatarEl.classList.add('bg-gray-200', 'text-gray-500');
                }

                // Mesaj kutusunu kilitle
                if(input) { input.value = ""; input.disabled = true; }
                if(btn) btn.disabled = true;

                // Sohbet geçmişini boşalt
                if(container) {
                    container.innerHTML = `
                        <div class="h-full flex flex-col items-center justify-center text-gray-400 font-medium text-center">
                            <svg class="w-12 h-12 mb-3 text-green-200" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"></path></svg>
                            Sohbeti başlatmak için yukarıdan bir eğitmen seçin.
                        </div>`;
                }
                return; // İşlemi burada kes
            }

            // HOCA SEÇİLDİYSE NORMAL İŞLEMLERE DEVAM ET
            activeStudentChatTargetId = teacherId;
            
            let tName = "Furkan Hoca";
            if(teacherId !== "furkan_admin") {
                const tObj = sysTeachers.find(t => t.id === teacherId);
                if(tObj) tName = tObj.name;
            }
            
            // Avatarı hocanın baş harfi yap
            if(avatarEl) {
                avatarEl.innerText = tName.trim().charAt(0).toUpperCase();
                avatarEl.classList.remove('bg-gray-200', 'text-gray-500');
                avatarEl.classList.add('bg-green-600', 'text-white');
            }

            // Mesaj kutusunun kilidini aç
            if(input) {
                input.value = localStorage.getItem('studentDraft_' + teacherId) || "";
                input.disabled = false; 
            }
            if(btn) btn.disabled = false;
            
            // Mesajları okundu yap
            const unreadMsgs = sysMessages.filter(m => m.type === "chat" && m.studentId === loggedInStudent.id && m.sender === "admin" && m.status === "unread" && (m.teacherId === teacherId || (!m.teacherId && teacherId === "furkan_admin")));
            unreadMsgs.forEach(m => db.collection("messages").doc(m.id).update({status: "read"}));
            
            renderStudentChatWindow();
        }
  
        
        function sendStudentChatMessage(event) {
            event.preventDefault();
            if(!loggedInStudent || !activeStudentChatTargetId) return;
            const input = document.getElementById('student-chat-input');
            const text = input.value.trim();
            if(!text) return;
            
            input.disabled = true;
            db.collection("messages").add({
                type: "chat", studentId: loggedInStudent.id, sender: "student", text: text, status: "unread",
                teacherId: activeStudentChatTargetId,
                timestamp: firebase.firestore.FieldValue.serverTimestamp()
            }).then(() => {
                input.value = ""; input.disabled = false; input.focus();
                localStorage.removeItem('studentDraft_' + activeStudentChatTargetId); isFormDirty = false;
            }).catch((err) => {
                console.error("Mesaj gönderme hatası:", err);
                alert("Mesaj gönderilemedi. İnternet bağlantınızı kontrol edip tekrar deneyin.");
                input.disabled = false; input.focus();
            });
        }

        function renderStudentChatWindow() {
            const container = document.getElementById('student-chat-history');
            if(!container || !loggedInStudent) return;

            const myChats = sysMessages.filter(m => m.type === "chat" && m.studentId === loggedInStudent.id && (m.teacherId === activeStudentChatTargetId || (!m.teacherId && activeStudentChatTargetId === "furkan_admin"))).slice(-50);
            
            container.innerHTML = '';
            if(myChats.length === 0) {
                container.innerHTML = '<div class="h-full flex flex-col items-center justify-center text-gray-400 font-medium text-center"><svg class="w-12 h-12 mb-2 text-green-200" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"></path></svg>Seçili hocanızla sohbete başlamak için aşağıdan yazın...</div>';
            } else {
                myChats.forEach(msg => {
                    const timeStr = msg.timestamp ? new Date(msg.timestamp.toDate()).toLocaleTimeString('tr-TR', {hour: '2-digit', minute:'2-digit'}) : '...';
                    const statusIcon = msg.status === 'read' ? '✓✓' : '✓';
                   const safeText = escapeHtml(msg.text);
                    if (msg.sender === "student") {
                        container.innerHTML += `<div class="flex justify-end fade-in"><div class="max-w-[75%] chat-bubble-student p-3 shadow-sm relative"><p class="text-sm break-words">${safeText}</p><span class="text-[10px] text-green-600/70 block text-right mt-1">${timeStr} <span class="font-bold tracking-widest ml-1">${statusIcon}</span></span></div></div>`;
                    } else {
                        container.innerHTML += `<div class="flex justify-start fade-in"><div class="max-w-[75%] chat-bubble-admin p-3 shadow-sm relative"><p class="text-sm break-words">${safeText}</p><span class="text-[10px] text-gray-400 block text-right mt-1">${timeStr}</span></div></div>`;
                    }
                });
            }
            container.scrollTop = container.scrollHeight;
        }

        // ================= YÖNETİCİ VE ÖĞRETMEN SOHBET FONKSİYONLARI =================

        function renderAdminChatUserList() {
            const selectEl = document.getElementById('admin-chat-user-select');
            if(!selectEl) return;
            
            const currentTid = loggedInTeacher ? loggedInTeacher.id : "furkan_admin";
            let visibleStudents = typeof window.getFilteredStudentsForCurrentUser === 'function' ? window.getFilteredStudentsForCurrentUser() : sysStudents;

            // GÜNCELLENDİ: Toplam okunmamış mesajları hesapla ve "Öğrenci Seçin..." yazısına (kapağa) ekle
            const totalUnread = sysMessages.filter(m => m.type === "chat" && m.sender === "student" && m.status === "unread" && (m.teacherId === currentTid || (!m.teacherId && currentTid === "furkan_admin"))).length;
            const defaultText = totalUnread > 0 ? `Öğrenci Seçin... 🔴 (${totalUnread} Yeni Mesaj)` : 'Öğrenci Seçin...';
            
            selectEl.innerHTML = `<option value="">${defaultText}</option>`;

            visibleStudents.forEach(st => {
                const unread = sysMessages.filter(m => m.studentId === st.id && m.sender === 'student' && m.status === 'unread' && (m.teacherId === currentTid || (!m.teacherId && currentTid === "furkan_admin"))).length;
                const unreadText = unread > 0 ? ` 🔴 (${unread} Yeni)` : '';
                const isSelected = activeAdminChatStudentId === st.id ? 'selected' : '';

                let mathName = "Yok";
                if (st.mathTeacherId === "furkan_admin") mathName = "Furkan H.";
                else if (st.mathTeacherId) {
                    let t = sysTeachers.find(x => x.id === st.mathTeacherId);
                    if (t) mathName = t.name.split(' ')[0] + " H."; 
                }

                let coachName = "Yok";
                if (st.coachId === "furkan_admin") coachName = "Furkan H.";
                else if (st.coachId) {
                    let c = sysTeachers.find(x => x.id === st.coachId);
                    if (c) coachName = c.name.split(' ')[0] + " H.";
                }

                let pkgShort = st.package || "Paket Yok";
                if (pkgShort.includes("Sadece Matematik")) pkgShort = "Matematik";
                else if (pkgShort.includes("Sadece Eğitim Koçluğu")) pkgShort = "Koçluk";
                else if (pkgShort.includes("Full VIP")) pkgShort = "Full VIP";
                
                const optionText = `${st.name} (${st.grade || ''}) | Pkt: ${pkgShort} | Mat: ${mathName} - Koç: ${coachName}${unreadText}`;

                selectEl.innerHTML += `<option value="${escapeHtml(st.id)}" ${isSelected}>${escapeHtml(optionText)}</option>`;
            });
        }

        function selectAdminChatUser(studentId) {
            const input = document.getElementById('admin-chat-input');
            const btn = document.getElementById('btn-admin-chat-send');
            const container = document.getElementById('admin-chat-history');
            const avatarEl = document.getElementById('admin-chat-header-avatar');

            // EĞER "Öğrenci Seçin..." (BOŞ DEĞER) SEÇİLDİYSE EKRANI SIFIRLA
            if (!studentId || studentId === "") {
                activeAdminChatStudentId = null;
                
                // Avatarı soru işaretine çevir
                if(avatarEl) {
                    avatarEl.innerText = "?";
                    avatarEl.classList.remove('bg-green-600', 'text-white');
                    avatarEl.classList.add('bg-gray-200', 'text-gray-500');
                }

                // Mesaj kutusunu kilitle
                if(input) { input.value = ""; input.disabled = true; }
                if(btn) btn.disabled = true;

                // Sohbet geçmişini boşalt
                if(container) {
                    container.innerHTML = `
                        <div class="h-full flex flex-col items-center justify-center text-gray-400 font-medium text-center">
                            <svg class="w-12 h-12 mb-3 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"></path></svg>
                            Sohbeti başlatmak için yukarıdan bir öğrenci seçin.
                        </div>`;
                }
                return; // İşlemi burada kes
            }

            // ÖĞRENCİ SEÇİLDİYSE NORMAL İŞLEMLERE DEVAM ET
            activeAdminChatStudentId = studentId;
            const student = sysStudents.find(s => s.id === studentId);
            if(!student) return;

            // Avatarı öğrencinin baş harfi yap
            if(avatarEl) {
                avatarEl.innerText = student.name.trim().charAt(0).toUpperCase();
                avatarEl.classList.remove('bg-gray-200', 'text-gray-500');
                avatarEl.classList.add('bg-green-600', 'text-white');
            }

            // Mesaj kutusunun kilidini aç
            if(input) {
                input.value = localStorage.getItem('adminDraft_' + studentId) || "";
                input.disabled = false; 
            }
            if(btn) btn.disabled = false;
            
            // Mesajları okundu olarak işaretle
            const currentTid = loggedInTeacher ? loggedInTeacher.id : "furkan_admin";
            const unreadMsgs = sysMessages.filter(m => m.type === "chat" && m.studentId === studentId && m.sender === "student" && m.status === "unread" && (m.teacherId === currentTid || (!m.teacherId && currentTid === "furkan_admin")));
            unreadMsgs.forEach(m => db.collection("messages").doc(m.id).update({status: "read"}));
            
            renderAdminChatUserList(); 
            renderAdminChatWindow(studentId);
        }

        function renderAdminChatWindow(studentId) {
            const container = document.getElementById('admin-chat-history');
            if(!container) return;
            
            const currentTid = loggedInTeacher ? loggedInTeacher.id : "furkan_admin";
            const chatMsgs = sysMessages.filter(m => m.type === "chat" && m.studentId === studentId && (m.teacherId === currentTid || (!m.teacherId && currentTid === "furkan_admin"))).slice(-50);
            
            container.innerHTML = '';
            
            if(chatMsgs.length === 0) { container.innerHTML = '<div class="h-full flex items-center justify-center text-gray-400 font-medium">Bu öğrenciyle henüz bir sohbetiniz yok. İlk mesajı siz gönderin.</div>'; } 
            else {
                chatMsgs.forEach(msg => {
                    const timeStr = msg.timestamp ? new Date(msg.timestamp.toDate()).toLocaleTimeString('tr-TR', {hour: '2-digit', minute:'2-digit'}) : '...';
                    const statusIcon = msg.status === 'read' ? '✓✓' : '✓';
                   const safeText = escapeHtml(msg.text);
                    if (msg.sender === "admin") {
                        container.innerHTML += `<div class="flex justify-end fade-in"><div class="max-w-[75%] chat-bubble-student p-3 shadow-sm relative"><p class="text-sm break-words">${safeText}</p><span class="text-[10px] text-green-600/70 block text-right mt-1">${timeStr} <span class="font-bold tracking-widest ml-1">${statusIcon}</span></span></div></div>`;
                    } else {
                        container.innerHTML += `<div class="flex justify-start fade-in"><div class="max-w-[75%] chat-bubble-admin p-3 shadow-sm relative"><p class="text-sm break-words">${safeText}</p><span class="text-[10px] text-gray-400 block text-right mt-1">${timeStr}</span></div></div>`;
                    }
                });
            }
            container.scrollTop = container.scrollHeight;
        }

      function sendAdminChatMessage(event) {
            event.preventDefault();
            if(!activeAdminChatStudentId) return;
            const input = document.getElementById('admin-chat-input');
            const text = input.value.trim();
            if(!text) return;
            
            let currentTid = loggedInTeacher ? loggedInTeacher.id : "furkan_admin"; 

            input.disabled = true;
            db.collection("messages").add({
                type: "chat", studentId: activeAdminChatStudentId, sender: "admin", text: text, status: "unread", 
                teacherId: currentTid, 
                timestamp: firebase.firestore.FieldValue.serverTimestamp()
            }).then(() => {
                input.value = ""; input.disabled = false; input.focus({ preventScroll: true });
                localStorage.removeItem('adminDraft_' + activeAdminChatStudentId);
            }).catch((err) => {
                console.error("Mesaj gönderme hatası:", err);
                alert("Mesaj gönderilemedi. İnternet bağlantınızı kontrol edip tekrar deneyin.");
                input.disabled = false; input.focus({ preventScroll: true });
            });
        }  
               

        
        
       function submitContactForm(event) {
            event.preventDefault();
            const lastSubmit = localStorage.getItem('balmath_form_time');
            if (lastSubmit && Date.now() - parseInt(lastSubmit) < 300000) {
                alert("Güvenlik Uyarısı: Sistemimizi spam saldırılarından korumak için, yeni bir form göndermek üzere lütfen 5 dakika bekleyiniz."); return;
            }

            const role = document.getElementById('contact-role') ? document.getElementById('contact-role').value : 'Belirtilmedi';
            const name = document.getElementById('contact-name').value.trim();
            const email = document.getElementById('contact-email').value.trim().toLowerCase();
            const phone = document.getElementById('contact-phone').value.trim();
            const subject = document.getElementById('contact-subject').value;
            const text = document.getElementById('contact-message').value.trim();

            const btn = document.getElementById('btn-submit-contact');
            btn.innerText = "İletiliyor..."; btn.disabled = true;

            db.collection("messages").add({
                type: "contact",
                role,
                name,
                email,
                phone,
                subject,
                text,
                status: 'unread',
                timestamp: firebase.firestore.FieldValue.serverTimestamp()
            })
            .then(() => {
                localStorage.setItem('balmath_form_time', Date.now());

                sendBalMathEmail({
                    toEmail: CONFIG.adminEmail,
                    toName: "Furkan Hoca",
                    fromName: name,
                    subject: `Yeni Ön Görüşme Talebi: ${name} (${role})`,
                    message:
                        `Merhaba Furkan Hocam,\n\n` +
                        `Web sitesindeki iletişim formundan yeni bir talep geldi:\n\n` +
                        `Ad Soyad: ${name} (${role})\n` +
                        `Telefon: ${phone || "Belirtilmedi"}\n` +
                        `E-posta: ${email}\n` +
                        `Konu: ${subject}\n\n` +
                        `Mesaj:\n${text}`
                });

                alert("Talebiniz Furkan Hoca'ya başarıyla iletildi. En kısa sürede size dönüş yapılacaktır.");
                document.getElementById('contactForm').reset(); isFormDirty = false;
                btn.innerText = "Ön Görüşme Talebini Gönder"; btn.disabled = false;
            })
            .catch((err) => {
                console.error("İletişim formu hatası:", err);
                alert("Form gönderilirken bir bağlantı hatası oluştu. Lütfen tekrar deneyin.");
                btn.innerText = "Ön Görüşme Talebini Gönder"; btn.disabled = false;
            });
        }

        function openWhatsApp(phone, name) {
            if(!phone) { alert("Telefon numarası bulunamadı."); return; }
            let cleanPhone = phone.replace(/\D/g, '');
            if(cleanPhone.startsWith('0')) { cleanPhone = cleanPhone.substring(1); }
            if(!cleanPhone.startsWith('90')) { cleanPhone = '90' + cleanPhone; }
            const message = encodeURIComponent(`Merhaba ${name}, BalMath Akademi ön görüşme talebiniz üzerine iletişime geçiyorum. Ben Furkan Hoca...`);
            window.open(`https://wa.me/${cleanPhone}?text=${message}`, '_blank', 'noopener,noreferrer');
        }

        function renderContactForms() {
            const list = document.getElementById('admin-messages-list');
            if(!list) return;
            const contactMsgs = sysMessages.filter(m => m.type === "contact").sort((a, b) => {
                const tA = a.timestamp?.toMillis ? a.timestamp.toMillis() : 0;
                const tB = b.timestamp?.toMillis ? b.timestamp.toMillis() : 0;
                return tB - tA;
            }); 
            if(contactMsgs.length === 0) { list.innerHTML = '<p class="text-sm text-gray-500 text-center py-6 border-2 border-dashed border-gray-200 rounded-2xl bg-gray-50">Henüz gelen bir ziyaretçi formu bulunmuyor.</p>'; return; } 
            
            list.innerHTML = '';
            contactMsgs.forEach(msg => {
                const isUnread = msg.status === 'unread';
                const bgClass = isUnread ? 'bg-blue-50 border-blue-200' : 'bg-gray-50 border-gray-200';
                const dateStr = msg.timestamp ? new Date(msg.timestamp.toDate()).toLocaleString('tr-TR') : 'Az önce';

                list.innerHTML += `
                    <div class="border ${bgClass} rounded-2xl p-6 shadow-sm transition-all relative">
                        ${isUnread ? '<div class="absolute top-4 right-4 w-3 h-3 bg-blue-500 rounded-full animate-pulse"></div>' : ''}
                        <div class="flex justify-between items-start mb-4 pr-6">
                            <div>
                                <h4 class="font-bold text-lg text-gray-900 flex items-center gap-2 flex-wrap">${escapeHtml(msg.name)} ${msg.role ? `<span class="text-xs font-extrabold bg-blue-100 text-blue-700 px-2.5 py-0.5 rounded-full border border-blue-200">${escapeHtml(msg.role)}</span>` : ''}</h4>
                                <p class="text-sm font-medium text-blue-600">${escapeHtml(msg.email)}</p>
                                <p class="text-sm font-bold text-green-600 mt-1 flex items-center gap-1">
                                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"></path></svg>
                                    ${escapeHtml(msg.phone || 'Telefon belirtilmedi')}
                                </p>
                            </div>
                            <span class="text-xs font-semibold text-gray-500 bg-white px-2 py-1 rounded-md border">${dateStr}</span>
                        </div>
                        <div class="mb-4">
                            <span class="inline-block bg-white text-gray-700 text-xs font-bold px-3 py-1.5 rounded-md border mb-3">${escapeHtml(msg.subject)}</span>
                            <p class="text-gray-700 text-sm whitespace-pre-wrap">${escapeHtml(msg.text)}</p>
                        </div>
                        <div class="flex flex-wrap gap-3 border-t border-gray-200/60 pt-4 mt-2">
                            <button onclick="openWhatsApp('${escapeJsStr(msg.phone)}', '${escapeJsStr(msg.name)}')" class="text-xs font-bold text-white bg-green-500 hover:bg-green-600 px-4 py-2.5 rounded-lg border border-green-600 transition-colors shadow-sm flex items-center gap-2">WhatsApp'tan Ulaş</button>
                            <a href="mailto:${encodeURIComponent(msg.email || '')}" class="text-xs font-bold text-white bg-blue-500 hover:bg-blue-600 px-4 py-2.5 rounded-lg border border-blue-600 transition-colors shadow-sm flex items-center gap-2">E-posta Gönder</a>
                            ${isUnread ? `<button onclick="markContactRead('${escapeJsStr(msg.id)}')" class="text-xs font-bold text-gray-600 hover:text-gray-800 bg-white hover:bg-gray-50 px-4 py-2.5 rounded-lg border">Okundu İşaretle</button>` : ''}
                            <button onclick="deleteMessage('${escapeJsStr(msg.id)}')" class="text-xs font-bold text-red-600 hover:text-red-800 bg-white hover:bg-red-50 px-4 py-2.5 rounded-lg border ml-auto">Formu Sil</button>
                        </div>
                    </div>
                `;
            });
        }


function markContactRead(id) {
            db.collection("messages").doc(id).update({ status: 'read' })
                .catch(err => { console.error("Okundu güncelleme hatası:", err); alert("İşlem sırasında bir hata oluştu."); });
        }
        function deleteMessage(id) {
            if(confirm("Silmek istiyor musunuz?")) {
                db.collection("messages").doc(id).delete()
                    .catch(err => { console.error("Form silme hatası:", err); alert("Silme sırasında bir hata oluştu."); });
            }
        }


       

        
        // YENİ EKLENEN: AÇILIR MENÜYÜ HOCALARLA DOLDURMA
       function updateTeacherDropdowns() {
            let htmlOptions = '<option value="">Atama Yapılmayacak</option>';
            htmlOptions += `<option value="furkan_admin">Furkan Balli (Kurucu)</option>`;
            sysTeachers.forEach(t => { htmlOptions += `<option value="${escapeHtml(t.id)}">${escapeHtml(t.name)} (${escapeHtml(t.branch)})</option>`; });

            // Matematik Hocası Seçimi
            const mathSelect = document.getElementById('new-std-math-teacher');
            if(mathSelect) mathSelect.innerHTML = htmlOptions;

            // Eğitim Koçu Seçimi
            const coachSelect = document.getElementById('new-std-coach');
            if(coachSelect) coachSelect.innerHTML = htmlOptions;
            
            // Randevu Ekleme Formundaki Hoca Listesi (Takvim için)
            const aptSelect = document.getElementById('new-apt-teacher');
            const aptContainer = document.getElementById('apt-teacher-container');
            if(aptSelect && aptContainer) {
                if(isFounderAdmin) {
                    aptContainer.classList.remove('hidden');
                    let aptHtml = `<option value="furkan_admin">Furkan Balli (Kurucu)</option>`;
                    sysTeachers.forEach(t => { aptHtml += `<option value="${escapeHtml(t.id)}">${escapeHtml(t.name)}</option>`; });
                    aptSelect.innerHTML = aptHtml;
                } else {
                    aptContainer.classList.add('hidden');
                }
            }
        }

        
        // YARDIMCI: Admin oturumunu kapatmadan yeni Auth hesabı açmak için ikincil bağlantı
        function getSecondaryAuth() {
            const appName = "BalMathSecondaryAuth";
            const existingApp = firebase.apps.find(app => app.name === appName);
            const secondaryApp = existingApp || firebase.initializeApp(firebase.app().options, appName);
            return secondaryApp.auth();
        }

        // GÜNCELLENMİŞ: ÖĞRENCİYİ FIREBASE AUTH + HOCASIYLA BİRLİKTE KAYDETME
        async function addStudent(event) {
            event.preventDefault();
            const name = document.getElementById('new-std-name').value.trim();
            const email = document.getElementById('new-std-email').value.trim().toLowerCase();
            const parentEmail = document.getElementById('new-std-parent-email').value.trim().toLowerCase();
            const studentPhone = document.getElementById('new-std-phone').value.trim();
            const parentPhone = document.getElementById('new-std-parent-phone').value.trim();
            const grade = document.getElementById('new-std-grade').value;
            const password = document.getElementById('new-std-password').value.trim();
            const packageType = document.getElementById('new-std-package').value;
            const mathTeacherId = document.getElementById('new-std-math-teacher').value;
            const coachId = document.getElementById('new-std-coach').value;

            if (!mathTeacherId && !coachId) {
                alert("Uyarı: Öğrenciye en az bir Matematik Hocası veya Eğitim Koçu atamalısınız!");
                return;
            }
            if (password.length < 6) {
                alert("Uyarı: Firebase güvenliği için geçici şifre en az 6 karakter olmalıdır!");
                return;
            }
            if (sysStudents.find(s => !s.deleted && (s.email || '').toLowerCase() === email)) {
                alert("Uyarı: Bu e-posta adresiyle aktif kayıt var!");
                return;
            }

            const submitBtn = event.target.querySelector('button[type="submit"]');
            const origText = submitBtn ? submitBtn.innerText : "";
            if (submitBtn) { submitBtn.disabled = true; submitBtn.innerText = "Hesap Oluşturuluyor..."; }

            const secondaryAuth = getSecondaryAuth();
            let createdUser = null;

            try {
                await secondaryAuth.setPersistence(firebase.auth.Auth.Persistence.NONE);
                const cred = await secondaryAuth.createUserWithEmailAndPassword(email, password);
                createdUser = cred.user;
                const uid = createdUser.uid;

                await db.collection("students").doc(uid).set({
                    name: name,
                    email: email,
                    authUid: uid,
                    parentEmail: parentEmail,
                    studentPhone: studentPhone,
                    parentPhone: parentPhone,
                    grade: grade,
                    package: packageType,
                    mathTeacherId: mathTeacherId,
                    coachId: coachId,
                    deleted: false,
                    totalQs: 0,
                    createdAt: new Date().toISOString(),
                    isFirstLogin: true
                });

                await secondaryAuth.signOut();

                alert(`İşlem Başarılı! ${name} sisteme eklendi ve seçilen eğitmenlere atandı.`);
                document.getElementById('add-student-form').reset();
                isFormDirty = false;
                switchAdminTab('admin-students-list');
            } catch (err) {
                console.error("Öğrenci ekleme hatası:", err);
                if (createdUser) {
                    try { await createdUser.delete(); } catch (_) {}
                }
                if (err.code === 'auth/email-already-in-use') {
                    alert("Uyarı: Bu e-posta adresi Firebase Auth üzerinde zaten kayıtlı!");
                } else if (err.code === 'auth/invalid-email') {
                    alert("Uyarı: Lütfen geçerli bir e-posta adresi girin.");
                } else if (err.code === 'auth/weak-password') {
                    alert("Uyarı: Şifre en az 6 karakter olmalıdır.");
                } else {
                    alert("Öğrenci eklenirken bir hata oluştu. Lütfen tekrar deneyin.");
                }
            } finally {
                if (submitBtn) { submitBtn.disabled = false; submitBtn.innerText = origText; }
            }
        }


// GÜNCELLENMİŞ: ÖĞRETMEN EKLEME MOTORU (FIREBASE AUTH DOĞRULAMALI)
        async function addTeacher(event) {
            event.preventDefault();
            const name = document.getElementById('new-teacher-name').value.trim();
            const branch = document.getElementById('new-teacher-branch').value.trim();
            const email = document.getElementById('new-teacher-email').value.trim().toLowerCase();
            const password = document.getElementById('new-teacher-password').value.trim();

            if (password.length < 6) {
                alert("Uyarı: Firebase güvenliği için geçici şifre en az 6 karakter olmalıdır!");
                return;
            }
            if (sysTeachers.find(t => !t.deleted && (t.email || '').toLowerCase() === email) || email === CONFIG.adminEmail.toLowerCase()) {
                alert("Uyarı: Bu e-posta adresi zaten kullanımda!");
                return;
            }

            const submitBtn = event.target.querySelector('button[type="submit"]');
            const origText = submitBtn ? submitBtn.innerText : "";
            if (submitBtn) { submitBtn.disabled = true; submitBtn.innerText = "Hesap Oluşturuluyor..."; }

            const secondaryAuth = getSecondaryAuth();
            let createdUser = null;

            try {
                await secondaryAuth.setPersistence(firebase.auth.Auth.Persistence.NONE);
                const cred = await secondaryAuth.createUserWithEmailAndPassword(email, password);
                createdUser = cred.user;
                const uid = createdUser.uid;

                await db.collection("teachers").doc(uid).set({
                    name: name,
                    branch: branch,
                    email: email,
                    authUid: uid,
                    deleted: false,
                    role: 'teacher',
                    isFirstLogin: true,
                    createdAt: new Date().toISOString()
                });

                await secondaryAuth.signOut();

                alert(`İşlem Başarılı! ${name} hocamız sisteme eklendi.`);
                document.getElementById('add-teacher-form').reset();
            } catch (err) {
                console.error("Öğretmen ekleme hatası:", err);
                if (createdUser) {
                    try { await createdUser.delete(); } catch (_) {}
                }
                if (err.code === 'auth/email-already-in-use') {
                    alert("Uyarı: Bu e-posta adresi Firebase Auth üzerinde zaten kayıtlı!");
                } else if (err.code === 'auth/invalid-email') {
                    alert("Uyarı: Lütfen geçerli bir e-posta adresi girin.");
                } else if (err.code === 'auth/weak-password') {
                    alert("Uyarı: Şifre en az 6 karakter olmalıdır.");
                } else {
                    alert("Öğretmen eklenirken bir hata oluştu. Lütfen tekrar deneyin.");
                }
            } finally {
                if (submitBtn) { submitBtn.disabled = false; submitBtn.innerText = origText; }
            }
        }
        // YENİ EKLENEN: SIRALAMA DEĞİŞKENLERİ VE TETİKLEYİCİLERİ
        let currentTeacherSort = 'date-desc';
        let currentStudentSort = 'date-desc';

        function changeTeacherSort(val) {
            currentTeacherSort = val;
            renderTeacherList();
        }

        // GÜNCELLENMİŞ: ÖĞRETMEN LİSTELEME VE SIRALAMA MOTORU
       function renderTeacherList() {
            const tbody = document.getElementById('teacher-table-body');
            if (tbody) {
                tbody.innerHTML = '';

                // Kurucu Admini Sabit Olarak En Üste Ekle (Sıralamadan Etkilenmez)
                tbody.innerHTML += `
                    <tr class="bg-blue-50/50 border-b border-gray-100">
                        <td class="py-4 px-6">
                            <div class="font-extrabold text-[#1A365D]">Furkan Balli</div>
                            <div class="text-[10px] font-extrabold text-blue-600 uppercase tracking-widest mt-1">Kurucu / Matematik</div>
                        </td>
                        <td class="py-4 px-6">
                            <div class="text-xs text-gray-500 font-medium">Kurucu hesabıdır, silinemez.</div>
                            <div class="text-[10px] text-gray-400 mt-2 font-medium">📅 Kayıt: Sistem Kurulumu</div>
                        </td>
                        <td class="py-4 px-6 text-right"><span class="bg-blue-100 text-blue-700 px-3 py-1 rounded-md text-xs font-bold border border-blue-200">SİSTEM YÖNETİCİSİ</span></td>
                    </tr>`;

                // 1. Öğretmenleri Kopyala ve Sırala
                let sortedTeachers = [...sysTeachers];

                sortedTeachers.sort((a, b) => {
                    if (currentTeacherSort === 'name-asc') return a.name.localeCompare(b.name);
                    if (currentTeacherSort === 'name-desc') return b.name.localeCompare(a.name);

                    let dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
                    let dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;

                    if (currentTeacherSort === 'date-asc') return dateA - dateB;
                    return dateB - dateA;
                });

                // 2. Sıralanmış Listeyi Ekrana Çizdir
                sortedTeachers.forEach(t => {
                    let dateStr = "Tarih Yok";
                    if (t.createdAt) {
                        const d = new Date(t.createdAt);
                        dateStr = d.toLocaleDateString('tr-TR') + ' ' + d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
                    }

                    tbody.innerHTML += `
                        <tr class="hover:bg-gray-50 transition-colors border-b border-gray-100">
                            <td class="py-4 px-6">
                                <div class="font-bold text-gray-900">${escapeHtml(t.name)}</div>
                                <div class="text-[10px] font-extrabold text-indigo-500 uppercase tracking-widest mt-1">${escapeHtml(t.branch)}</div>
                            </td>
                            <td class="py-4 px-6">
                                <div class="font-medium text-gray-800 text-sm">📧 ${escapeHtml(t.email)}</div>
<div class="mt-1.5 flex items-center gap-2 flex-wrap">
    <span class="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">🔒 Auth Korumalı</span>
    <button type="button" onclick="sendPasswordReset('${escapeJsStr(t.email)}')" class="text-[11px] font-bold text-blue-600 hover:text-blue-800 hover:underline cursor-pointer">Şifre Sıfırla</button>
</div>
                                <div class="text-[10px] text-gray-400 mt-2 font-medium">📅 Kayıt: ${dateStr}</div>
                            </td>
                            <td class="py-4 px-6 text-right">
                                <button onclick="deleteTeacher('${escapeJsStr(t.id)}')" class="text-gray-400 hover:bg-red-500 hover:text-white font-bold text-xs px-4 py-2 rounded-lg border transition-colors">Sil</button>
                            </td>
                        </tr>`;
                });
            }
        }

       function deleteTeacher(id) {
            if(confirm("Bu öğretmeni sistemden kalıcı olarak silmek istiyor musunuz?")) {
                db.collection("teachers").doc(id).update({ deleted: true })
                    .catch(err => { console.error("Öğretmen silme hatası:", err); alert("Öğretmen silinirken bir hata oluştu."); });
            }
        }

        function softDeleteStudent(id) {
            if(confirm("DİKKAT: Bu öğrenciyi silmek istediğinize emin misiniz? Öğrenci ve verileri 30 gün boyunca arka planda saklanacaktır.")) {
                db.collection("students").doc(id).update({ deleted: true }).then(() => {
                    alert("Öğrenci arşive kaldırıldı ve sistemden gizlendi.");
                }).catch(err => {
                    console.error("Öğrenci silme hatası:", err);
                    alert("Öğrenci silinirken bir hata oluştu.");
                });
            }
        }

        // ==========================================
        // ÖĞRENCİ DÜZENLEME, VIP YÜKSELTME VE VELİ WHATSAPP RAPORU
        // ==========================================
        function syncSelectOptions(sourceId, targetId, currentValue) {
            const src = document.getElementById(sourceId);
            const dst = document.getElementById(targetId);
            if (!dst) return;
            if (src) dst.innerHTML = src.innerHTML;
            const val = currentValue || '';
            if (val && ![...dst.options].some(opt => opt.value === val)) {
                const extraOpt = document.createElement('option');
                extraOpt.value = val;
                extraOpt.textContent = val;
                dst.appendChild(extraOpt);
            }
            dst.value = val;
        }

        function openEditStudentModal(studentId) {
            const student = sysStudents.find(s => s.id === studentId);
            if (!student) {
                alert("Öğrenci kaydı bulunamadı.");
                return;
            }

            document.getElementById('edit-std-id').value = student.id;
            document.getElementById('edit-std-subtitle').innerText = `${student.name || ''} • ${student.email || ''}`;
            document.getElementById('edit-std-name').value = student.name || '';
            document.getElementById('edit-std-email').value = student.email || '';
            document.getElementById('edit-std-phone').value = student.studentPhone || '';
            document.getElementById('edit-std-parent-phone').value = student.parentPhone || '';
            document.getElementById('edit-std-parent-email').value = student.parentEmail || '';

            const memEndEl = document.getElementById('edit-std-membership-end');
            const payNoteEl = document.getElementById('edit-std-payment-note');
            if (memEndEl) memEndEl.value = student.membershipExpiresAt || '';
            if (payNoteEl) payNoteEl.value = student.paymentNote || '';

            syncSelectOptions('new-std-grade', 'edit-std-grade', student.grade || '');
            syncSelectOptions('new-std-package', 'edit-std-package', student.package || '');
            syncSelectOptions('new-std-math-teacher', 'edit-std-math-teacher', student.mathTeacherId || '');
            syncSelectOptions('new-std-coach', 'edit-std-coach', student.coachId || '');

            const trialBox = document.getElementById('edit-std-trial-box');
            const trialInfo = document.getElementById('edit-std-trial-info');
            if (trialBox && trialInfo) {
                if (student.isTrial) {
                    let infoText = `Bu hesap şu an ${TRIAL_DURATION_DAYS} günlük deneme modunda.`;
                    if (student.trialExpiresAt) {
                        const remMs = student.trialExpiresAt - Date.now();
                        const remDays = Math.ceil(remMs / (24 * 60 * 60 * 1000));
                        infoText = remDays > 0
                            ? `Deneme süresinin bitmesine yaklaşık ${remDays} gün kaldı.`
                            : "Deneme süresi dolmuş görünüyor.";
                    }
                    trialInfo.innerText = infoText;
                    trialBox.classList.remove('hidden');
                } else {
                    trialBox.classList.add('hidden');
                }
            }

            document.getElementById('edit-student-modal').classList.remove('hidden');
        }

        function closeEditStudentModal() {
            document.getElementById('edit-student-modal')?.classList.add('hidden');
        }

        function saveEditedStudent(event) {
            event.preventDefault();
            const id = document.getElementById('edit-std-id').value;
            const name = document.getElementById('edit-std-name').value.trim();
            const studentPhone = document.getElementById('edit-std-phone').value.trim();
            const parentPhone = document.getElementById('edit-std-parent-phone').value.trim();
            const parentEmail = document.getElementById('edit-std-parent-email').value.trim().toLowerCase();
            const grade = document.getElementById('edit-std-grade').value;
            const packageType = document.getElementById('edit-std-package').value;
            const mathTeacherId = document.getElementById('edit-std-math-teacher').value;
            const coachId = document.getElementById('edit-std-coach').value;
            const membershipExpiresAt = (document.getElementById('edit-std-membership-end')?.value || '').trim();
            const paymentNote = (document.getElementById('edit-std-payment-note')?.value || '').trim();

            if (!mathTeacherId && !coachId) {
                alert("Uyarı: Öğrenciye en az bir Matematik Hocası veya Eğitim Koçu atamalısınız!");
                return;
            }

            const btn = document.getElementById('btn-save-edit-std');
            if (btn) { btn.disabled = true; btn.innerText = "Kaydediliyor..."; }

            const isStillTrial = packageType.toLowerCase().includes("deneme");
            const updateData = {
                name,
                studentPhone,
                parentPhone,
                parentEmail,
                grade,
                package: packageType,
                mathTeacherId,
                coachId,
                membershipExpiresAt: membershipExpiresAt || firebase.firestore.FieldValue.delete(),
                paymentNote: paymentNote || firebase.firestore.FieldValue.delete()
            };

            if (!isStillTrial) {
                updateData.isTrial = false;
                updateData.trialExpiresAt = firebase.firestore.FieldValue.delete();
            }

            db.collection("students").doc(id).update(updateData).then(() => {
                alert(`${name} bilgileri başarıyla güncellendi.`);
                closeEditStudentModal();
            }).catch(err => {
                console.error("Öğrenci güncelleme hatası:", err);
                alert("Güncelleme sırasında bir hata oluştu.");
            }).finally(() => {
                if (btn) { btn.disabled = false; btn.innerText = "💾 Değişiklikleri Kaydet"; }
            });
        }

        function upgradeTrialToVip() {
            const id = document.getElementById('edit-std-id').value;
            const name = document.getElementById('edit-std-name').value.trim();
            let selectedPkg = document.getElementById('edit-std-package').value;
            const mathTeacherId = document.getElementById('edit-std-math-teacher').value;
            const coachId = document.getElementById('edit-std-coach').value;
            let membershipExpiresAt = (document.getElementById('edit-std-membership-end')?.value || '').trim();
            const paymentNote = (document.getElementById('edit-std-payment-note')?.value || '').trim();

            if (!mathTeacherId && !coachId) {
                alert("Tam üyeliğe geçirmeden önce en az bir Matematik Hocası veya Eğitim Koçu seçmelisiniz.");
                return;
            }

            if (!selectedPkg || selectedPkg.toLowerCase().includes("deneme")) {
                selectedPkg = "Full VIP (Mat + Koçluk)";
            }

            // Bitiş tarihi seçilmediyse otomatik bugünden +30 gün tanımla
            if (!membershipExpiresAt) {
                const plus30 = new Date();
                plus30.setDate(plus30.getDate() + 30);
                membershipExpiresAt = toIsoDateLocal(plus30);
            }

            if (!confirm(`${name} adlı öğrenciyi deneme modundan çıkarıp "${selectedPkg}" paketiyle tam üyeliğe yükseltmek istiyor musunuz?\n\nÜyelik Bitiş Tarihi: ${formatIsoDateToTr(membershipExpiresAt)}`)) return;

            const updatePayload = {
                isTrial: false,
                trialExpiresAt: firebase.firestore.FieldValue.delete(),
                package: selectedPkg,
                mathTeacherId,
                coachId,
                membershipExpiresAt
            };
            if (paymentNote) updatePayload.paymentNote = paymentNote;

            db.collection("students").doc(id).update(updatePayload).then(() => {
                const upgradedStudent = sysStudents.find(s => s.id === id);
                if (upgradedStudent && upgradedStudent.email) {
                    const trEndDate = formatIsoDateToTr(membershipExpiresAt);
                    sendBalMathEmail({
                        toEmail: upgradedStudent.email,
                        toName: name,
                        fromName: "BalMath Akademi",
                        subject: `VIP Üyeliğin Aktif Edildi! - BalMath Akademi`,
                        message:
                            `Merhaba ${name},\n\n` +
                            `BalMath Akademi ailesine hoş geldin! Hesabın "${selectedPkg}" paketiyle tam VIP üyeliğe yükseltildi.\n\n` +
                            `Aktif Dönem Bitiş Tarihi: ${trEndDate}\n\n` +
                            `Mevcut e-posta ve şifrenle paneline giriş yaparak tüm özelliklerden sınırsız yararlanabilirsin. Başarılar dileriz!`
                    });
                }
                alert(`Tebrikler! ${name} tam üye olarak güncellendi (Bitiş: ${formatIsoDateToTr(membershipExpiresAt)}).`);
                closeEditStudentModal();
            }).catch(err => {
                console.error("VIP yükseltme hatası:", err);
                alert("Yükseltme sırasında bir hata oluştu.");
            });
        }

        function formatPhoneForWhatsApp(rawPhone) {
            if (!rawPhone) return '';
            let digits = String(rawPhone).replace(/\D/g, '');
            if (digits.startsWith('0090')) digits = digits.slice(2);
            else if (digits.startsWith('0') && digits.length === 11) digits = '90' + digits.slice(1);
            else if (digits.length === 10 && digits.startsWith('5')) digits = '90' + digits;
            return digits;
        }

        async function sendParentWhatsAppReport(studentId) {
            const student = sysStudents.find(s => s.id === studentId);
            if (!student) {
                alert("Öğrenci kaydı bulunamadı.");
                return;
            }

            // 1. Çözülen ve bekleyen soru sayıları
            let solvedCount = 0;
            try {
                const solSnap = await db.collection("solutions").where("studentId", "==", student.id).get();
                solvedCount = solSnap.size;
            } catch (e) {
                console.warn("Çözüm sayısı çekilemedi:", e);
            }

            const pendingQs = Array.isArray(sysQuestions)
                ? sysQuestions.filter(q => q.studentId === student.id && q.status === 'bekliyor').length
                : 0;

            // 2. Ödev durumu
            const studentTasks = (typeof sysTasks !== 'undefined' && Array.isArray(sysTasks))
                ? sysTasks.filter(t => t.studentId === student.id)
                : [];
            const doneTasks = studentTasks.filter(t => t.completed).length;
            const pendingTasks = studentTasks.filter(t => !t.completed).length;

            // 3. Son genel deneme neti
            const studentTrials = (typeof sysTrials !== 'undefined' && Array.isArray(sysTrials))
                ? sysTrials.filter(t => t.studentId === student.id)
                : [];
            let trialLine = "• Son Deneme: Henüz sistemde kayıtlı deneme bulunmuyor";
            if (studentTrials.length > 0) {
                const sortedTrials = [...studentTrials].sort((a, b) => (b.timestamp?.toMillis?.() || 0) - (a.timestamp?.toMillis?.() || 0));
                const latest = sortedTrials[0];
                const examTitle = latest.examName || latest.examType || 'Genel Deneme';
                trialLine = `• Son Deneme (${examTitle}): ${Number(latest.totalNet || 0).toFixed(2)} net`;
            }

            // 4. Yaklaşan ders sayısı
            const now = Date.now();
            const upcomingApts = (typeof sysAppointments !== 'undefined' && Array.isArray(sysAppointments))
                ? sysAppointments.filter(a => a.attendees && a.attendees.includes(student.id) && typeof getAppointmentTimestamp === 'function' && getAppointmentTimestamp(a) >= now).length
                : 0;

            const todayStr = new Date().toLocaleDateString('tr-TR');
            const lines = [
                `Merhaba, BalMath Akademi gelişim bilgilendirmesidir (${todayStr}).`,
                ``,
                `📌 *Öğrenci:* ${student.name}${student.grade ? ` (${student.grade})` : ''}`,
                `✅ *Tamamlanan Ödev:* ${doneTasks} (Bekleyen: ${pendingTasks})`,
                `🎥 *Çözülen Soru Videosu:* ${solvedCount}${pendingQs > 0 ? ` (Sırada: ${pendingQs})` : ''}`,
                trialLine,
                `📅 *Planlı Yaklaşan Ders:* ${upcomingApts}`,
                ``,
                `Süreçle ilgili sorularınız olursa buradan ulaşabilirsiniz. İyi günler dileriz.`
            ];

            const encodedMsg = encodeURIComponent(lines.join('\n'));
            const waPhone = formatPhoneForWhatsApp(student.parentPhone);

            if (!waPhone) {
                const openEdit = confirm(`${student.name} için kayıtlı veli telefonu bulunamadı.\n\nNumara eklemek için "Tamam"a, numarasız WhatsApp açıp kişiyi kendiniz seçmek için "İptal"e basın.`);
                if (openEdit) {
                    openEditStudentModal(student.id);
                    return;
                }
                window.open(`https://wa.me/?text=${encodedMsg}`, '_blank', 'noopener,noreferrer');
                return;
            }

            window.open(`https://wa.me/${waPhone}?text=${encodedMsg}`, '_blank', 'noopener,noreferrer');
        }


        function getAppointmentTimestamp(apt) {
            const tStr = (apt && apt.time) ? apt.time : "00:00";
            const [hh, mm] = tStr.split(':').map(n => parseInt(n, 10) || 0);

            if (apt && apt.dateISO && /^\d{4}-\d{2}-\d{2}$/.test(apt.dateISO)) {
                const [y, m, d] = apt.dateISO.split('-').map(Number);
                return new Date(y, m - 1, d, hh, mm).getTime();
            }

            const dStr = (apt && apt.date) ? apt.date : "1 Ocak";
            const parts = dStr.split(' ');
            const day = parseInt(parts[0], 10) || 1;
            const mInd = monthNames.indexOf(parts[1]) !== -1 ? monthNames.indexOf(parts[1]) : 0;
            const now = new Date();
            let year = (apt && apt.year) ? parseInt(apt.year, 10) : (parts[2] ? parseInt(parts[2], 10) : now.getFullYear());

            if (!apt?.year && !parts[2] && now.getMonth() >= 10 && mInd <= 1) {
                year = now.getFullYear() + 1;
            }
            return new Date(year, mInd, day, hh, mm).getTime();
        }

        function addAppointment(event) {
            event.preventDefault();
            const dateInput = document.getElementById('new-apt-date').value;
            const time = document.getElementById('new-apt-time').value;
            const type = document.getElementById('new-apt-type').value;

            if (!dateInput) {
                alert("Lütfen takvimden bir tarih seçin."); return;
            }

            const [yearNum, monthNum, dayNum] = dateInput.split('-').map(Number);
            const monthName = monthNames[monthNum - 1];
            const formattedDate = `${dayNum} ${monthName}`;

            let cap = 1;
            if (type.includes("Grup")) cap = 3;
            if (type.includes("Etüt")) cap = 20;

            let currentTid = "furkan_admin";
            if (loggedInTeacher) {
                currentTid = loggedInTeacher.id;
            } else if (isFounderAdmin) {
                currentTid = document.getElementById('new-apt-teacher').value || "furkan_admin";
            }

            db.collection("appointments").add({
                date: formattedDate,
                dateISO: dateInput,
                year: yearNum,
                time: time,
                type: type,
                capacity: cap,
                booked: 0,
                attendees: [],
                teacherId: currentTid
           }).then(() => {
                alert("Randevu başarıyla takvime işlendi.");
                document.getElementById('add-appointment-form').reset();
                isFormDirty = false;
            }).catch(err => {
                console.error("Randevu ekleme hatası:", err);
                alert("Randevu kaydedilirken bir hata oluştu.");
            });
        }
        
        function deleteAppointment(id) {
            if(confirm("Bu ders kontenjanını takvimden kaldırmak istiyor musunuz?")) {
                db.collection("appointments").doc(id).delete()
                    .catch(err => { console.error("Randevu silme hatası:", err); alert("Randevu silinirken bir hata oluştu."); });
            }
        }

        function changeStudentSort(val) {
            currentStudentSort = val;
            renderAdminData(); 
        }

       function renderAdminData() {
            const tbody = document.getElementById('student-table-body');
            if(tbody) {
                tbody.innerHTML = '';
                
                let visibleStudents = typeof window.getFilteredStudentsForCurrentUser === 'function' 
                    ? window.getFilteredStudentsForCurrentUser() 
                    : sysStudents;

                let sortedStudents = [...visibleStudents];
                
                sortedStudents.sort((a, b) => {
                    if (currentStudentSort === 'name-asc') return a.name.localeCompare(b.name);
                    if (currentStudentSort === 'name-desc') return b.name.localeCompare(a.name);
                    
                    let dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
                    let dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
                    
                    if (currentStudentSort === 'date-asc') return dateA - dateB;
                    return dateB - dateA; 
                });

                sortedStudents.forEach((s) => {
                    let dateStr = "Tarih Bilinmiyor";
                    if (s.createdAt) {
                        const d = new Date(s.createdAt);
                        dateStr = d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute:'2-digit' });
                    }

                    // HOCALARI TESPİT ET
                    let mathName = "Atanmadı";
                    if (s.mathTeacherId === "furkan_admin") mathName = "Furkan Hoca";
                    else if (s.mathTeacherId) {
                        let t = sysTeachers.find(x => x.id === s.mathTeacherId);
                        if (t) mathName = t.name.split(' ')[0] + " H."; 
                    }

                    let coachName = "Atanmadı";
                    if (s.coachId === "furkan_admin") coachName = "Furkan Hoca";
                    else if (s.coachId) {
                        let c = sysTeachers.find(x => x.id === s.coachId);
                        if (c) coachName = c.name.split(' ')[0] + " H.";
                    }

                    tbody.innerHTML += `
                        <tr class="hover:bg-blue-50 transition-colors border-b border-gray-100 group">
                            <td class="py-4 px-6">
                                <div class="font-bold text-gray-900">${escapeHtml(s.name)}</div>
                                <div class="text-[10px] font-extrabold text-blue-500 uppercase tracking-widest mt-1">${escapeHtml(s.grade || 'VIP')}</div>
                                <div class="text-[10px] text-gray-400 mt-2 font-medium flex items-center gap-1">
                                    <span>🗓️</span> Kayıt: ${dateStr}
                                </div>
                                <div class="mt-3 p-2 bg-white border border-gray-200 rounded-lg inline-block shadow-sm">
                                    <div class="text-[10px] font-bold text-gray-600 mb-1">📐 Mat: <span class="text-blue-600">${escapeHtml(mathName)}</span></div>
                                    <div class="text-[10px] font-bold text-gray-600">🎯 Koç: <span class="text-green-600">${escapeHtml(coachName)}</span></div>
                                </div>
                            </td>
                            <td class="py-4 px-6">
                                <div class="font-medium text-gray-800 text-sm">📧 Ö: ${escapeHtml(s.email)}</div>
                                ${s.studentPhone ? `<div class="font-bold text-gray-600 text-xs mt-1">📱 Ö: ${escapeHtml(s.studentPhone)}</div>` : ''}
                                <div class="text-xs text-gray-500 mt-3">📧 V: ${escapeHtml(s.parentEmail || 'Yok')}</div>
                                ${s.parentPhone ? `<div class="font-bold text-gray-500 text-xs mt-1">📱 V: ${escapeHtml(s.parentPhone)}</div>` : ''}
                            </td>
                            <td class="py-4 px-6">
                                <span class="bg-indigo-50 text-indigo-700 border border-indigo-200 px-3 py-1.5 rounded-lg text-xs font-bold shadow-sm block w-max mb-2">${escapeHtml(s.package || 'Belirtilmemiş')}</span>
                                ${s.isTrial && s.trialExpiresAt ? (() => {
                                    const remMs = s.trialExpiresAt - Date.now();
                                    const remDays = Math.ceil(remMs / (24 * 60 * 60 * 1000));
                                    return remDays > 0
                                        ? `<span class="bg-amber-100 text-amber-800 border border-amber-300 px-3 py-1 rounded-lg text-xs font-extrabold block w-max mb-2">⏳ Deneme: ${remDays} gün kaldı</span>`
                                        : `<span class="bg-red-100 text-red-700 border border-red-300 px-3 py-1 rounded-lg text-xs font-extrabold block w-max mb-2">⛔ Deneme Süresi Doldu</span>`;
                                })() : ''}
                                ${!s.isTrial && s.membershipExpiresAt ? (() => {
                                    const remDays = getDaysUntilIsoDate(s.membershipExpiresAt);
                                    const trDate = formatIsoDateToTr(s.membershipExpiresAt);
                                    if (remDays === null) return '';
                                    if (remDays < 0) return `<span class="bg-red-100 text-red-700 border border-red-300 px-3 py-1 rounded-lg text-xs font-extrabold block w-max mb-1.5">⛔ Üyelik Doldu (${trDate})</span>`;
                                    if (remDays === 0) return `<span class="bg-amber-100 text-amber-900 border border-amber-300 px-3 py-1 rounded-lg text-xs font-extrabold block w-max mb-1.5">⚠️ Yenileme Bugün (${trDate})</span>`;
                                    if (remDays <= 5) return `<span class="bg-amber-50 text-amber-800 border border-amber-300 px-3 py-1 rounded-lg text-xs font-extrabold block w-max mb-1.5">⚠️ Yenileme: ${remDays} gün (${trDate})</span>`;
                                    return `<span class="bg-emerald-50 text-emerald-700 border border-emerald-200 px-3 py-1 rounded-lg text-xs font-bold block w-max mb-1.5">📅 Bitiş: ${trDate} (${remDays} gün)</span>`;
                                })() : ''}
                                ${s.paymentNote ? `<div class="text-[11px] font-semibold text-gray-500 mb-1.5">💳 ${escapeHtml(s.paymentNote)}</div>` : ''}
<div class="mt-1.5 flex items-center gap-2 flex-wrap">
    <span class="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">🔒 Auth Korumalı</span>
    <button type="button" onclick="sendPasswordReset('${escapeJsStr(s.email)}')" class="text-[11px] font-bold text-blue-600 hover:text-blue-800 hover:underline cursor-pointer">Şifre Sıfırla</button>
</div>                            </td>
                           <td class="py-4 px-6 text-right">
    <div class="inline-flex flex-wrap justify-end items-center gap-1.5">
        <button type="button" onclick="sendParentWhatsAppReport('${escapeJsStr(s.id)}')" title="Veliye WhatsApp Gelişim Raporu Gönder" class="bg-emerald-50 text-emerald-700 hover:bg-emerald-600 hover:text-white font-bold text-xs px-3 py-2 rounded-lg border border-emerald-200 hover:border-emerald-600 shadow-sm transition-colors cursor-pointer">
            📲 Veli Raporu
        </button>
        <button type="button" onclick="openEditStudentModal('${escapeJsStr(s.id)}')" title="Öğrenci Bilgilerini Düzenle veya VIP'e Yükselt" class="bg-blue-50 text-blue-700 hover:bg-blue-600 hover:text-white font-bold text-xs px-3 py-2 rounded-lg border border-blue-200 hover:border-blue-600 shadow-sm transition-colors cursor-pointer">
            ✏️ Düzenle
        </button>
        <button type="button" onclick="softDeleteStudent('${escapeJsStr(s.id)}')" class="text-gray-400 hover:text-white hover:bg-red-500 font-bold text-xs px-3 py-2 rounded-lg border hover:border-red-600 shadow-sm transition-colors cursor-pointer">
            Sil
        </button>
    </div>
</td>
                        </tr>
                    `;
                });
            }
        

           // --- RANDEVU / TAKVİM DÖKÜM MOTORU ---
            const aptActive = document.getElementById('admin-appointment-list-active');
            const aptArchive = document.getElementById('admin-appointment-list-archive');
            if (aptActive && aptArchive) {
                aptActive.innerHTML = ''; aptArchive.innerHTML = '';
                let visibleAppointments = sysAppointments;
                if (loggedInTeacher) {
                    visibleAppointments = sysAppointments.filter(a => a.teacherId === loggedInTeacher.id);
                }

                const now = Date.now();
                const activeApts = visibleAppointments
                    .filter(a => getAppointmentTimestamp(a) >= now)
                    .sort((a, b) => getAppointmentTimestamp(a) - getAppointmentTimestamp(b));

                const archivedApts = visibleAppointments
                    .filter(a => getAppointmentTimestamp(a) < now)
                    .sort((a, b) => getAppointmentTimestamp(b) - getAppointmentTimestamp(a));

                const buildAptCard = (a) => {
                    const isFull = a.booked >= a.capacity;
                    let attendeesHtml = '';
                    if (a.attendees && a.attendees.length > 0) {
                        a.attendees.forEach(aid => {
                            const st = sysStudents.find(x => x.id === aid);
                            if (st) attendeesHtml += `<span class="text-xs bg-blue-50 text-blue-600 px-2 py-1 rounded-md font-bold mr-1 inline-block mb-1 border border-blue-100 shadow-sm">👤 ${escapeHtml(st.name)}</span>`;
                        });
                    } else {
                        attendeesHtml = '<span class="text-xs font-medium text-gray-400 italic">Henüz kayıt olan öğrenci yok</span>';
                    }

                    let teacherLabel = "Furkan Balli (Kurucu)";
                    if (a.teacherId && a.teacherId !== "furkan_admin") {
                        const tObj = sysTeachers.find(x => x.id === a.teacherId);
                        if (tObj) teacherLabel = tObj.name;
                    }

                    const dateLabel = a.year ? `${a.date} ${a.year}` : (a.date || '');

                    return `
                        <div class="bg-white border-l-4 ${isFull ? 'border-l-gray-400 opacity-75' : 'border-l-green-500'} rounded-xl p-4 sm:p-5 border shadow-sm mb-3">
                            <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-3 gap-3 w-full">
                                <div class="w-full sm:w-auto min-w-0 flex-1">
                                    <span class="inline-block bg-indigo-50 text-indigo-600 text-[10px] font-extrabold px-2 py-1 rounded mb-2 uppercase tracking-widest border border-indigo-100">👨‍🏫 ${escapeHtml(teacherLabel)}</span>
                                    <span class="font-extrabold text-lg sm:text-xl text-gray-900 block truncate">${escapeHtml(dateLabel)}, Saat: ${escapeHtml(a.time || '')}</span>
                                    <p class="text-xs sm:text-sm text-gray-500 mt-0.5 truncate">${escapeHtml(a.type || '')}</p>
                                </div>
                                <div class="flex items-center justify-between w-full sm:w-auto gap-3 shrink-0">
                                    <span class="text-[10px] sm:text-xs ${isFull ? 'bg-gray-100 text-gray-500' : 'bg-green-50 text-green-700'} font-extrabold border px-3 py-1.5 rounded-lg shadow-sm whitespace-nowrap">${isFull ? 'DOLU' : (a.capacity - a.booked) + ' YER KALDI'}</span>
                                    <button type="button" onclick="deleteAppointment('${escapeJsStr(a.id)}')" class="text-gray-400 hover:text-red-600 hover:bg-red-50 p-2 rounded-lg transition-colors border border-transparent hover:border-red-200 flex items-center justify-center cursor-pointer">
                                        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                                    </button>
                                </div>
                            </div>
                            <div class="bg-gray-50 rounded-lg p-3 border border-gray-100 text-sm flex flex-wrap gap-2 w-full">
                                ${attendeesHtml}
                            </div>
                        </div>
                    `;
                };

                activeApts.forEach(a => { aptActive.innerHTML += buildAptCard(a); });
                archivedApts.forEach(a => { aptArchive.innerHTML += buildAptCard(a); });

                if (aptActive.innerHTML === '') aptActive.innerHTML = '<p class="text-gray-500 text-sm py-4 text-center border-2 border-dashed rounded-xl bg-gray-50">Aktif ve gelecek randevu bulunmuyor.</p>';
                if (aptArchive.innerHTML === '') aptArchive.innerHTML = '<p class="text-gray-400 text-sm py-4 text-center border-2 border-dashed rounded-xl bg-gray-50">Henüz geçmiş ders kaydı bulunmuyor.</p>';
            }
        }
           

function renderAdminPendingQuestions() {
            const list = document.getElementById('admin-pending-qs');
            const formCard = document.getElementById('solution-form-card');
            if (!list) return;

            let visibleQuestions = sysQuestions;
            if (loggedInTeacher) {
                const myStudentIds = (typeof window.getFilteredStudentsForCurrentUser === 'function' ? window.getFilteredStudentsForCurrentUser() : sysStudents).map(s => s.id);
                visibleQuestions = sysQuestions.filter(q => myStudentIds.includes(q.studentId));
            }

            const pending = visibleQuestions.filter(q => q.status === 'bekliyor');

            const qBadge = document.getElementById('admin-q-badge');
            if (qBadge) {
                if (pending.length > 0) {
                    qBadge.innerText = pending.length;
                    qBadge.classList.remove('hidden');
                } else {
                    qBadge.classList.add('hidden');
                }
            }

            if (pending.length === 0) {
                list.innerHTML = '<div class="border border-gray-200 p-4 rounded-xl bg-white text-sm font-medium text-gray-500 text-center">Şu an havuzda bekleyen bir soru bulunmuyor. Yeni bir soru gelene kadar çözüm ekranı gizlidir.</div>';
                if (formCard) formCard.classList.add('hidden');
                return;
            } else {
                if (formCard) formCard.classList.remove('hidden');
            }

            let html = '';
            pending.forEach(q => {
                const dateStr = q.timestamp ? new Date(q.timestamp.toDate()).toLocaleString('tr-TR') : 'Yeni';
                const qNumBadge = q.questionNumber ? `Soru ${q.questionNumber}` : 'Sıradaki Soru';

                html += `
                    <div class="border border-gray-200 p-4 rounded-xl flex items-start gap-4 bg-white shadow-sm hover:shadow-md transition-shadow mb-3">
                        <div class="w-24 h-24 bg-gray-100 rounded-lg border border-gray-200 overflow-hidden flex-shrink-0 cursor-zoom-in" onclick="openImageModal('${escapeJsStr(q.imageUrl)}')">
                            <img src="${q.imageUrl}" class="w-full h-full object-cover hover:opacity-80 transition-opacity">
                        </div>
                        <div class="flex-grow">
                            <div class="flex justify-between items-start">
                                <h4 class="font-extrabold text-[#1A365D] text-lg">${escapeHtml(q.studentName)}</h4>
                                <span class="text-[10px] font-bold text-gray-400">${dateStr}</span>
                            </div>
                            <span class="bg-gray-800 text-white text-xs font-bold px-2.5 py-1 rounded-md shadow-sm inline-block my-1">${qNumBadge}</span>
                            ${q.note ? `<p class="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3 py-1.5 mt-2"><strong>Öğrenci Notu:</strong> ${escapeHtml(q.note)}</p>` : ''}
                            <div class="mt-3">
                                <button type="button" onclick="fillSolutionForm('${escapeJsStr(q.studentId)}', '${escapeJsStr(q.id)}', '${escapeJsStr(qNumBadge)}', '${escapeJsStr(q.studentName)}')" class="text-xs bg-blue-50 text-blue-600 border border-blue-200 px-4 py-2 rounded-lg font-bold hover:bg-blue-600 hover:text-white transition-colors">
                                    Bunu Çöz
                                </button>
                            </div>
                        </div>
                    </div>
                `;
            });
            list.innerHTML = html;
        }


function fillSolutionForm(studentId, questionId, questionTitle, studentName) {
            document.getElementById('solution-target-student-id').value = studentId; 
            document.getElementById('solution-pending-q-id').value = questionId; 
            
            const numMatch = questionTitle ? questionTitle.match(/\d+/) : null;
            window.activeSolvingQuestionNumber = numMatch ? parseInt(numMatch[0]) : 1;

            const subjectInput = document.getElementById('solution-subject');
            if(subjectInput) subjectInput.value = ''; 
            
            const badgeBox = document.getElementById('active-solving-badge');
            const badgeText = document.getElementById('badge-question-title');
            if(badgeBox && badgeText) {
                // Öğrenci adını ve soru numarasını birlikte yazdırıyoruz (Örn: Ahmet K. - Soru 2)
                const fullBadgeText = studentName ? `${studentName} - ${questionTitle}` : (questionTitle || 'Soru');
                badgeText.innerText = fullBadgeText;
                badgeBox.classList.remove('hidden');
            }
            
            // Havuz kartını görünür yap
            const formCard = document.getElementById('solution-form-card');
            if(formCard) formCard.classList.remove('hidden');

            document.getElementById('btn-cancel-solution').classList.remove('hidden');
            if(subjectInput) subjectInput.focus();
            
            const formElement = document.getElementById('add-solution-form');
            if(formElement) {
                const y = formElement.getBoundingClientRect().top + window.scrollY - 100;
                window.scrollTo({ top: y, behavior: 'smooth' });
            }
        }
        // Çözüm yüklemeyi iptal edip formu sıfırlayan motor
        function cancelPendingSolution() {
            const form = document.getElementById('add-solution-form');
            if(form) form.reset();
            
            document.getElementById('solution-pending-q-id').value = "";
            window.activeSolvingQuestionNumber = null;
            
            const badgeBox = document.getElementById('active-solving-badge');
            if(badgeBox) badgeBox.classList.add('hidden');
            
            document.getElementById('btn-cancel-solution').classList.add('hidden');
            
            const btn = document.getElementById('btn-submit-solution');
            if(btn) {
                btn.disabled = false;
                btn.innerText = "Çözümü Sisteme Gönder";
            }
        }



        function addSolution(event) {
            event.preventDefault();
            
            const studentId = document.getElementById('solution-target-student-id').value;
            const pendingQId = document.getElementById('solution-pending-q-id').value; 
            const userSubject = document.getElementById('solution-subject').value.trim(); 
            const difficulty = document.getElementById('solution-difficulty').value; 
            let link = document.getElementById('solution-link').value.trim();

            if (!studentId) {
                alert("Lütfen bir öğrenci seçin."); return;
            }
            if (!pendingQId) {
                alert("Lütfen önce listeden 'Bunu Çöz' butonuna tıklayarak bir soru seçin."); return;
            }

            const student = sysStudents.find(s => s.id === studentId);
            const studentName = student ? student.name : "Bilinmeyen Öğrenci";
            const targetNum = window.activeSolvingQuestionNumber || 1;
            
            // Tıklamayı kilitliyoruz ki çift kayıt atmasın
            const btn = document.getElementById('btn-submit-solution');
            btn.disabled = true;
            btn.innerText = "İşleniyor...";

            // 1. Tıklanan spesifik soruyu bul ve orijinal saatini al
            db.collection("questions").doc(pendingQId).get().then(docSnap => {
                let questionImageUrl = "";
                let origClientTs = Date.now(); 
                let origTs = firebase.firestore.FieldValue.serverTimestamp();

                if (docSnap && docSnap.exists) {
                    const data = docSnap.data();
                    questionImageUrl = data.imageUrl || "";
                    if(data.clientTimestamp) origClientTs = data.clientTimestamp;
                    if(data.timestamp) origTs = data.timestamp;
                }

                // 2. Bekleyen soruyu KESİN OLARAK SİL
                let deletePromise = db.collection("questions").doc(pendingQId).delete();

                // 3. Yeni çözümü arşive kaydet (Orijinal saatini koruyarak)
                let addPromise = db.collection("solutions").add({
                    studentId: studentId, 
                    studentName: studentName, 
                    subject: userSubject, 
                    difficulty: difficulty, 
                    link: link, 
                    imageUrl: questionImageUrl, 
                    questionNumber: targetNum, 
                    clientTimestamp: origClientTs, 
                    timestamp: origTs, 
                    isUnderstood: false 
                });

                return Promise.all([deletePromise, addPromise]);
            })
            .then(() => {
                // 4. Çözüm listeye geçti, havuzdan eksildi! DOMİNO MOTORUNU ÇALIŞTIR!
                if(typeof runDominoEngine === 'function') {
                    return runDominoEngine(studentId);
                }
            })
           .then(() => {
                // ÖĞRENCİYE VE (VARSA) VELİYE AYRI AYRI GÜVENLİ E-POSTA BİLDİRİMİ
                const isSilent = document.getElementById('silent-upload-sol') && document.getElementById('silent-upload-sol').checked;

                if (!isSilent && student) {
                    const topicText = userSubject ? userSubject : `Soru ${targetNum}`;
                    const diffText = difficulty ? ` (${difficulty})` : "";

                    const studentMsg =
                        `Merhaba ${student.name},\n\n` +
                        `Gönderdiğin "${topicText}"${diffText} sorunun video çözümü hocan tarafından panele yüklendi!\n\n` +
                        `Öğrenci paneline giriş yapıp "Yeni Gelen Çözümler" sekmesinden hemen izleyebilirsin:\n${SITE_URL}\n\n` +
                        `İyi çalışmalar,\nBalMath Akademi`;

                    if (student.email) {
                        sendBalMathEmail({
                            toEmail: student.email,
                            toName: student.name,
                            fromName: "BalMath Akademi",
                            subject: `Sorunun Çözüldü: ${topicText}`,
                            message: studentMsg
                        });
                    }

                    const pEmail = (student.parentEmail || "").trim().toLowerCase();
                    const sEmail = (student.email || "").trim().toLowerCase();
                    if (pEmail && pEmail !== sEmail) {
                        sendBalMathEmail({
                            toEmail: pEmail,
                            toName: `${student.name} Velisi`,
                            fromName: "BalMath Akademi",
                            subject: `${student.name} - Yeni Soru Çözümü Yüklendi`,
                            message:
                                `Merhaba,\n\n` +
                                `${student.name} adlı öğrencimizin gönderdiği "${topicText}"${diffText} sorusunun video çözümü sisteme yüklendi. Öğrencimiz panelindeki "Yeni Gelen Çözümler" sekmesinden izleyebilir.\n\n` +
                                `BalMath Akademi`
                        });
                    }
                }

                alert("Çözüm başarıyla eklendi, bekleyenlerden silindi ve arşive işlendi.");
                
                try {
                    const form = document.getElementById('add-solution-form');
                    if(form) form.reset();
                    document.getElementById('solution-pending-q-id').value = "";
                    window.activeSolvingQuestionNumber = null;
                    const badgeBox = document.getElementById('active-solving-badge');
                    if(badgeBox) badgeBox.classList.add('hidden');
                } catch(e) {}
                
                btn.disabled = false;
                btn.innerText = "Çözümü Sisteme Gönder";
            })
            .catch(error => {
                console.error("Firebase Hatası:", error);
                alert("İşlem sırasında hata oluştu.");
                btn.disabled = false;
                btn.innerText = "Çözümü Sisteme Gönder";
            });
        }



      
// ==========================================        // GİRİŞ, FİREBASE AUTH VE PANEL GEÇİŞLERİ       // ==========================================
       function navigateTo(sectionId) {
       const waBtn = document.getElementById('floating-wa-btn');
            if (waBtn) {
                if (sectionId === 'student-panel' || sectionId === 'admin-panel') {
                    waBtn.classList.add('hidden');
                } else {
                    waBtn.classList.remove('hidden');
                }
            }
            document.querySelectorAll('.page-section').forEach(sec => sec.classList.add('hidden'));
            const targetSec = document.getElementById(sectionId);
            if (targetSec) targetSec.classList.remove('hidden');
            window.scrollTo({ top: 0, behavior: 'smooth' });

            document.querySelectorAll('.nav-link').forEach(link => {
                link.classList.remove('text-blue-600', 'font-semibold');
                link.classList.add('text-gray-600', 'font-medium');
            });
            const activeLink = document.getElementById('nav-' + sectionId);
            if (activeLink) {
                activeLink.classList.remove('text-gray-600', 'font-medium');
                activeLink.classList.add('text-blue-600', 'font-semibold');
            }

            document.querySelectorAll('.mobile-nav-link').forEach(link => {
                link.classList.remove('text-[#1A365D]', 'bg-blue-50', 'font-bold');
                link.classList.add('text-gray-700', 'font-medium');
            });
            const activeMobLink = document.getElementById('mob-nav-' + sectionId);
            if (activeMobLink) {
                activeMobLink.classList.remove('text-gray-700', 'font-medium');
                activeMobLink.classList.add('text-[#1A365D]', 'bg-blue-50', 'font-bold');
            }
        }

       
        // ŞİFRE DEĞİŞTİRME ONAYI (FIREBASE AUTH DOĞRULAMALI)
async function completeFirstLogin() {
    const newPassInput = document.getElementById('new-password');
    const newPassConfirmInput = document.getElementById('new-password-confirm');
    const newPass = newPassInput.value.trim();
    const newPassConfirm = newPassConfirmInput.value.trim();

    if (newPass.length < 6) {
        alert("Güvenlik nedeniyle şifreniz en az 6 karakter olmalıdır.");
        return;
    }

    if (newPass !== newPassConfirm) {
        alert("Girdiğiniz şifreler birbiriyle eşleşmiyor. Lütfen kontrol edip tekrar deneyin.");
        return;
    }

    const currentUser = auth.currentUser;
    if (!currentUser) {
        alert("Oturum bilgisi doğrulanamadı. Lütfen sayfayı yenileyip tekrar giriş yapın.");
        return;
    }

    try {
        // Şifreyi doğrudan Firebase Authentication üzerinde güncelle
        await currentUser.updatePassword(newPass);

        // Eğer giriş yapan kişi bir ÖĞRENCİ ise
        if (loggedInStudent) {
            const sessionToken = Math.random().toString(36).substring(2);
            sessionStorage.setItem("balmath_session_token", sessionToken);

            await db.collection("students").doc(loggedInStudent.id).update({
                isFirstLogin: false,
                sessionToken: sessionToken
            });

            loggedInStudent.isFirstLogin = false;
            loggedInStudent.sessionToken = sessionToken;

            newPassInput.value = "";
            newPassConfirmInput.value = "";
            document.getElementById('first-login-modal').classList.add('hidden');

            startAuthenticatedListeners('student', loggedInStudent.id);
            finalizeStudentLoginVisuals();
        }
        // Eğer giriş yapan kişi bir ÖĞRETMEN ise
        else if (loggedInTeacher) {
            await db.collection("teachers").doc(loggedInTeacher.id).update({
                isFirstLogin: false
            });

            loggedInTeacher.isFirstLogin = false;

            newPassInput.value = "";
            newPassConfirmInput.value = "";
            document.getElementById('first-login-modal').classList.add('hidden');

            sessionStorage.setItem("balmath_teacher", loggedInTeacher.id);
            startAuthenticatedListeners('teacher');
            finalizeAdminLoginVisuals();
        }
    } catch (err) {
        console.error("İlk giriş şifre güncelleme hatası:", err);
        if (err.code === 'auth/weak-password') {
            alert("Seçtiğiniz şifre çok zayıf. Lütfen en az 6 karakterli daha güçlü bir şifre belirleyin.");
        } else if (err.code === 'auth/requires-recent-login') {
            alert("Güvenlik süresi doldu. Lütfen tekrar giriş yapıp şifrenizi yenileyin.");
            await auth.signOut();
            location.reload();
        } else {
            alert("Şifre güncellenirken bir hata oluştu. Lütfen tekrar deneyin.");
        }
    }
}

      async function forgotPassword() {
    const rawEmail = document.getElementById('login-username').value.trim();
    const email = rawEmail.toLowerCase();

    if (!email) {
        alert("Lütfen önce sisteme kayıtlı e-posta adresinizi giriş kutusuna yazın, ardından 'Şifremi Unuttum' yazısına tıklayın.");
        return;
    }

    try {
        await auth.sendPasswordResetEmail(email);
        alert("Bu e-posta adresi sistemde kayıtlıysa şifre sıfırlama bağlantısı gönderildi. Lütfen gelen kutunuzu ve Spam/Gereksiz klasörünü kontrol edin.");
    } catch (err) {
        console.error("Şifre sıfırlama hatası:", err);
        if (err.code === 'auth/invalid-email') {
            alert("Lütfen geçerli bir e-posta adresi yazın.");
        } else if (err.code === 'auth/user-not-found') {
            alert("Sistemde bu e-posta adresiyle kayıtlı bir hesap bulunamadı.");
        } else if (err.code === 'auth/too-many-requests') {
            alert("Çok fazla sıfırlama isteği gönderildi. Lütfen birkaç dakika bekleyip tekrar deneyin.");
        } else {
            alert("Bağlantı hatası oluştu. Lütfen tekrar deneyin.");
        }
    }
}


        function finalizeStudentLoginVisuals() {
            sessionStorage.setItem("balmath_user", loggedInStudent.id);

            document.getElementById('nav-login-btn').classList.add('hidden');
            document.getElementById('menu-student-btn').classList.remove('hidden');
            document.getElementById('mobile-login-btn')?.classList.add('hidden');
            document.getElementById('mobile-admin-btn')?.classList.add('hidden');
            document.getElementById('mobile-student-btn')?.classList.remove('hidden');

            const safeWmName = escapeHtml(loggedInStudent.name);
            const safeWmEmail = escapeHtml(loggedInStudent.email);
            document.getElementById('watermark').innerHTML = `<span>${safeWmName}</span><span>${safeWmEmail}</span><span>${safeWmName}</span><span>${safeWmEmail}</span><span>${safeWmName}</span>`;
            document.getElementById('student-name-display').innerText = loggedInStudent.name;
            document.getElementById('student-grade-display').innerText = loggedInStudent.grade || '';
            document.getElementById('student-package-display').innerText = loggedInStudent.package;
            document.getElementById('student-avatar').innerText = loggedInStudent.name.trim().charAt(0).toUpperCase();

            updateStudentTrialBanner();

            renderStudentChatTargets(); // Açılır menüyü pakete göre yükler

            // PAKETE GÖRE SEKME GİZLEME/GÖSTERME
            const pkg = loggedInStudent.package || "";
            const tabUpload = document.getElementById('tab-btn-panel-upload');
            const tabNewSolutions = document.getElementById('tab-btn-panel-new-solutions');
            const tabSolutions = document.getElementById('tab-btn-panel-solutions');
            const tabLive = document.getElementById('tab-btn-panel-live');
            const tabLibrary = document.getElementById('tab-btn-panel-library');
            const tabChat = document.getElementById('tab-btn-panel-chat');
            const tabTrials = document.getElementById('tab-btn-panel-trials');
            const tabBranchTrials = document.getElementById('tab-btn-panel-branch-trials');

            // Önce hepsini görünür yap (Sıfırlama)
            if (tabUpload) tabUpload.style.display = 'flex';
            if (tabNewSolutions) tabNewSolutions.style.display = 'flex';
            if (tabSolutions) tabSolutions.style.display = 'flex';
            if (tabLive) tabLive.style.display = 'flex';
            if (tabLibrary) tabLibrary.style.display = 'flex';
            if (tabChat) tabChat.style.display = 'flex';
            if (tabTrials) tabTrials.style.display = 'flex';
            if (tabBranchTrials) tabBranchTrials.style.display = 'flex';

            if (pkg.includes("Sadece Matematik")) {
                // Sadece Matematik ise KOÇLUK sekmelerini gizle
                if (tabLibrary) tabLibrary.style.display = 'none';
                if (tabTrials) tabTrials.style.display = 'none';
                if (tabBranchTrials) tabBranchTrials.style.display = 'none';
            } else if (pkg.includes("Sadece Eğitim Koçluğu")) {
                // Sadece Koçluk ise MATEMATİK sekmelerini gizle
                if (tabUpload) tabUpload.style.display = 'none';
                if (tabNewSolutions) tabNewSolutions.style.display = 'none';
                if (tabSolutions) tabSolutions.style.display = 'none';
                
            }
            // Full VIP ise hepsi açık kalır

            if (studentSolutionsUnsubscribe) { studentSolutionsUnsubscribe(); }
            studentSolutionsUnsubscribe = db.collection("solutions")
                .where("studentId", "==", loggedInStudent.id)
                .onSnapshot(snap => {
                    sysStudentSolutions = [];
                    snap.forEach(doc => sysStudentSolutions.push({ id: doc.id, ...doc.data() }));

                    sysStudentSolutions.sort((a, b) => {
                        const timeA = a.timestamp ? a.timestamp.toMillis() : 0;
                        const timeB = b.timestamp ? b.timestamp.toMillis() : 0;
                        return timeB - timeA;
                    });

                    renderStudentSolutionsList();
                });

            renderStudentDashboard();
            if (typeof loadFocusDailyStats === 'function') loadFocusDailyStats();
            if (typeof renderStudentPendingQuestions === 'function') renderStudentPendingQuestions();
            renderStudentChatWindow();
            if (typeof window.renderStudentTasks === 'function') window.renderStudentTasks();

            navigateTo('student-panel');
            switchPanelTab('panel-dashboard');
        }


       // --- KUSURSUZ GÖRSEL BÜYÜTME (ZOOM) MOTORU ---
     window.openImageModal = function(url) {
         const modal = document.getElementById('image-zoom-modal');
         const img = document.getElementById('zoomed-image');

         if(!modal || !img) return;

         img.src = url;
         modal.style.display = 'flex';
         document.body.style.overflow = 'hidden';

         setTimeout(() => {
             modal.style.opacity = '1';
             img.style.transform = 'scale(1)';
         }, 10);
     };

     window.closeImageModal = function() {
         const modal = document.getElementById('image-zoom-modal');
         const img = document.getElementById('zoomed-image');

         if(!modal || !img) return;

         modal.style.opacity = '0';
         img.style.transform = 'scale(0.9)';

         setTimeout(() => {
             modal.style.display = 'none';
        img.removeAttribute('src');
        document.body.style.overflow = '';
         }, 300);
     };

     // Eski fonksiyon çağrılarından hata almamak için güvenli köprü (Alias)
     window.openImageZoom = function(url) {
         window.openImageModal(url);
     };


     function openSmartSolutionsTab() {
            const hasNew = Array.isArray(sysStudentSolutions) && sysStudentSolutions.some(sol => !sol.isUnderstood);
            const hasPending = loggedInStudent && Array.isArray(sysQuestions) && sysQuestions.some(q => q.studentId === loggedInStudent.id && q.status === 'bekliyor');
            switchPanelTab((hasNew || hasPending) ? 'panel-new-solutions' : 'panel-solutions');
        }


     function updateStudentDashboardStats() {
            if (!loggedInStudent) return;

            const pkg = loggedInStudent.package || "";
            const isMathOnly = pkg.includes("Sadece Matematik");
            const isCoachOnly = pkg.includes("Sadece Eğitim Koçluğu");

            // Paketlere göre kart ve kısayol görünürlüğü
            const cardSol = document.getElementById('dash-card-solutions');
            const cardTrials = document.getElementById('dash-card-trials');
            const statsGrid = document.getElementById('dash-stats-grid');
            const qUpload = document.getElementById('quick-btn-upload');
            const qTrials = document.getElementById('quick-btn-trials');
            const qLibrary = document.getElementById('quick-btn-library');

            if (cardSol) cardSol.classList.toggle('hidden', isCoachOnly);
            if (cardTrials) cardTrials.classList.toggle('hidden', isMathOnly);
            if (qUpload) qUpload.classList.toggle('hidden', isCoachOnly);
            if (qTrials) qTrials.classList.toggle('hidden', isMathOnly);
            if (qLibrary) qLibrary.classList.toggle('hidden', isMathOnly);

            if (statsGrid) {
                statsGrid.className = (isMathOnly || isCoachOnly)
                    ? 'grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6'
                    : 'grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6';
            }

            // 1. Çözülen & Bekleyen Soru
            const solvedCount = Array.isArray(sysStudentSolutions) ? sysStudentSolutions.length : 0;
            const pendingCount = Array.isArray(sysQuestions)
                ? sysQuestions.filter(q => q.studentId === loggedInStudent.id && q.status === 'bekliyor').length
                : 0;
            const solEl = document.getElementById('dash-stat-solutions');
            const penEl = document.getElementById('dash-stat-pending-q');
            if (solEl) solEl.innerText = solvedCount;
            if (penEl) penEl.innerText = `${pendingCount} soru sırada`;

            // 2. Bekleyen & Tamamlanan Ödev
            const myTasks = (typeof sysTasks !== 'undefined' && Array.isArray(sysTasks))
                ? sysTasks.filter(t => t.studentId === loggedInStudent.id)
                : [];
            const pendingTasks = myTasks.filter(t => !t.completed).length;
            const doneTasks = myTasks.filter(t => t.completed).length;
            const tasksEl = document.getElementById('dash-stat-tasks');
            const doneEl = document.getElementById('dash-stat-tasks-done');
            if (tasksEl) tasksEl.innerText = pendingTasks;
            if (doneEl) doneEl.innerText = `${doneTasks} görev tamamlandı`;

            // 3. Son Genel Deneme Neti
            const myTrials = (typeof sysTrials !== 'undefined' && Array.isArray(sysTrials))
                ? sysTrials.filter(t => t.studentId === loggedInStudent.id)
                : [];
            const netEl = document.getElementById('dash-stat-last-net');
            const examEl = document.getElementById('dash-stat-last-exam');
            if (myTrials.length > 0) {
                const sorted = [...myTrials].sort((a, b) => (b.timestamp?.toMillis?.() || 0) - (a.timestamp?.toMillis?.() || 0));
                const latest = sorted[0];
                if (netEl) netEl.innerText = `${Number(latest.totalNet || 0).toFixed(2)}`;
                if (examEl) examEl.innerText = latest.examName || latest.examType || 'Son deneme';
            } else {
                if (netEl) netEl.innerText = '—';
                if (examEl) examEl.innerText = 'İlk denemeni gir';
            }

            // 4. Yaklaşan Ders Sayısı
            const now = Date.now();
            const upcomingCount = Array.isArray(sysAppointments)
                ? sysAppointments.filter(a => a.attendees && a.attendees.includes(loggedInStudent.id) && getAppointmentTimestamp(a) >= now).length
                : 0;
            const aptsEl = document.getElementById('dash-stat-apts');
            if (aptsEl) aptsEl.innerText = upcomingCount;
        }

function renderStudentDashboard() {
            if (!loggedInStudent) return;

            const aptContainer = document.getElementById('student-upcoming-appointments');
            if (aptContainer) {
                const myApts = sysAppointments
                    .filter(a => a.attendees && a.attendees.includes(loggedInStudent.id))
                    .sort((a, b) => getAppointmentTimestamp(a) - getAppointmentTimestamp(b));

                let upcomingHtml = '';
                const now = Date.now();

                myApts.forEach(apt => {
                    const aptTime = getAppointmentTimestamp(apt);
                    const dateLabel = apt.year ? `${apt.date} ${apt.year}` : (apt.date || '');
                    if (aptTime >= now) {
                        upcomingHtml += `
                            <div class="bg-blue-50 border border-blue-200 rounded-xl p-5 flex items-center justify-between shadow-sm">
                                <div><span class="block text-xs font-extrabold text-blue-500 uppercase">${apt.type || 'Randevu'}</span><span class="font-extrabold text-[#1A365D] text-lg">${dateLabel}, ${apt.time || ''}</span></div>
                            </div>
                        `;
                    }
                });

                if (upcomingHtml === '') {
                    upcomingHtml = `<div class="col-span-1 sm:col-span-2 border-2 border-dashed border-gray-200 rounded-xl py-6 px-4 bg-gray-50 text-center text-sm font-medium text-gray-500">Şu an yaklaşan bir randevunuz bulunmuyor.</div>`;
                }

                aptContainer.innerHTML = upcomingHtml;
            }
            updateStudentDashboardStats();

            startVIPCountdown();
        }

        function askAboutSolution(subject) {
            const selectEl = document.getElementById('student-chat-target-select');
            let targetId = (loggedInStudent && loggedInStudent.mathTeacherId) ? loggedInStudent.mathTeacherId : 'furkan_admin';

            if (selectEl) {
                const hasOption = Array.from(selectEl.options).some(opt => opt.value === targetId);
                if (!hasOption) targetId = 'furkan_admin';
                selectEl.value = targetId;
            }

            selectStudentChatTarget(targetId);

            let greeting = 'Hocam';
            if (targetId === 'furkan_admin') {
                greeting = 'Furkan Hocam';
            } else {
                const tObj = sysTeachers.find(t => t.id === targetId);
                if (tObj && tObj.name) greeting = `${tObj.name.split(' ')[0]} Hocam`;
            }

            const cleanSubject = (subject || '').trim();
            const chatInput = document.getElementById('student-chat-input');
            if (chatInput) {
                chatInput.value = cleanSubject
                    ? `${greeting}, "${cleanSubject}" çözüm videosunun şu kısmını anlamadım: `
                    : `${greeting}, çözüm videosunun şu kısmını anlamadım: `;
            }

            switchPanelTab('panel-chat');
            if (chatInput) {
                chatInput.focus();
                isFormDirty = true;
            }
        }

let onlyReviewSolutions = false;

        function toggleReviewFilter() {
            onlyReviewSolutions = !onlyReviewSolutions;
            const btn = document.getElementById('sol-fav-filter-btn');
            const countBadge = document.getElementById('sol-fav-count');
            if (btn) {
                if (onlyReviewSolutions) {
                    btn.classList.remove('bg-gray-50', 'border-gray-200', 'text-gray-700');
                    btn.classList.add('bg-amber-100', 'border-amber-400', 'text-amber-900', 'shadow-sm');
                    if (countBadge) {
                        countBadge.classList.remove('bg-gray-200', 'text-gray-700');
                        countBadge.classList.add('bg-amber-500', 'text-white');
                    }
                } else {
                    btn.classList.remove('bg-amber-100', 'border-amber-400', 'text-amber-900', 'shadow-sm');
                    btn.classList.add('bg-gray-50', 'border-gray-200', 'text-gray-700');
                    if (countBadge) {
                        countBadge.classList.remove('bg-amber-500', 'text-white');
                        countBadge.classList.add('bg-gray-200', 'text-gray-700');
                    }
                }
            }
            renderStudentSolutionsList();
        }

        function resetSolutionFilters() {
            const searchEl = document.getElementById('sol-search-input');
            const diffEl = document.getElementById('sol-diff-filter');
            if (searchEl) searchEl.value = '';
            if (diffEl) diffEl.value = 'all';
            if (onlyReviewSolutions) {
                toggleReviewFilter();
            } else {
                renderStudentSolutionsList();
            }
        }

        function toggleSolutionReview(solId, currentStatus) {
            const nextStatus = !currentStatus;
            db.collection("solutions").doc(solId).update({
                isReview: nextStatus
            }).then(() => {
                if (Array.isArray(sysStudentSolutions)) {
                    const target = sysStudentSolutions.find(s => s.id === solId);
                    if (target) target.isReview = nextStatus;
                }
                renderStudentSolutionsList();
            }).catch(err => {
                console.error("Tekrar listesi güncelleme hatası:", err);
                alert("İşlem sırasında bir hata oluştu.");
            });
        }

        function renderStudentSolutionsList() {
            const newContainer = document.getElementById('student-new-solutions-list');
            const archiveContainer = document.getElementById('student-questions-list');

            if (typeof updateStudentSolutionBadge === 'function') updateStudentSolutionBadge();

            const favCountEl = document.getElementById('sol-fav-count');
            if (favCountEl) {
                favCountEl.innerText = sysStudentSolutions.filter(sol => sol.isReview).length;
            }

            if (typeof updateStudentDashboardStats === 'function') updateStudentDashboardStats();
            if (typeof updateStudentTrialBanner === 'function') updateStudentTrialBanner();

            const getDiffBadge = (difficulty, pulseVip) => {
                if (!difficulty) return '';
                if (difficulty === 'Kolay') return '<span class="bg-green-100 text-green-700 text-[10px] font-extrabold px-2 py-1 rounded ml-2 uppercase tracking-widest border border-green-200">🟢 Kolay</span>';
                if (difficulty === 'Orta') return '<span class="bg-yellow-100 text-yellow-700 text-[10px] font-extrabold px-2 py-1 rounded ml-2 uppercase tracking-widest border border-yellow-200">🟡 Orta</span>';
                if (difficulty === 'ÖSYM Tarzı') return '<span class="bg-purple-100 text-purple-700 text-[10px] font-extrabold px-2 py-1 rounded ml-2 uppercase tracking-widest border border-purple-200 shadow-sm">🟣 ÖSYM Tarzı</span>';
                if (difficulty === 'VIP Zor') return `<span class="bg-red-100 text-red-700 text-[10px] font-extrabold px-2 py-1 rounded ml-2 uppercase tracking-widest border border-red-200 shadow-sm ${pulseVip ? 'animate-pulse' : ''}">🔴 VIP Zor</span>`;
                return '';
            };

            const getDisplaySubject = (sol) => (sol.subject && sol.subject.trim() !== '')
                ? sol.subject.trim()
                : (sol.questionNumber ? `Soru ${sol.questionNumber}` : 'Soru Çözümü');

            // 1. SEKME: YENİ GELEN ÇÖZÜMLER (HENÜZ ANLAŞILMAYANLAR)
            if (newContainer) {
                const activeSolutions = sysStudentSolutions.filter(sol => !sol.isUnderstood);
                if (activeSolutions.length === 0) {
                    newContainer.innerHTML = `
                        <div class="border-2 border-dashed border-gray-200 p-8 text-center rounded-2xl bg-gray-50/70">
                            <p class="font-bold text-gray-700 text-base mb-1">Şu an incelemeni bekleyen yeni bir çözüm yok</p>
                            <p class="text-xs text-gray-500 max-w-md mx-auto">Gönderdiğin sorular çözüldüğünde videoları burada görünecek. Geçmiş çözümlerine <strong>Çözülen Sorular</strong> sekmesinden ulaşabilirsin.</p>
                        </div>`;
                } else {
                    let newHtml = '';
                    activeSolutions.forEach(sol => {
                        let embedLink = sol.link || '';
                        let ytMatch = embedLink.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|shorts\/|watch\?v=|watch\?.+&v=))([\w-]{11})/);
                        if (ytMatch && ytMatch[1]) embedLink = "https://www.youtube.com/embed/" + ytMatch[1] + "?rel=0";

                        const displaySubject = getDisplaySubject(sol);
                        const diffBadge = getDiffBadge(sol.difficulty, true);
                        const isRev = Boolean(sol.isReview);
                        const reviewBtnClass = isRev
                            ? 'bg-amber-100 text-amber-800 border-amber-300 hover:bg-amber-200'
                            : 'bg-white text-gray-600 border-gray-200 hover:bg-amber-50 hover:text-amber-700 hover:border-amber-200';
                        const reviewBtnLabel = isRev ? '⭐ Tekrar Listesinde' : '☆ Tekrar Et';

                        newHtml += `
                            <div class="border-2 ${isRev ? 'border-amber-300' : 'border-blue-100'} rounded-2xl overflow-hidden bg-white shadow-sm no-print">
                                <div class="p-5 bg-blue-50/50 border-b border-blue-100 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                                    <div class="flex items-center gap-4">
                                        ${sol.imageUrl ? `<img src="${sol.imageUrl}" onclick="openImageModal('${escapeJsStr(sol.imageUrl)}')" alt="Soru Resmi" class="w-12 h-12 sm:w-16 sm:h-16 object-cover rounded-xl cursor-zoom-in border-2 border-blue-200 hover:scale-105 transition-all shadow-sm flex-shrink-0" title="Resmi Büyütmek İçin Tıkla">` : `<div class="w-12 h-12 sm:w-16 sm:h-16 bg-blue-50 rounded-xl flex items-center justify-center text-blue-300 border-2 border-blue-100 flex-shrink-0 text-2xl" title="Görsel Yok">🖼️</div>`}
                                        <div>
                                            <h4 class="font-bold text-gray-900 flex items-center flex-wrap gap-1">${escapeHtml(displaySubject)} ${diffBadge}</h4>
                                        </div>
                                    </div>
                                    <div class="flex flex-wrap gap-2 mt-3 sm:mt-0">
                                        <button type="button" onclick="toggleSolutionReview('${escapeJsStr(sol.id)}', ${isRev})" class="text-xs font-bold px-3.5 py-2 rounded-lg transition-colors shadow-sm border cursor-pointer ${reviewBtnClass}">
                                            ${reviewBtnLabel}
                                        </button>
                                        <button type="button" onclick="askAboutSolution('${escapeJsStr(displaySubject)}')" class="text-xs bg-indigo-100 text-indigo-700 font-bold px-4 py-2 rounded-lg hover:bg-indigo-200 transition-colors shadow-sm border border-indigo-200 cursor-pointer">
                                            Anlamadım (Hocaya Sor)
                                        </button>
                                        <button type="button" onclick="studentDeleteSolution('${escapeJsStr(sol.id)}')" class="text-xs bg-green-500 text-white font-bold px-4 py-2 rounded-lg hover:bg-green-600 transition-colors shadow-sm cursor-pointer">
                                            ✓ Tamamen Anladım
                                        </button>
                                    </div>
                                </div>
                                <div class="video-container">
                                    <iframe src="${embedLink}" frameborder="0" allowfullscreen></iframe>
                                </div>
                            </div>`;
                    });
                    newContainer.innerHTML = newHtml;
                }
            }

            // 2. SEKME: ÇÖZÜLEN SORULAR (ARŞİV + FİLTRELER + TEKRAR LİSTEM)
            if (archiveContainer) {
                const searchQuery = (document.getElementById('sol-search-input')?.value || '').trim().toLocaleLowerCase('tr-TR');
                const diffFilter = document.getElementById('sol-diff-filter')?.value || 'all';

                // "Tekrar Listem" aktifse yeni/eski fark etmeksizin tüm yıldızlı soruları göster; değilse anlaşılan arşivi göster
                const basePool = onlyReviewSolutions
                    ? sysStudentSolutions.filter(sol => sol.isReview)
                    : sysStudentSolutions.filter(sol => sol.isUnderstood);

                if (basePool.length === 0 && !searchQuery && diffFilter === 'all') {
                    archiveContainer.innerHTML = onlyReviewSolutions
                        ? `<div class="border-2 border-dashed border-amber-200 p-10 text-center rounded-2xl bg-amber-50/40">
                               <p class="font-bold text-amber-900 text-lg mb-2">⭐ Tekrar Listen Henüz Boş</p>
                               <p class="text-sm text-gray-600 max-w-md mx-auto">Sınav öncesi yeniden bakmak istediğin sorularda <strong>"☆ Tekrar Et"</strong> butonuna tıklayarak burada toplayabilirsin.</p>
                           </div>`
                        : `<div class="border-2 border-dashed border-gray-300 p-10 text-center rounded-2xl bg-white shadow-sm">
                               <svg class="w-12 h-12 text-gray-300 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                               <p class="font-bold text-gray-600 text-lg mb-2">Arşivinde Henüz Soru Yok</p>
                               <p class="text-sm text-gray-500 max-w-md mx-auto"><strong>Yeni Gelen Çözümler</strong> sekmesinde izleyip "Tamamen Anladım" işaretlediğin çözümler burada birikecek.</p>
                           </div>`;
                    return;
                }

                const filteredArchive = basePool.filter(sol => {
                    const displaySubject = getDisplaySubject(sol);
                    if (searchQuery && !displaySubject.toLocaleLowerCase('tr-TR').includes(searchQuery)) return false;
                    if (diffFilter !== 'all' && sol.difficulty !== diffFilter) return false;
                    return true;
                });

                if (filteredArchive.length === 0) {
                    archiveContainer.innerHTML = `
                        <div class="border-2 border-dashed border-gray-200 p-8 text-center rounded-2xl bg-gray-50">
                            <p class="font-bold text-gray-600 mb-2">Seçtiğiniz filtreye uygun çözüm bulunamadı.</p>
                            <button type="button" onclick="resetSolutionFilters()" class="mt-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-4 py-2 rounded-lg transition-colors cursor-pointer">
                                Filtreleri Temizle
                            </button>
                        </div>`;
                    return;
                }

                let archiveHtml = '';
                filteredArchive.forEach(sol => {
                    const displaySubject = getDisplaySubject(sol);
                    const diffBadge = getDiffBadge(sol.difficulty, false);
                    const isRev = Boolean(sol.isReview);
                    const reviewBtnClass = isRev
                        ? 'bg-amber-100 text-amber-800 border-amber-300 hover:bg-amber-200'
                        : 'bg-white text-gray-600 border-gray-200 hover:bg-amber-50 hover:text-amber-700 hover:border-amber-200';
                    const reviewBtnLabel = isRev ? '⭐ Tekrar Listesinde' : '☆ Tekrar Et';
                    const statusTag = !sol.isUnderstood
                        ? '<span class="bg-blue-100 text-blue-700 text-[10px] font-extrabold px-2 py-0.5 rounded ml-1 border border-blue-200">Yeni</span>'
                        : '';

                    archiveHtml += `
                        <div class="border-2 ${isRev ? 'border-amber-300' : 'border-gray-200'} rounded-2xl overflow-hidden bg-white shadow-sm hover:shadow-md transition-shadow no-print">
                            <div class="p-5 bg-gray-50/60 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                                <div class="flex items-center gap-4">
                                    ${sol.imageUrl ? `<img src="${sol.imageUrl}" onclick="openImageModal('${escapeJsStr(sol.imageUrl)}')" alt="Soru Resmi" class="w-12 h-12 sm:w-16 sm:h-16 object-cover rounded-xl cursor-zoom-in border-2 border-blue-200 hover:scale-105 transition-all shadow-sm flex-shrink-0" title="Resmi Büyütmek İçin Tıkla">` : `<div class="w-12 h-12 sm:w-16 sm:h-16 bg-blue-50 rounded-xl flex items-center justify-center text-blue-300 border-2 border-blue-100 flex-shrink-0 text-2xl" title="Görsel Yok">🖼️</div>`}
                                    <div>
                                        <h4 class="font-bold text-gray-900 flex items-center flex-wrap gap-1">${escapeHtml(displaySubject)} ${diffBadge} ${statusTag}</h4>
                                    </div>
                                </div>
                                <div class="flex flex-wrap items-center gap-2">
                                    <button type="button" onclick="toggleSolutionReview('${escapeJsStr(sol.id)}', ${isRev})" class="text-[11px] font-bold px-3 py-1.5 rounded-lg transition-colors border cursor-pointer ${reviewBtnClass}">
                                        ${reviewBtnLabel}
                                    </button>
                                    <a href="${escapeHtml(safeUrl(sol.link))}" target="_blank" rel="noopener noreferrer" class="text-[11px] bg-[#1A365D] text-white font-bold px-3.5 py-1.5 rounded-lg hover:bg-blue-800 transition-colors">
                                        ▶ Yeniden İzle
                                    </a>
                                </div>
                            </div>
                        </div>`;
                });
                archiveContainer.innerHTML = archiveHtml;
            }
        }


        // ==========================================
        // SESSİZ ETÜT DAHİLİ ODAK (POMODORO) SAYACI
        // ==========================================
        let focusPresetId = 'focus25';
        let focusIsWorkMode = true;
        let focusTotalSec = 25 * 60;
        let focusRemainingSec = 25 * 60;
        let focusInterval = null;
        let focusEndTime = null;
        let focusMuted = false;
        const focusOriginalTitle = document.title;

        function getFocusStorageKey() {
            const today = new Date();
            const dateStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
            const userKey = (typeof loggedInStudent !== 'undefined' && loggedInStudent && loggedInStudent.id) ? loggedInStudent.id : 'guest';
            return `balmath_focus_${userKey}_${dateStr}`;
        }

        function loadFocusDailyStats() {
            let stats = { sessions: 0, minutes: 0 };
            try {
                const raw = localStorage.getItem(getFocusStorageKey());
                if (raw) stats = JSON.parse(raw);
            } catch (e) {}
            const sEl = document.getElementById('pomo-today-sessions');
            const mEl = document.getElementById('pomo-today-minutes');
            if (sEl) sEl.innerText = stats.sessions || 0;
            if (mEl) mEl.innerText = `${stats.minutes || 0} dk`;
            return stats;
        }

       function saveFocusSessionCompleted(minutesCompleted) {
            if (typeof flushLiveFocusTime === 'function') flushLiveFocusTime();
            const alreadyCredited = (typeof studyRoomState !== 'undefined' && studyRoomState.creditedInCurrentPomo) || 0;
            const remainingMins = Math.max(0, minutesCompleted - alreadyCredited);
            if (typeof studyRoomState !== 'undefined') {
                studyRoomState.creditedInCurrentPomo = 0;
                studyRoomState.pendingFocusSec = 0;
            }
            if (typeof creditStudyFocusMinutes === 'function') {
                creditStudyFocusMinutes(remainingMins, 1);
            } else {
                const stats = loadFocusDailyStats();
                stats.sessions = (stats.sessions || 0) + 1;
                stats.minutes = (stats.minutes || 0) + remainingMins;
                try {
                    localStorage.setItem(getFocusStorageKey(), JSON.stringify(stats));
                } catch (e) {}
                loadFocusDailyStats();
            }
        }

        function playFocusChime() {
            if (focusMuted) return;
            try {
                const AudioCtx = window.AudioContext || window.webkitAudioContext;
                if (!AudioCtx) return;
                const ctx = new AudioCtx();
                const notes = [523.25, 659.25, 783.99];
                notes.forEach((freq, idx) => {
                    const osc = ctx.createOscillator();
                    const gain = ctx.createGain();
                    osc.type = 'sine';
                    osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.18);
                    gain.gain.setValueAtTime(0.001, ctx.currentTime + idx * 0.18);
                    gain.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + idx * 0.18 + 0.04);
                    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + idx * 0.18 + 0.55);
                    osc.connect(gain);
                    gain.connect(ctx.destination);
                    osc.start(ctx.currentTime + idx * 0.18);
                    osc.stop(ctx.currentTime + idx * 0.18 + 0.6);
                });
            } catch (e) {}
        }

        function toggleFocusSound() {
            focusMuted = !focusMuted;
            const btn = document.getElementById('pomo-mute-btn');
            if (btn) btn.innerText = focusMuted ? '🔕 Ses Kapalı' : '🔔 Ses Açık';
        }

        function updateFocusDisplay() {
            const mins = Math.floor(focusRemainingSec / 60);
            const secs = focusRemainingSec % 60;
            const formatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

            const timeEl = document.getElementById('pomo-time-display');
            if (timeEl) timeEl.innerText = formatted;

            const barEl = document.getElementById('pomo-progress-bar');
            if (barEl) {
                const pct = focusTotalSec > 0 ? Math.min(100, ((focusTotalSec - focusRemainingSec) / focusTotalSec) * 100) : 0;
                barEl.style.width = `${pct}%`;
            }

            if (focusInterval) {
                document.title = `${formatted} • ${focusIsWorkMode ? 'Odak' : 'Mola'} | BalMath`;
            } else {
                document.title = focusOriginalTitle;
            }
        }

        function selectFocusPreset(presetId, minutes, isWork) {
            if (typeof flushLiveFocusTime === 'function') flushLiveFocusTime();
            if (focusInterval) {
                clearInterval(focusInterval);
                focusInterval = null;
            }
            focusEndTime = null;
            focusPresetId = presetId;
            focusIsWorkMode = isWork;
            focusTotalSec = minutes * 60;
            focusRemainingSec = focusTotalSec;
            if (typeof studyRoomState !== 'undefined') {
                studyRoomState.lastFocusTickAt = null;
                studyRoomState.creditedInCurrentPomo = 0;
            }

            document.querySelectorAll('.pomo-preset-btn').forEach(btn => {
                btn.classList.remove('bg-indigo-600', 'text-white', 'border-indigo-400', 'bg-emerald-600', 'border-emerald-400');
                btn.classList.add('bg-white/5', 'text-slate-300', 'border-white/10');
            });

            const activeBtn = document.getElementById(`pomo-preset-${presetId}`);
            if (activeBtn) {
                activeBtn.classList.remove('bg-white/5', 'text-slate-300', 'border-white/10');
                if (isWork) {
                    activeBtn.classList.add('bg-indigo-600', 'text-white', 'border-indigo-400');
                } else {
                    activeBtn.classList.add('bg-emerald-600', 'text-white', 'border-emerald-400');
                }
            }

            const startBtn = document.getElementById('pomo-start-btn');
            if (startBtn) startBtn.innerText = '▶ Başlat';

            const statusEl = document.getElementById('pomo-status-label');
            if (statusEl) {
                statusEl.innerText = isWork ? 'Odaklanmaya Hazır' : 'Mola Vermeye Hazır';
                statusEl.className = isWork
                    ? 'text-xs font-extrabold uppercase tracking-widest text-indigo-300 mb-2'
                    : 'text-xs font-extrabold uppercase tracking-widest text-emerald-300 mb-2';
            }

            updateFocusDisplay();
            loadFocusDailyStats();
        }

        function toggleFocusTimer() {
            const startBtn = document.getElementById('pomo-start-btn');
            const statusEl = document.getElementById('pomo-status-label');

            if (focusInterval) {
                if (typeof flushLiveFocusTime === 'function') flushLiveFocusTime();
                clearInterval(focusInterval);
                focusInterval = null;
                focusEndTime = null;
                if (typeof studyRoomState !== 'undefined') studyRoomState.lastFocusTickAt = null;
                if (startBtn) startBtn.innerText = '▶ Devam Et';
                if (statusEl) statusEl.innerText = 'Duraklatıldı';
                if (typeof syncFocusTimerToStudyRoom === 'function') syncFocusTimerToStudyRoom('paused');
                updateFocusDisplay();
                return;
            }

            if (focusRemainingSec <= 0) {
                focusRemainingSec = focusTotalSec;
                if (typeof studyRoomState !== 'undefined') studyRoomState.creditedInCurrentPomo = 0;
            }

            focusEndTime = Date.now() + focusRemainingSec * 1000;
            if (focusIsWorkMode && typeof studyRoomState !== 'undefined') {
                studyRoomState.lastFocusTickAt = Date.now();
            }
            if (startBtn) startBtn.innerText = '⏸ Duraklat';
            if (statusEl) statusEl.innerText = focusIsWorkMode ? '🔥 Odak Modu Aktif' : '☕ Mola Süresi Aktif';
            if (typeof syncFocusTimerToStudyRoom === 'function') syncFocusTimerToStudyRoom(focusIsWorkMode ? 'focusing' : 'break');

            focusInterval = setInterval(() => {
                const diffSec = Math.max(0, Math.ceil((focusEndTime - Date.now()) / 1000));
                focusRemainingSec = diffSec;
                updateFocusDisplay();

                if (focusRemainingSec <= 0) {
                    if (focusIsWorkMode && typeof flushLiveFocusTime === 'function') flushLiveFocusTime();
                    clearInterval(focusInterval);
                    focusInterval = null;
                    focusEndTime = null;
                    if (typeof studyRoomState !== 'undefined') studyRoomState.lastFocusTickAt = null;
                    playFocusChime();

                    if (focusIsWorkMode) {
                        const completedMins = Math.round(focusTotalSec / 60);
                        saveFocusSessionCompleted(completedMins);
                        if (statusEl) statusEl.innerText = `🎉 Harika! ${completedMins} dakikalık seans tamamlandı`;
                    } else {
                        if (statusEl) statusEl.innerText = '✨ Mola bitti, yeni seansa hazırsın!';
                    }

                    if (startBtn) startBtn.innerText = '▶ Yeniden Başlat';
                    if (typeof syncFocusTimerToStudyRoom === 'function') syncFocusTimerToStudyRoom('paused');
                    document.title = focusOriginalTitle;
                }
            }, 500);

            updateFocusDisplay();
        }

        function resetFocusTimer() {
            if (typeof flushLiveFocusTime === 'function') flushLiveFocusTime();
            if (focusInterval) {
                clearInterval(focusInterval);
                focusInterval = null;
            }
            focusEndTime = null;
            focusRemainingSec = focusTotalSec;
            if (typeof studyRoomState !== 'undefined') {
                studyRoomState.lastFocusTickAt = null;
                studyRoomState.creditedInCurrentPomo = 0;
            }
            const startBtn = document.getElementById('pomo-start-btn');
            const statusEl = document.getElementById('pomo-status-label');
            if (startBtn) startBtn.innerText = '▶ Başlat';
            if (statusEl) statusEl.innerText = focusIsWorkMode ? 'Odaklanmaya Hazır' : 'Mola Vermeye Hazır';
            updateFocusDisplay();
            if (typeof syncFocusTimerToStudyRoom === 'function') syncFocusTimerToStudyRoom('paused');
        }

        function stopFocusTimerOnLogout() {
            if (focusInterval) {
                clearInterval(focusInterval);
                focusInterval = null;
            }
            focusEndTime = null;
            document.title = focusOriginalTitle;
        }


        function toggleMobileMenu() { document.getElementById('mobile-menu').classList.toggle('hidden'); }




      // ==================== ÖĞRENCİ PANELİ SEKME VE RENK DEĞİŞTİRİCİ ====================
        function switchPanelTab(tabId) {
            if (loggedInStudent && loggedInStudent.isTrial) {
                if (tabId === 'panel-live') {
                    blockTrialVipFeature('Canlı Ders');
                    return;
                }
                if (tabId === 'panel-calendar') {
                    blockTrialVipFeature('Ders Randevusu');
                    return;
                }
            }
            // 1. İçerikleri gizle ve sadece seçileni göster
            document.querySelectorAll('#student-panel .panel-content').forEach(c => c.classList.add('hidden'));
            const targetPanel = document.getElementById(tabId);
            if (targetPanel) targetPanel.classList.remove('hidden');

            // 2. Tüm sol menü butonlarının rengini sıfırla (Pasif yap)
            document.querySelectorAll('.panel-tab-btn').forEach(btn => {
                btn.classList.remove('bg-blue-50', 'text-[#1A365D]', 'font-bold', 'text-green-700', 'hover:bg-green-50');
                btn.classList.add('text-gray-600', 'hover:bg-gray-50', 'font-semibold');
            });

            // 3. Tıklanan butonu ID ile doğrudan bul ve aktif yap
            const activeBtn = document.getElementById('tab-btn-' + tabId);
            if (activeBtn) {
                activeBtn.classList.remove('text-gray-600', 'hover:bg-gray-50', 'font-semibold');
                activeBtn.classList.add('bg-blue-50', 'text-[#1A365D]', 'font-bold');
            }

            // 4. Çözüm sekmelerine geçildiğinde ilgili listeleri tazele
            if (tabId === 'panel-new-solutions') {
                if (typeof renderStudentPendingQuestions === 'function') renderStudentPendingQuestions();
                if (typeof renderStudentSolutionsList === 'function') renderStudentSolutionsList();
            } else if (tabId === 'panel-solutions') {
                if (typeof renderStudentSolutionsList === 'function') renderStudentSolutionsList();
            }

            // 5. Sohbet sekmesine özel otomatik aşağı kaydırma
            if (tabId === 'panel-chat') {
                renderStudentChatWindow();
                setTimeout(() => {
                    const c = document.getElementById('student-chat-history');
                    if (c) c.scrollTop = c.scrollHeight;
                }, 50);
            }
        }

       // ==================== YÖNETİCİ PANELİ SEKME VE RENK DEĞİŞTİRİCİ ====================
        function switchAdminTab(tabId) {
            // 1. İçerikleri gizle ve sadece seçileni göster
            document.querySelectorAll('.admin-content-section').forEach(c => c.classList.add('hidden'));
            document.getElementById(tabId).classList.remove('hidden');
            
            // 2. Tüm yönetici menü butonlarının rengini sıfırla
            document.querySelectorAll('.admin-tab-btn').forEach(btn => {
                btn.classList.remove('bg-green-50', 'text-green-700', 'bg-blue-50', 'text-[#1A365D]', 'font-bold');
                btn.classList.add('text-gray-600', 'hover:bg-gray-50', 'font-semibold');
            });

            // 3. Tıklanan butonu otomatik bul ve MAVİ (Aktif) yap
            const activeBtn = Array.from(document.querySelectorAll('.admin-tab-btn')).find(btn => btn.getAttribute('onclick') && btn.getAttribute('onclick').includes(tabId));
            if(activeBtn) {
                activeBtn.classList.remove('text-gray-600', 'hover:bg-gray-50', 'font-semibold');
                activeBtn.classList.add('bg-blue-50', 'text-[#1A365D]', 'font-bold');
            }

            // 4. Sekme geçişlerinde öğrenci seçim kutularını ve tabloları garanti olarak doldur!
            if(typeof window.populateAdminTrialStudents === 'function') {
                window.populateAdminTrialStudents();
            }
            if(tabId === 'admin-students-list') {
                renderAdminData();
            }

            // 5. Sohbet sekmesine özel otomatik aşağı kaydırma
            if(tabId === 'admin-chats') {
                setTimeout(() => {
                    const c = document.getElementById('admin-chat-history');
                    if(c) c.scrollTop = c.scrollHeight;
                }, 50);
            }
        }

function waitForAuthInit() {
            return new Promise((resolve) => {
                const unsub = auth.onAuthStateChanged((user) => {
                    unsub();
                    resolve(user);
                });
            });
        }

      // 1. OTURUM KONTROLÜ (Sayfa yenilenince sadece doğrulanmış Firebase Auth oturumu varsa veri çeker)
async function checkSession() {
    sessionStorage.removeItem("balmath_logged_student_id");
    sessionStorage.removeItem("balmath_admin");

    const clearSessionFlags = () => {
        sessionStorage.removeItem("balmath_admin_active");
        sessionStorage.removeItem("balmath_teacher");
        sessionStorage.removeItem("balmath_user");
        sessionStorage.removeItem("balmath_session_token");
    };

    try {
        const authUser = await waitForAuthInit();

        // Firebase Auth oturumu yoksa Firestore'a hiç sorgu atma, eski izleri temizle
        if (!authUser) {
            clearSessionFlags();
            return;
        }

        const isAdminSessionActive = sessionStorage.getItem("balmath_admin_active") === "1";

        // A) Kurucu Admin Oturumu
        if (authUser.email && authUser.email.toLowerCase() === CONFIG.adminEmail.toLowerCase()) {
            if (isAdminSessionActive) {
                isFounderAdmin = true;
                loggedInTeacher = null;
                loggedInStudent = null;
                startAuthenticatedListeners('admin');
                finalizeAdminLoginVisuals();
                return;
            }
            clearSessionFlags();
            await auth.signOut().catch(() => {});
            return;
        }

        // B) Öğretmen Oturumu (Firebase Auth UID eşleşmeli)
        if (sessionStorage.getItem("balmath_teacher") === authUser.uid) {
            const doc = await db.collection("teachers").doc(authUser.uid).get();
            if (doc.exists && !doc.data().deleted) {
                loggedInTeacher = { id: doc.id, ...doc.data() };
                isFounderAdmin = false;
                loggedInStudent = null;
                startAuthenticatedListeners('teacher');
                finalizeAdminLoginVisuals();
                return;
            }
            clearSessionFlags();
            await auth.signOut().catch(() => {});
            return;
        }

        // C) Öğrenci Oturumu (Firebase Auth UID eşleşmeli)
        if (sessionStorage.getItem("balmath_user") === authUser.uid) {
            const doc = await db.collection("students").doc(authUser.uid).get();
            if (doc.exists && !doc.data().deleted) {
                const st = { id: doc.id, ...doc.data() };
                if (st.isTrial && st.trialExpiresAt && Date.now() > st.trialExpiresAt) {
                    clearSessionFlags();
                    await auth.signOut().catch(() => {});
                    alert("3 günlük ücretsiz deneme süreniz dolmuştur. VIP üyeliğe geçmek için iletişim formundan bize ulaşabilirsiniz.");
                    navigateTo('contact');
                    return;
                }
                loggedInStudent = st;
                loggedInTeacher = null;
                isFounderAdmin = false;
                startAuthenticatedListeners('student', st.id);
                finalizeStudentLoginVisuals();
                return;
            }
            clearSessionFlags();
            await auth.signOut().catch(() => {});
            return;
        }

        // Yarım kalmış veya eşleşmeyen Auth oturumunu güvenli şekilde kapat
        clearSessionFlags();
        await auth.signOut().catch(() => {});
    } catch (err) {
        console.error("Oturum kontrol hatası:", err);
    }
}

document.addEventListener("DOMContentLoaded", () => {
    checkSession();
});

        
        // 2. YÖNETİCİ/ÖĞRETMEN EKRANINI KİMLİĞE GÖRE ÇİZME
        function finalizeAdminLoginVisuals() {
            document.getElementById('nav-login-btn').classList.add('hidden');
            document.getElementById('menu-admin-btn').classList.remove('hidden');
            document.getElementById('mobile-login-btn')?.classList.add('hidden');
            document.getElementById('mobile-student-btn')?.classList.add('hidden');
            document.getElementById('mobile-admin-btn')?.classList.remove('hidden');
            
            const avatarEl = document.getElementById('admin-sidebar-avatar');
            const nameEl = document.getElementById('admin-sidebar-name');
            const roleEl = document.getElementById('admin-sidebar-role');

            if(isFounderAdmin) {
                document.getElementById('menu-admin-btn').innerText = "Kurucu Paneli";
                const mobAdminBtn = document.getElementById('mobile-admin-btn');
                if (mobAdminBtn) mobAdminBtn.innerText = "Kurucu Paneli";
                if(avatarEl) avatarEl.innerText = "F";
                if(nameEl) nameEl.innerText = "Furkan Balli";
                if(roleEl) roleEl.innerText = "Kurucu Yönetici";
                
                document.querySelectorAll('.admin-tab-btn').forEach(btn => btn.style.display = 'flex');
                
               
                
            } 
            
            
             else if(loggedInTeacher) {
                document.getElementById('menu-admin-btn').innerText = "Öğretmen Paneli";
                const mobAdminBtn = document.getElementById('mobile-admin-btn');
                if (mobAdminBtn) mobAdminBtn.innerText = "Öğretmen Paneli";
                if(avatarEl) avatarEl.innerText = loggedInTeacher.name.charAt(0).toUpperCase();
                if(nameEl) nameEl.innerText = loggedInTeacher.name;
                if(roleEl) roleEl.innerText = loggedInTeacher.branch + " Öğretmeni";
                
                // Önce tüm sekmeleri görünür yap (Sıfırlama)
                document.querySelectorAll('.admin-tab-btn').forEach(btn => btn.style.display = 'flex');

                const hiddenTabs = ['tab-btn-admin-messages', 'tab-btn-admin-register', 'tab-btn-admin-teachers'];
                
                // Hoca Branşını Kontrol Et (Koç mu, PDR mi, Matematikçi mi?)
                const branchStr = (loggedInTeacher.branch || "").toLocaleLowerCase('tr-TR');
                const isCoachOrPDR = branchStr.includes('koç') || branchStr.includes('pdr') || branchStr.includes('rehber');
                
                if (isCoachOrPDR) {
                    // PDR / Eğitim Koçu ise Soru Çözümleri ve Çözüm Arşivi sekmelerini GİZLE!
                    hiddenTabs.push('tab-btn-admin-questions', 'tab-btn-panel-archive');
                } else {
                    // Matematik hocası ise sadece Genel Denemeyi gizle
                    hiddenTabs.push('tab-btn-admin-trials');
                }

                hiddenTabs.forEach(id => {
                    const el = document.getElementById(id);
                    if(el) el.style.display = 'none';
                });
                
                
            }
            
           renderAdminData(); 
            renderAdminChatUserList();

            if (typeof renderAdminPendingQuestions === 'function') renderAdminPendingQuestions();
            
            // YENİ: Başka hesaptan geçildiğinde önceki sohbetlerin ekranda kalmaması için ekranı sıfırla!
            if(typeof selectAdminChatUser === 'function') {
                selectAdminChatUser(""); 
            }

            navigateTo('admin-panel'); 
            switchAdminTab('admin-chats');
        }



      // 3. GİRİŞ YAPMA (LOGIN) MOTORU (TAM FIREBASE AUTH DOĞRULAMALI)
async function handleLogin(event) {
    event.preventDefault();
    const rawEmail = document.getElementById('login-username').value.trim();
    const email = rawEmail.toLowerCase();
    const pass = document.getElementById('login-password').value.trim();
    const submitBtn = document.getElementById('btn-login-submit');

    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerText = "Giriş Kontrol Ediliyor...";
    }

    const resetLoginBtn = () => {
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerText = "Sisteme Giriş Yap";
        }
    };

    try {
        await auth.setPersistence(firebase.auth.Auth.Persistence.SESSION);
        const cred = await auth.signInWithEmailAndPassword(email, pass);
        const uid = cred.user.uid;

        // A) Kurucu Admin Girişi
        if (email === CONFIG.adminEmail.toLowerCase()) {
            sessionStorage.removeItem("balmath_teacher");
            sessionStorage.removeItem("balmath_user");
            sessionStorage.removeItem("balmath_admin");
            sessionStorage.setItem("balmath_admin_active", "1");
            isFounderAdmin = true;
            loggedInTeacher = null;
            loggedInStudent = null;
            startAuthenticatedListeners('admin');
            finalizeAdminLoginVisuals();
            resetLoginBtn();
            return;
        }

        // B) Öğretmen Girişi
        const teacherDoc = await db.collection("teachers").doc(uid).get();
        if (teacherDoc.exists) {
            const teacher = { id: teacherDoc.id, ...teacherDoc.data() };
            if (teacher.deleted === true) {
                await auth.signOut();
                alert("Bu öğretmen hesabı pasif durumdadır.");
                resetLoginBtn();
                return;
            }

            sessionStorage.removeItem("balmath_admin");
            sessionStorage.removeItem("balmath_admin_active");
            sessionStorage.removeItem("balmath_user");
            loggedInTeacher = teacher;
            isFounderAdmin = false;
            loggedInStudent = null;

            if (teacher.isFirstLogin === true || teacher.isFirstLogin === undefined) {
                document.getElementById('first-login-modal').classList.remove('hidden');
            } else {
                sessionStorage.setItem("balmath_teacher", teacher.id);
                startAuthenticatedListeners('teacher');
                finalizeAdminLoginVisuals();
            }
            resetLoginBtn();
            return;
        }

        // C) Öğrenci Girişi
        const studentDoc = await db.collection("students").doc(uid).get();
        if (studentDoc.exists) {
            const student = { id: studentDoc.id, ...studentDoc.data() };
            if (student.deleted === true) {
                await auth.signOut();
                alert("Bu öğrenci hesabı pasif durumdadır.");
                resetLoginBtn();
                return;
            }

            if (student.isTrial && student.trialExpiresAt && Date.now() > student.trialExpiresAt) {
                await auth.signOut();
                alert("3 günlük ücretsiz deneme süreniz dolmuştur. VIP üyeliğe geçmek için iletişim formundan bize ulaşabilirsiniz.");
                navigateTo('contact');
                resetLoginBtn();
                return;
            }

            sessionStorage.removeItem("balmath_admin");
            sessionStorage.removeItem("balmath_admin_active");
            sessionStorage.removeItem("balmath_teacher");
            sessionStorage.removeItem("balmath_logged_student_id");
            loggedInStudent = student;
            loggedInTeacher = null;
            isFounderAdmin = false;

            if (student.isFirstLogin === true || student.isFirstLogin === undefined) {
                document.getElementById('first-login-modal').classList.remove('hidden');
            } else {
                startAuthenticatedListeners('student', student.id);
                finalizeStudentLoginVisuals();
            }
            resetLoginBtn();
            return;
        }

        await auth.signOut();
        alert("Kullanıcı profili bulunamadı. Lütfen yönetici ile iletişime geçin.");
        resetLoginBtn();
    } catch (err) {
        console.error("Giriş hatası:", err.code || err);
        if (err.code === 'auth/too-many-requests') {
            alert("Çok fazla hatalı deneme yapıldı. Lütfen biraz bekleyip tekrar deneyin.");
        } else if (
            err.code === 'auth/invalid-credential' ||
            err.code === 'auth/wrong-password' ||
            err.code === 'auth/user-not-found' ||
            err.code === 'auth/invalid-email'
        ) {
            alert("Hatalı e-posta veya şifre.");
        } else {
            alert("Bağlantı sırasında bir hata oluştu. Lütfen tekrar deneyin.");
        }
        resetLoginBtn();
    }
}


async function sendPasswordReset(email) {
    if (!email) {
        alert("Geçerli bir e-posta adresi bulunamadı.");
        return;
    }
    if (!confirm(`${email} adresine şifre sıfırlama bağlantısı gönderilsin mi?`)) return;

    try {
        await auth.sendPasswordResetEmail(email);
        alert(`Şifre sıfırlama bağlantısı ${email} adresine gönderildi. (Spam/Gereksiz kutusunu da kontrol etmesini söyleyin.)`);
    } catch (err) {
        console.error("Şifre sıfırlama hatası:", err);
        if (err.code === 'auth/user-not-found') {
            alert("Bu e-posta adresi Firebase Auth üzerinde kayıtlı değil.");
        } else {
            alert("Şifre sıfırlama e-postası gönderilirken bir hata oluştu.");
        }
    }
}



// 4. ÇIKIŞ YAPMA MOTORU
async function logout(force = false) {
    if (force || confirm('Çıkış yapmak istediğinize emin misiniz?')) {
        sessionStorage.removeItem("balmath_admin_active");
        sessionStorage.removeItem("balmath_user");
        sessionStorage.removeItem("balmath_logged_student_id");
        sessionStorage.removeItem("balmath_admin");
        sessionStorage.removeItem("balmath_teacher");
        sessionStorage.removeItem("balmath_session_token");

        if (typeof closeBalMathLiveClass === 'function') await closeBalMathLiveClass(true);

        if (typeof leaveStudyRoom === 'function') await leaveStudyRoom(true);

        stopAllListeners();
        if (typeof stopFocusTimerOnLogout === 'function') stopFocusTimerOnLogout();
        if (typeof countdownInterval !== 'undefined' && countdownInterval) clearInterval(countdownInterval);

        loggedInStudent = null;
        activeAdminChatStudentId = null;
        activeStudentChatTargetId = null;
        loggedInTeacher = null;
        isFounderAdmin = false;
        isFormDirty = false;

        // Ortak cihazlarda önceki hesabın verileri bellekte kalmasın
        sysStudents = [];
        sysTeachers = [];
        sysQuestions = [];
        sysMessages = [];
        sysTrials = [];
        sysBranchTrials = [];
        sysTasks = [];
        sysAppointments = [];
        window.sysAdminSolutions = [];

        await auth.signOut().catch(() => {});

        document.getElementById('menu-admin-btn')?.classList.add('hidden');
        document.getElementById('menu-student-btn')?.classList.add('hidden');
        document.getElementById('nav-login-btn')?.classList.remove('hidden');
        document.getElementById('mobile-admin-btn')?.classList.add('hidden');
        document.getElementById('mobile-student-btn')?.classList.add('hidden');
        document.getElementById('mobile-login-btn')?.classList.remove('hidden');

        const watermark = document.getElementById('watermark');
        if (watermark) watermark.innerHTML = '';
        const countdownBox = document.getElementById('vip-countdown-container');
        if (countdownBox) countdownBox.classList.add('hidden');
        const trialBanner = document.getElementById('student-trial-banner');
        if (trialBanner) trialBanner.classList.add('hidden');

        ['student-sol-badge', 'student-tasks-badge', 'student-chat-badge', 'admin-q-badge', 'admin-chat-badge', 'admin-msg-badge', 'admin-lib-badge'].forEach(id => {
            const b = document.getElementById(id);
            if (b) b.classList.add('hidden');
        });

        navigateTo('home');
    }
}


// ================= DENEME VE KOÇLUK MOTORU =================
        let sysTrials = [];
        window.studentChartInstance = null;
        window.adminChartInstance = null;

      
        window.openTrialForm = function(type) {
            const container = document.getElementById('trial-form-container');
            container.classList.remove('hidden');
            
            let html = `<h4 class="font-extrabold text-xl mb-4 text-[#1A365D]">${type} Denemesi Gir</h4>
            <input type="text" id="trial-name" placeholder="Deneme Adı (Örn: Özdebir TG)" class="w-full px-5 py-3 border border-gray-300 rounded-xl mb-6 focus:ring-2 focus:ring-blue-200 outline-none font-bold">`;
            
            const subjects = type === 'YKS' ? ['Türkçe', 'Sosyal', 'Matematik', 'Fen'] : ['Türkçe', 'Matematik', 'Fen', 'İnkılap', 'Din', 'İngilizce'];
            const ratio = type === 'YKS' ? 4 : 3; // YKS'de 4 yanlış, LGS'de 3 yanlış 1 doğruyu götürür.

            html += `<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">`;
            
            subjects.forEach(sub => {
                html += `
                <div class="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
                    <span class="font-bold text-gray-700 block mb-3 text-center uppercase tracking-widest">${sub}</span>
                    <div class="flex gap-2">
                        <input type="number" min="0" placeholder="Doğru" id="trial-d-${sub}" oninput="calcTrialNet('${type}')" class="w-1/2 px-3 py-2 border border-green-300 bg-green-50 rounded-lg outline-none font-bold text-center text-green-700">
                        <input type="number" min="0" placeholder="Yanlış" id="trial-y-${sub}" oninput="calcTrialNet('${type}')" class="w-1/2 px-3 py-2 border border-red-300 bg-red-50 rounded-lg outline-none font-bold text-center text-red-700">
                    </div>
                    <div class="mt-3 text-center text-sm font-extrabold text-gray-500 bg-gray-100 rounded-md py-1" id="trial-net-${sub}">0.00 Net</div>
                </div>`;
            });
            
            html += `</div>
            <div class="flex flex-col sm:flex-row items-center justify-between border-t border-gray-200 pt-6 gap-4">
                <div class="text-2xl font-extrabold text-gray-800">Toplam: <span id="trial-total-net" class="text-blue-600 bg-blue-50 px-4 py-1 rounded-xl border border-blue-100 shadow-inner">0.00</span> Net</div>
                <div class="flex gap-2 w-full sm:w-auto">
                    <button onclick="document.getElementById('trial-form-container').classList.add('hidden')" class="w-full sm:w-auto px-6 py-3 bg-gray-200 hover:bg-gray-300 rounded-xl font-bold text-gray-700 transition-all">İptal</button>
                    <button onclick="saveTrial('${type}', ${ratio})" class="w-full sm:w-auto px-8 py-3 bg-[#1A365D] hover:bg-blue-800 text-white rounded-xl font-bold transition-all shadow-md">Kaydet</button>
                </div>
            </div>`;
            
            container.innerHTML = html;
            container.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }

        window.calcTrialNet = function(type) {
            const subjects = type === 'YKS' ? ['Türkçe', 'Sosyal', 'Matematik', 'Fen'] : ['Türkçe', 'Matematik', 'Fen', 'İnkılap', 'Din', 'İngilizce'];
            const ratio = type === 'YKS' ? 4 : 3;
            let totalNet = 0;
            
            subjects.forEach(sub => {
                const d = parseFloat(document.getElementById(`trial-d-${sub}`).value) || 0;
                const y = parseFloat(document.getElementById(`trial-y-${sub}`).value) || 0;
                const net = d - (y / ratio);
                document.getElementById(`trial-net-${sub}`).innerText = net.toFixed(2) + " Net";
                totalNet += net;
            });
            document.getElementById('trial-total-net').innerText = totalNet.toFixed(2);
        }

        window.saveTrial = function(type, ratio) {
            if(!loggedInStudent) return;
            const name = document.getElementById('trial-name').value.trim() || 'İsimsiz Deneme';
            const subjects = type === 'YKS' ? ['Türkçe', 'Sosyal', 'Matematik', 'Fen'] : ['Türkçe', 'Matematik', 'Fen', 'İnkılap', 'Din', 'İngilizce'];
            
            let totalNet = 0; let details = {};
            
            subjects.forEach(sub => {
                const d = parseFloat(document.getElementById(`trial-d-${sub}`).value) || 0;
                const y = parseFloat(document.getElementById(`trial-y-${sub}`).value) || 0;
                const net = d - (y / ratio);
                details[sub] = { d: d, y: y, net: net };
                totalNet += net;
            });
            
            db.collection("trials").add({
                studentId: loggedInStudent.id,
                studentName: loggedInStudent.name,
                examType: type,
                examName: name,
                details: details,
                totalNet: totalNet,
                timestamp: firebase.firestore.FieldValue.serverTimestamp()
           }).then(() => {
                alert("Mükemmel! Deneme analiziniz sisteme ve koçunuzun paneline başarıyla kaydedildi.");
                document.getElementById('trial-form-container').classList.add('hidden');
            }).catch(err => {
                console.error("Deneme kayıt hatası:", err);
                alert("Deneme kaydedilirken bir hata oluştu.");
            });
        }

        window.deleteTrial = function(id) {
            if(confirm("Bu denemeyi sistemden tamamen silmek istiyor musunuz?")) {
                db.collection("trials").doc(id).delete()
                    .catch(err => { console.error("Deneme silme hatası:", err); alert("Deneme silinirken bir hata oluştu."); });
            }
        }

        // Grafik Çizim Motoru
        function drawLineChart(canvasId, trials, chartVarName) {
            const ctx = document.getElementById(canvasId);
            if(!ctx) return;
            
            if(window[chartVarName]) window[chartVarName].destroy();
            
            // Tarihe göre sırala
            const sorted = [...trials].sort((a,b) => (a.timestamp?.toMillis() || 0) - (b.timestamp?.toMillis() || 0));
            const labels = sorted.map(t => {
                const d = t.timestamp ? new Date(t.timestamp.toMillis()) : new Date();
                return d.toLocaleDateString('tr-TR', {day:'numeric', month:'short'});
            });
            const data = sorted.map(t => t.totalNet);
            
            window[chartVarName] = new Chart(ctx, {
                type: 'line',
                data: {
                    labels: labels,
                    datasets: [{
                        label: 'Gelişim İvmesi (Toplam Net)',
                        data: data,
                        borderColor: '#2563eb',
                        backgroundColor: 'rgba(37, 99, 235, 0.15)',
                        borderWidth: 3,
                        pointBackgroundColor: '#1A365D',
                        pointBorderColor: '#fff',
                        pointBorderWidth: 2,
                        pointRadius: 6,
                        fill: true,
                        tension: 0.4
                    }]
                },
                options: {
                    responsive: true, maintainAspectRatio: false,
                    scales: { y: { beginAtZero: true, grid: { color: '#f3f4f6' } }, x: { grid: { display: false } } },
                    plugins: { legend: { display: false } }
                }
            });
        }

        // HTML Liste Render Motoru
        function renderTrialListHtml(containerId, trials, isAdmin) {
            const container = document.getElementById(containerId);
            if(!container) return;
            container.innerHTML = '';
            
            if(trials.length === 0) {
                container.innerHTML = '<div class="text-center text-gray-500 py-8 bg-gray-50 rounded-2xl border-2 border-dashed border-gray-200">Henüz kaydedilmiş deneme bulunmuyor.</div>';
                return;
            }
            
            const sorted = [...trials].sort((a,b) => (b.timestamp?.toMillis() || 0) - (a.timestamp?.toMillis() || 0));
            
            sorted.forEach(t => {
                const dateStr = t.timestamp ? new Date(t.timestamp.toMillis()).toLocaleDateString('tr-TR') : 'Az önce';
                const typeColor = t.examType === 'YKS' ? 'bg-blue-100 text-blue-700 border-blue-200' : 'bg-orange-100 text-orange-700 border-orange-200';
                
                let detailsHtml = '';
                for(const [sub, data] of Object.entries(t.details)) {
                    detailsHtml += `<span class="text-xs bg-white border border-gray-200 px-2.5 py-1 rounded-md shadow-sm text-gray-600"><b>${sub}:</b> ${data.net.toFixed(2)} N</span>`;
                }
                
                container.innerHTML += `
                <div class="bg-white border border-gray-200 p-5 rounded-2xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4 shadow-sm hover:shadow-md transition-shadow">
                    <div>
                        <div class="flex items-center gap-3 mb-3">
                            <span class="text-[10px] font-extrabold px-2 py-1 rounded uppercase tracking-widest border ${typeColor}">${t.examType}</span>
                            <h4 class="font-extrabold text-gray-900 text-lg">${escapeHtml(t.examName)}</h4>
                            <span class="text-xs text-gray-400 font-medium bg-gray-50 px-2 py-0.5 rounded border border-gray-100">${dateStr}</span>
                        </div>
                        <div class="flex flex-wrap gap-2">${detailsHtml}</div>
                    </div>
                    <div class="flex items-center gap-4 w-full sm:w-auto mt-2 sm:mt-0 border-t sm:border-none border-gray-100 pt-3 sm:pt-0">
                        <div class="text-right flex-grow sm:flex-grow-0">
                            <div class="text-[10px] text-gray-400 uppercase font-extrabold tracking-widest">Genel Sonuç</div>
                            <div class="text-2xl font-black text-[#1A365D]">${t.totalNet.toFixed(2)}</div>
                        </div>
                        <button onclick="deleteTrial('${t.id}')" class="bg-red-50 hover:bg-red-100 text-red-500 p-2.5 rounded-xl transition-colors border border-red-100"><svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg></button>
                    </div>
                </div>`;
            });
        }

        function renderStudentTrials() {
            if(!loggedInStudent) return;
            const myTrials = sysTrials.filter(t => t.studentId === loggedInStudent.id);
            
            const wrap = document.getElementById('student-chart-wrapper');
            if(myTrials.length > 0) {
                if(wrap) wrap.classList.remove('hidden');
                drawLineChart('studentTrialChart', myTrials, 'studentChartInstance');
            } else {
                if(wrap) wrap.classList.add('hidden');
            }
            renderTrialListHtml('student-trial-history', myTrials, false);
            if (typeof updateStudentDashboardStats === 'function') updateStudentDashboardStats();
        }

        
 


// ================= BRANŞ DENEMESİ MOTORU =================
        let sysBranchTrials = [];
        window.studentBranchChartInstance = null;
        window.adminBranchChartInstance = null;

      

        window.openBranchTrialForm = function() {
            const container = document.getElementById('branch-trial-form-container');
            if(!container) return;

            container.classList.remove('hidden');
            
            let html = `
            <h4 class="font-extrabold text-xl mb-4 text-indigo-900">Branş Denemesi Gir</h4>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
                <input type="text" id="branch-trial-name" placeholder="Yayın Adı (Örn: 345 Yayınları)" class="w-full px-4 py-3 border border-indigo-200 rounded-xl outline-none font-bold">
                
                <select id="branch-trial-exam-group" onchange="window.updateBranchSubjects()" class="w-full px-4 py-3 border border-indigo-200 rounded-xl outline-none font-bold text-gray-700 bg-white cursor-pointer shadow-inner">
                    <option value="TYT">TYT (YKS 1. Oturum)</option>
                    <option value="AYT">AYT (YKS 2. Oturum)</option>
                    <option value="LGS">LGS</option>
                </select>

                <select id="branch-trial-subject" class="w-full px-4 py-3 border border-indigo-200 rounded-xl outline-none font-bold text-indigo-700 bg-indigo-50 cursor-pointer">
                </select>
            </div>
            
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
                <select id="branch-trial-type" onchange="window.calcBranchNet()" class="w-full px-4 py-3 border border-gray-300 rounded-xl outline-none font-bold text-gray-700 bg-gray-50 cursor-pointer">
                    <option value="4">YKS Katsayısı (4 Yanlış 1 Doğru)</option>
                    <option value="3">LGS Katsayısı (3 Yanlış 1 Doğru)</option>
                </select>
                <input type="number" min="0" id="branch-trial-d" oninput="window.calcBranchNet()" placeholder="Doğru Sayısı" class="w-full px-4 py-3 border border-green-300 bg-green-50 rounded-xl outline-none font-bold text-green-700 text-center">
                <input type="number" min="0" id="branch-trial-y" oninput="window.calcBranchNet()" placeholder="Yanlış Sayısı" class="w-full px-4 py-3 border border-red-300 bg-red-50 rounded-xl outline-none font-bold text-red-700 text-center">
            </div>
            
            <div class="flex flex-col sm:flex-row items-center justify-between border-t border-indigo-100 pt-4 gap-4">
                <div class="text-xl font-extrabold text-gray-800">Net: <span id="branch-trial-net" class="text-indigo-600 bg-white px-4 py-1 rounded-xl border border-indigo-200 shadow-sm">0.00</span></div>
                <div class="flex gap-2 w-full sm:w-auto">
                    <button onclick="document.getElementById('branch-trial-form-container').classList.add('hidden')" class="w-full sm:w-auto px-6 py-2.5 bg-gray-200 hover:bg-gray-300 rounded-xl font-bold text-gray-700 transition-all">İptal</button>
                    <button onclick="window.saveBranchTrial()" id="btn-save-branch" class="w-full sm:w-auto px-8 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold transition-all shadow-md">Kaydet</button>
                </div>
            </div>`;
            
            container.innerHTML = html;
            window.updateBranchSubjects(); 
            container.scrollIntoView({ behavior: 'smooth', block: 'center' });
        };

        window.updateBranchSubjects = function() {
            const group = document.getElementById('branch-trial-exam-group').value;
            const subSelect = document.getElementById('branch-trial-subject');
            const typeSelect = document.getElementById('branch-trial-type');
            
            let options = "";
            if(group === 'TYT') {
                const subjects = [
                    {val: 'TYT Matematik', text: 'TYT Matematik'},
                    {val: 'TYT Türkçe', text: 'TYT Türkçe'},
                    {val: 'TYT Fen', text: 'TYT Fen Bilimleri'},
                    {val: 'TYT Sosyal', text: 'TYT Sosyal Bilgiler'}
                ];
                subjects.forEach(s => options += `<option value="${s.val}">${s.text}</option>`);
                typeSelect.value = "4";
            } else if(group === 'AYT') {
                const subjects = ['AYT Matematik', 'AYT Edebiyat', 'AYT Fizik', 'AYT Kimya', 'AYT Biyoloji', 'AYT Tarih', 'AYT Coğrafya'];
                subjects.forEach(s => options += `<option value="${s}">${s}</option>`);
                typeSelect.value = "4";
            } else {
                const subjects = [
                    {val: 'Matematik', text: 'LGS Matematik'},
                    {val: 'Türkçe', text: 'LGS Türkçe'},
                    {val: 'Fen Bilimleri', text: 'LGS Fen Bilimleri'},
                    {val: 'İnkılap Tarihi', text: 'LGS İnkılap Tarihi'},
                    {val: 'Din Kültürü', text: 'LGS Din Kültürü'},
                    {val: 'İngilizce', text: 'LGS İngilizce'}
                ];
                subjects.forEach(s => options += `<option value="${s.val}">${s.text}</option>`);
                typeSelect.value = "3";
            }
            
            subSelect.innerHTML = options;
            window.calcBranchNet(); 
        };

        window.calcBranchNet = function() {
            const ratio = parseFloat(document.getElementById('branch-trial-type').value);
            const d = parseFloat(document.getElementById('branch-trial-d').value) || 0;
            const y = parseFloat(document.getElementById('branch-trial-y').value) || 0;
            const net = d - (y / ratio);
            document.getElementById('branch-trial-net').innerText = net.toFixed(2);
        };





       window.saveBranchTrial = function() {
            if(!loggedInStudent) {
                alert("Hata: Sadece aktif bir öğrenci oturumu ile kayıt yapılabilir.");
                return;
            }
            
            const btn = document.getElementById('btn-save-branch');
            if(btn) { btn.disabled = true; btn.innerText = "Kaydediliyor..."; }

            const name = document.getElementById('branch-trial-name').value.trim() || 'İsimsiz Branş Denemesi';
            const subject = document.getElementById('branch-trial-subject').value;
            const ratio = parseFloat(document.getElementById('branch-trial-type').value);
            const d = parseFloat(document.getElementById('branch-trial-d').value) || 0;
            const y = parseFloat(document.getElementById('branch-trial-y').value) || 0;
            const net = d - (y / ratio);
            
            db.collection("branch_trials").add({
                studentId: loggedInStudent.id,
                studentName: loggedInStudent.name,
                examName: name,
                subject: subject,
                d: d,
                y: y,
                net: net,
                ratio: ratio,
                timestamp: firebase.firestore.FieldValue.serverTimestamp()
            }).then(() => {
                alert("Mükemmel! Branş denemeniz başarıyla kaydedildi.");
                document.getElementById('branch-trial-form-container').classList.add('hidden');
                
                // YENİ: KAYIT SONRASI GRAFİĞİ OTOMATİK O DERSE ODAKLAMA!
                const filterEl = document.getElementById('student-branch-filter');
                if(filterEl) {
                    filterEl.value = subject; // Filtreyi kaydedilen derse çevir
                }
                const adminFilterEl = document.getElementById('admin-branch-filter');
                if(adminFilterEl) {
                    adminFilterEl.value = subject; // Yönetici filtresini de çevir
                }
                
                // Grafikleri zorla yeniden çizdir
                if(typeof window.renderStudentBranchTrials === 'function') window.renderStudentBranchTrials();
                if(typeof window.renderAdminBranchTrials === 'function') window.renderAdminBranchTrials();
                
                if(btn) { btn.disabled = false; btn.innerText = "Kaydet"; }
            }).catch((err) => {
                console.error("Kayıt hatası:", err);
                alert("Kaydedilirken bir hata oluştu.");
                if(btn) { btn.disabled = false; btn.innerText = "Kaydet"; }
            });
        };

        window.deleteBranchTrial = function(id) {
            if(confirm("Bu branş denemesini silmek istiyor musunuz?")) {
                db.collection("branch_trials").doc(id).delete()
                    .catch(err => { console.error("Branş denemesi silme hatası:", err); alert("Branş denemesi silinirken bir hata oluştu."); });
            }
        };

        window.renderStudentBranchTrials = function() {
            if(!loggedInStudent) return;
            const filterEl = document.getElementById('student-branch-filter');
            if(!filterEl) return;
            
            const subjectFilter = filterEl.value;
            const allMyTrials = sysBranchTrials.filter(t => t.studentId === loggedInStudent.id);
            const filteredTrials = allMyTrials.filter(t => t.subject === subjectFilter);
            
            // Grafiği saran kutuyu GİZLEME, her zaman açık tut
            const wrap = document.getElementById('student-branch-chart-wrapper');
            if(wrap) wrap.classList.remove('hidden');
            
            // Grafiği çiz (Veri yoksa boş, temiz bir ızgara çizer)
            window.drawBranchChart('studentBranchTrialChart', filteredTrials, 'studentBranchChartInstance');
            
            // Alt listeye tüm branş denemelerini yansıt
            window.renderBranchTrialListHtml('student-branch-trial-history', allMyTrials);
        };

window.lastSelectedBranchStudent = null;

        // YENİ: Öğrencinin LGS/YKS durumuna ve Hocanın Branşına göre menüyü şekillendiren motor
        window.updateAdminBranchFilter = function(studentId) {
            const filterEl = document.getElementById('admin-branch-filter');
            if(!filterEl || !studentId) return;
            
            const student = sysStudents.find(s => s.id === studentId);
            if(!student) return;
            
            // Öğrencinin sınıfında 8 veya LGS geçiyorsa LGS'dir, yoksa YKS'dir
            const isLGS = (student.grade && (student.grade.includes('8') || student.grade.includes('LGS')));


           const branchStr = loggedInTeacher ? (loggedInTeacher.branch || "").toLowerCase() : "";
            const isCoachOrPDR = branchStr.match(/koç|pdr|rehber/);
            const isMathTeacher = loggedInTeacher && !isCoachOrPDR;
            
            const currentSelection = filterEl.value;
            let html = "";
            
            if (isLGS) {
                if (isMathTeacher) {
                    html += `<option value="Matematik">LGS Matematik</option>`;
                } else {
                    html += `
                        <optgroup label="LGS">
                            <option value="Matematik">LGS Matematik</option>
                            <option value="Türkçe">LGS Türkçe</option>
                            <option value="Fen Bilimleri">LGS Fen Bilimleri</option>
                            <option value="İnkılap Tarihi">LGS İnkılap Tarihi</option>
                            <option value="Din Kültürü">LGS Din Kültürü</option>
                            <option value="İngilizce">LGS İngilizce</option>
                        </optgroup>`;
                }
            } else {
                if (isMathTeacher) {
                    html += `
                        <option value="TYT Matematik">TYT Matematik</option>
                        <option value="AYT Matematik">AYT Matematik</option>`;
                } else {
                    html += `
                        <optgroup label="TYT (1. Oturum)">
                            <option value="TYT Matematik">TYT Matematik</option>
                            <option value="TYT Türkçe">TYT Türkçe</option>
                            <option value="TYT Fen">TYT Fen Bilimleri</option>
                            <option value="TYT Sosyal">TYT Sosyal Bilgiler</option>
                        </optgroup>
                        <optgroup label="AYT (2. Oturum)">
                            <option value="AYT Matematik">AYT Matematik</option>
                            <option value="AYT Edebiyat">AYT Edebiyat</option>
                            <option value="AYT Fizik">AYT Fizik</option>
                            <option value="AYT Kimya">AYT Kimya</option>
                            <option value="AYT Biyoloji">AYT Biyoloji</option>
                            <option value="AYT Tarih">AYT Tarih</option>
                            <option value="AYT Coğrafya">AYT Coğrafya</option>
                        </optgroup>`;
                }
            }
            
            filterEl.innerHTML = html;
            // Eski seçim yeni listede varsa koru, yoksa ilk seçeneğe atla
            if(Array.from(filterEl.options).some(o => o.value === currentSelection)) {
                filterEl.value = currentSelection;
            } else {
                filterEl.selectedIndex = 0;
            }
        };

        

        window.drawBranchChart = function(canvasId, trials, chartVarName) {
            const ctx = document.getElementById(canvasId);
            if(!ctx) return;
            if(window[chartVarName]) window[chartVarName].destroy();
            
            const sorted = [...trials].sort((a,b) => (a.timestamp?.toMillis() || 0) - (b.timestamp?.toMillis() || 0));
            const labels = sorted.map(t => {
                const d = t.timestamp ? new Date(t.timestamp.toMillis()) : new Date();
                return d.toLocaleDateString('tr-TR', {day:'numeric', month:'short'});
            });
            const data = sorted.map(t => t.net);
            
            window[chartVarName] = new Chart(ctx, {
                type: 'line',
                data: {
                    labels: labels,
                    datasets: [{
                        label: 'Branş Gelişimi (Net)',
                        data: data,
                        borderColor: '#4f46e5',
                        backgroundColor: 'rgba(79, 70, 229, 0.15)',
                        borderWidth: 3,
                        pointBackgroundColor: '#312e81',
                        pointBorderColor: '#fff',
                        pointBorderWidth: 2,
                        pointRadius: 6,
                        fill: true,
                        tension: 0.4
                    }]
                },
                options: {
                    responsive: true, maintainAspectRatio: false,
                    scales: { y: { beginAtZero: true, grid: { color: '#f3f4f6' } }, x: { grid: { display: false } } },
                    plugins: { legend: { display: false } }
                }
            });
        };

        window.renderBranchTrialListHtml = function(containerId, trials) {
            const container = document.getElementById(containerId);
            if(!container) return;
            container.innerHTML = '';
            
            if(trials.length === 0) {
                container.innerHTML = '<div class="text-center text-gray-500 py-8 bg-gray-50 rounded-2xl border-2 border-dashed border-gray-200">Henüz kaydedilmiş branş denemesi bulunmuyor.</div>';
                return;
            }
            
            const sorted = [...trials].sort((a,b) => (b.timestamp?.toMillis() || 0) - (a.timestamp?.toMillis() || 0));
            
            sorted.forEach(t => {
                const dateStr = t.timestamp ? new Date(t.timestamp.toMillis()).toLocaleDateString('tr-TR') : 'Az önce';
                container.innerHTML += `
                <div class="bg-white border border-gray-200 p-5 rounded-2xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-3 shadow-sm hover:shadow-md transition-shadow">
                    <div>
                        <div class="flex flex-wrap items-center gap-3 mb-2">
                            <span class="text-[10px] font-extrabold px-2 py-1 rounded uppercase tracking-widest border bg-indigo-50 text-indigo-700 border-indigo-200">${t.subject}</span>
                            <h4 class="font-extrabold text-gray-900 text-base">${escapeHtml(t.examName)}</h4>
                            <span class="text-xs text-gray-400 font-medium">${dateStr}</span>
                        </div>
                        <div class="text-sm font-medium text-gray-500">
                            <span class="text-green-600 font-bold">${t.d} Doğru</span> / <span class="text-red-500 font-bold">${t.y} Yanlış</span>
                        </div>
                    </div>
                    <div class="flex items-center justify-between sm:justify-end gap-4 w-full sm:w-auto mt-2 sm:mt-0 border-t sm:border-t-0 sm:border-l border-gray-100 pt-4 sm:pt-0 pl-0 sm:pl-4">
                        <div class="text-left sm:text-right flex-grow sm:flex-grow-0">
                            <div class="text-[10px] text-gray-400 uppercase font-extrabold tracking-widest">Net</div>
                            <div class="text-xl font-black text-[#1A365D]">${t.net.toFixed(2)}</div>
                        </div>
                        <button onclick="window.deleteBranchTrial('${t.id}')" class="bg-red-50 hover:bg-red-100 text-red-500 p-2 rounded-lg transition-colors border border-red-100"><svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg></button>
                    </div>
                </div>`;
            });
        };


// ================= VIP GERİ SAYIM MOTORU =================
        let countdownInterval = null;

        function startVIPCountdown() {
            if (!loggedInStudent) return;

            const container = document.getElementById('vip-countdown-container');
            if (loggedInStudent.isTrial) {
                if (countdownInterval) clearInterval(countdownInterval);
                if (container) container.classList.add('hidden');
                return;
            }

            const titleEl = document.getElementById('countdown-lesson-title');
            const hoursEl = document.getElementById('cd-hours');
            const minutesEl = document.getElementById('cd-minutes');
            const secondsEl = document.getElementById('cd-seconds');
            const btnEl = document.getElementById('btn-enter-live-cd');
            
            
            

            if(countdownInterval) clearInterval(countdownInterval);
            
            // Öğrencinin aktif derslerini bul
            const myApts = sysAppointments.filter(a => a.attendees && a.attendees.includes(loggedInStudent.id));
            if(myApts.length === 0) {
                if(container) container.classList.add('hidden');
                return;
            }
            
            const now = Date.now();
            let upcomingApts = [];
            
            myApts.forEach(apt => {
                const aptTime = getAppointmentTimestamp(apt);
                const aptEndTime = aptTime + (75 * 60 * 1000);
                if (aptEndTime > now) {
                    upcomingApts.push({ ...apt, startTime: aptTime, endTime: aptEndTime });
                }
            });
            
            // Yaklaşanları süreye göre sırala (En yakını bul)
            upcomingApts.sort((a,b) => a.startTime - b.startTime);
            
            if(upcomingApts.length === 0) {
                if(container) container.classList.add('hidden');
                return;
            }
            
            const targetApt = upcomingApts[0]; // En yakın ders
            if(container) container.classList.remove('hidden');
            
            // Hocanın adını al
            let hocaAdi = "Furkan Hoca";
            if(targetApt.teacherId && targetApt.teacherId !== "furkan_admin") {
                const tObj = sysTeachers.find(x => x.id === targetApt.teacherId);
                if(tObj) hocaAdi = tObj.name.split(' ')[0] + " Hoca";
            }
            if(titleEl) titleEl.innerText = `${targetApt.type} (${hocaAdi})`;
            
// Her saniye geriye say
            countdownInterval = setInterval(() => {
                const currentTime = Date.now();
                const timeDiff = targetApt.startTime - currentTime;
                
                // Ekranda eksi saniye görünmemesi için zamanı 0'da tutma ayarı
                const displayDiff = timeDiff > 0 ? timeDiff : 0;
                
                const h = Math.floor(displayDiff / (1000 * 60 * 60));
                const m = Math.floor((displayDiff % (1000 * 60 * 60)) / (1000 * 60));
                const s = Math.floor((displayDiff % (1000 * 60)) / 1000);
                
                hoursEl.innerText = h.toString().padStart(2, '0');
                minutesEl.innerText = m.toString().padStart(2, '0');
                secondsEl.innerText = s.toString().padStart(2, '0');

                // Ders süresi tamamen bittiyse (75 dk geçtiyse) sayacı bir sonraki derse geçir
                if(currentTime > targetApt.endTime) {
                    clearInterval(countdownInterval);
                    startVIPCountdown();
                } 
                // Derse 15 dakikadan az kaldıysa veya ders başladıysa BUTONU AÇ
                else if(timeDiff <= 15 * 60 * 1000) {
                    btnEl.disabled = false;
                    btnEl.className = "w-full md:w-auto bg-green-500 hover:bg-green-600 text-white font-extrabold py-3 px-8 rounded-xl transition-all shadow-[0_0_20px_rgba(34,197,94,0.6)] transform hover:scale-105 whitespace-nowrap animate-pulse";
                    btnEl.innerText = timeDiff > 0 ? "🚀 Derse Katıl (Oda Açıldı)" : "🔴 Ders Devam Ediyor (Katıl)";
                } 
                // Hâlâ 15 dakikadan fazla vakit varsa buton kilitli kalsın
                else {
                    btnEl.disabled = true;
                    btnEl.className = "w-full md:w-auto bg-blue-500/30 text-blue-200 cursor-not-allowed font-bold py-3 px-8 rounded-xl transition-all border border-blue-400/30 whitespace-nowrap shadow-sm";
                    btnEl.innerText = "Zamanı Bekleniyor";
                }
            }, 1000);
        }



        


        let selectedAptId = null;
        let currentDisplayDate = new Date();
        const monthNames = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];

        function renderCalendar() {
            const year = currentDisplayDate.getFullYear();
            const month = currentDisplayDate.getMonth();
            const today = new Date(); today.setHours(0, 0, 0, 0); 
            
            document.getElementById('calendar-month-year').innerText = `${monthNames[month]} ${year}`;
            const firstDayIndex = new Date(year, month, 1).getDay(); 
            const startDay = firstDayIndex === 0 ? 6 : firstDayIndex - 1; 
            const daysInMonth = new Date(year, month + 1, 0).getDate();
            
            const calendarDays = document.getElementById('calendar-days');
            calendarDays.innerHTML = '';

            for (let i = 0; i < startDay; i++) { calendarDays.innerHTML += `<div></div>`; }
            for (let i = 1; i <= daysInMonth; i++) {
                const dayDate = new Date(year, month, i);
                const dateStr = `${i} ${monthNames[month]}`;
                if (dayDate < today) { calendarDays.innerHTML += `<div class="p-2.5 rounded-xl bg-gray-50 text-gray-300 line-through">${i}</div>`; } 
                else { 
                    calendarDays.innerHTML += `<div onclick="selectDay(this, '${dateStr}', false, ${dayDate.getTime()})" class="day-btn p-2.5 rounded-xl hover:bg-blue-100 text-[#1A365D] font-extrabold cursor-pointer border shadow-sm">${i}</div>`; 
                }
            }
        }

        function changeMonth(offset) {
            currentDisplayDate.setMonth(currentDisplayDate.getMonth() + offset);
            renderCalendar();
            resetTimeSelection();
        }

        

        function resetTimeSelection() {
            selectedAptId = null;
            document.getElementById('time-selection').classList.add('hidden');
            let confirmBtn = document.getElementById('confirm-appointment-btn');
            confirmBtn.disabled = true; confirmBtn.className = "w-full mt-6 bg-gray-300 text-gray-500 font-bold py-4 rounded-xl cursor-not-allowed text-lg";
        }

       function selectDay(element, dateText, isAutoRender=false, timestamp=0) {
            document.getElementById('selected-date-text').innerText = dateText;
            const slotsContainer = document.getElementById('dynamic-time-slots');
            slotsContainer.innerHTML = '';
            
           const today = new Date();
            const currentMins = today.getHours() * 60 + today.getMinutes();

            let selectedD;
            if (timestamp) {
                selectedD = new Date(timestamp);
            } else {
                const dayParts = dateText.split(' ');
                const d = parseInt(dayParts[0], 10);
                const m = monthNames.indexOf(dayParts[1]);
                selectedD = new Date(currentDisplayDate.getFullYear(), m, d);
            }

            const isToday = selectedD.toDateString() === today.toDateString();
            const selectedISO = `${selectedD.getFullYear()}-${String(selectedD.getMonth() + 1).padStart(2, '0')}-${String(selectedD.getDate()).padStart(2, '0')}`;

            const dayAppointments = sysAppointments.filter(a =>
                (a.dateISO ? a.dateISO === selectedISO : a.date === dateText) &&
                (a.teacherId === loggedInStudent.mathTeacherId || a.teacherId === loggedInStudent.coachId)
            );

            if(dayAppointments.length === 0) {
                slotsContainer.innerHTML = `<div class="border-2 border-dashed py-6 px-4 bg-gray-50 text-center text-sm text-gray-500 rounded-xl">Bu tarih için randevu bulunmuyor.</div>`;
            } else {
               dayAppointments.forEach(a => {
                    const isFull = a.booked >= a.capacity;
                    const [aptH, aptM] = (a.time || '00:00').split(':').map(n => parseInt(n, 10) || 0);
                    const aptTotalMins = aptH * 60 + aptM;
                    const isPastToday = isToday && (aptTotalMins <= currentMins);

                    let hocaAdi = "Furkan Hoca";
                    if(a.teacherId && a.teacherId !== "furkan_admin") {
                        const tObj = sysTeachers.find(x => x.id === a.teacherId);
                        if(tObj) hocaAdi = tObj.name;
                    }

                    if(isFull || isPastToday) {
                        const statusText = isPastToday ? "SÜRESİ GEÇTİ" : "DOLU";
                        slotsContainer.innerHTML += `<button type="button" disabled class="w-full flex flex-col items-start py-3 px-5 bg-gray-100 rounded-xl text-gray-400 cursor-not-allowed shadow-inner border border-gray-200 mb-2">
                            <div class="flex justify-between w-full"><span class="line-through font-bold">${escapeHtml(a.time || '')}</span><span class="text-[10px] font-bold border border-gray-300 px-2 py-1 rounded shadow-sm">${statusText}</span></div>
                            <span class="text-[10px] mt-1 italic">${escapeHtml(hocaAdi)}</span>
                        </button>`;
                    } else {
                        slotsContainer.innerHTML += `<button type="button" onclick="selectTime(this, '${escapeJsStr(a.id)}')" class="time-btn w-full flex flex-col items-start py-3 px-5 border-2 hover:bg-blue-50 rounded-xl text-[#1A365D] bg-white shadow-sm transition-colors mb-2 cursor-pointer">
                            <div class="flex justify-between w-full"><span class="font-extrabold">${escapeHtml(a.time || '')}</span><span class="text-[10px] bg-blue-100 px-2 py-1 rounded-md font-bold shadow-sm">${a.capacity - a.booked} YER KALDI</span></div>
                            <span class="text-[10px] text-gray-500 mt-1 font-semibold border-t border-gray-100 pt-1 w-full text-left">👨‍🏫 ${escapeHtml(hocaAdi)}</span>
                        </button>`;
                    }
                });
            }
            document.getElementById('time-selection').classList.remove('hidden');
            if(!isAutoRender) {
                document.querySelectorAll('.day-btn').forEach(b => { b.classList.remove('bg-[#1A365D]', 'text-white'); });
                if(element) element.classList.add('bg-[#1A365D]', 'text-white');
                selectedAptId = null;
                let confirmBtn = document.getElementById('confirm-appointment-btn');
                confirmBtn.disabled = true; confirmBtn.className = "w-full mt-6 bg-gray-300 text-gray-500 font-bold py-4 rounded-xl cursor-not-allowed text-lg";
            }
        }

// MERKEZİ ÖĞRENCİ FİLTRESİ (Türkçe Karakter Korumalı & Kurşun Geçirmez)
        window.getFilteredStudentsForCurrentUser = function() {
            if (!Array.isArray(sysStudents)) return [];

            // 1. Kurucu Yönetici ise HİÇBİR FİLTRE UYGULAMA, hepsini göster
            const isAdmin = (typeof isFounderAdmin !== 'undefined' && isFounderAdmin === true);
            if (isAdmin) return sysStudents;

            // 2. Öğretmen girişi kontrolü
            const savedTid = sessionStorage.getItem("balmath_teacher");
            let activeTeacher = (typeof loggedInTeacher !== 'undefined' && loggedInTeacher) ? loggedInTeacher : null;
            
            if (!activeTeacher && savedTid && Array.isArray(sysTeachers) && sysTeachers.length > 0) {
                activeTeacher = sysTeachers.find(x => x.id === savedTid) || null;
                if (activeTeacher) loggedInTeacher = activeTeacher;
            }

            // Öğretmen oturumu var ama öğretmenler henüz Firebase'den yüklenmediyse bekle
            if (savedTid && !activeTeacher) return [];

            // 3. Giriş yapan kişi Öğretmen ise branşına ve atamasına göre filtrele
            if (activeTeacher) {
                const teacherBranch = (activeTeacher.branch || "").toLocaleLowerCase('tr-TR');
                const isCoach = teacherBranch.includes("koç") || teacherBranch.includes("pdr") || teacherBranch.includes("rehber");

                return sysStudents.filter(s => {
                    const pkg = (s.package || "").toLocaleLowerCase('tr-TR').trim();

                    if (isCoach) {
                        // Öğrenci SADECE matematik alıyorsa koça gösterme
                        if (pkg.includes("sadece mat")) return false;
                        // Bu koça mı atanmış?
                        return (s.coachId === activeTeacher.id) || (s.coach === activeTeacher.name);
                    } else {
                        // Öğrenci SADECE koçluk alıyorsa matematikçiye gösterme
                        if (pkg.includes("sadece eğitim") || pkg.includes("sadece koç")) return false;
                        // Bu matematikçiye mi atanmış?
                        return (s.mathTeacherId === activeTeacher.id) || (s.mathTeacher === activeTeacher.name);
                    }
                });
            }

            return sysStudents;
        };

        // ÖĞRENCİ SEÇİM LİSTELERİNİ DOLDURAN MOTOR
        window.populateAdminTrialStudents = function() {
            const selectGeneral = document.getElementById('admin-trial-student-select');
            const selectBranch = document.getElementById('admin-branch-student-select');
            const selectTask = document.getElementById('task-student-select');
            
            const currentGeneralVal = selectGeneral ? selectGeneral.value : "";
            const currentBranchVal = selectBranch ? selectBranch.value : "";
            const currentTaskVal = selectTask ? selectTask.value : "";
            
            const visibleStudents = window.getFilteredStudentsForCurrentUser();
            
            let html = '<option value="">Öğrenci Seçin...</option>';
            visibleStudents.forEach(s => {
                html += `<option value="${escapeHtml(s.id)}">${escapeHtml(s.name)}</option>`;
            });
            
            if(selectGeneral) { 
                selectGeneral.innerHTML = html; 
                if(currentGeneralVal && visibleStudents.some(x => x.id === currentGeneralVal)) selectGeneral.value = currentGeneralVal; 
            }
            if(selectBranch) { 
                selectBranch.innerHTML = html; 
                if(currentBranchVal && visibleStudents.some(x => x.id === currentBranchVal)) selectBranch.value = currentBranchVal; 
            }
            if(selectTask) { 
                selectTask.innerHTML = html; 
                if(currentTaskVal && visibleStudents.some(x => x.id === currentTaskVal)) selectTask.value = currentTaskVal; 
            }
        };





        // YÖNETİCİ GENEL DENEME RENDER MOTORU (GÜVENLİ)
        window.renderAdminTrials = function() {
            const select = document.getElementById('admin-trial-student-select');
            const content = document.getElementById('admin-trial-content');
            const empty = document.getElementById('admin-trial-empty');
            
            if(!select || !content || !empty) return;
            
            if(select.value === "") {
                content.classList.add('hidden');
                empty.classList.remove('hidden');
            } else {
                empty.classList.add('hidden');
                content.classList.remove('hidden');
                
                const stdTrials = sysTrials.filter(t => t.studentId === select.value);
                
                drawLineChart('adminTrialChart', stdTrials, 'adminChartInstance');
                renderTrialListHtml('admin-trial-history', stdTrials, true);
            }
        };

        // YÖNETİCİ BRANŞ DENEMESİ RENDER MOTORU (GÜVENLİ)
        window.renderAdminBranchTrials = function() {
            const select = document.getElementById('admin-branch-student-select');
            const content = document.getElementById('admin-branch-trial-content');
            const empty = document.getElementById('admin-branch-trial-empty');
            
            if(!select || !content || !empty) return;
            
            if(select.value === "") {
                content.classList.add('hidden');
                empty.classList.remove('hidden');
                window.lastSelectedBranchStudent = null;
            } else {
                empty.classList.add('hidden');
                content.classList.remove('hidden');
                
                if (window.lastSelectedBranchStudent !== select.value) {
                    if(typeof window.updateAdminBranchFilter === 'function') {
                        window.updateAdminBranchFilter(select.value);
                    }
                    window.lastSelectedBranchStudent = select.value;
                }
                
                const filterEl = document.getElementById('admin-branch-filter');
                if(!filterEl) return;
                const subjectFilter = filterEl.value;
                const stdTrials = sysBranchTrials.filter(t => t.studentId === select.value);
                const chartTrials = stdTrials.filter(t => t.subject === subjectFilter);
                
                window.drawBranchChart('adminBranchTrialChart', chartTrials, 'adminBranchChartInstance');
                window.renderBranchTrialListHtml('admin-branch-trial-history', stdTrials);
            }
        };




        function selectTime(element, aptId) {
            document.querySelectorAll('.time-btn').forEach(b => { b.classList.remove('ring-4', 'ring-blue-300', 'bg-blue-50'); });
            element.classList.add('ring-4', 'ring-blue-300', 'bg-blue-50');
            selectedAptId = aptId;
            let confirmBtn = document.getElementById('confirm-appointment-btn');
            confirmBtn.disabled = false;
            confirmBtn.className = "w-full mt-6 bg-green-500 hover:bg-green-600 text-white font-extrabold py-4 rounded-xl transition-colors text-lg shadow-md transform hover:-translate-y-1";
            confirmBtn.innerText = "Randevuyu Kesinleştir";
        }

       function confirmAppointment() {
            const authUser = auth.currentUser;
            if (!loggedInStudent || !authUser) {
                alert("Randevu almak için oturumunuzun açık olması gerekir. Lütfen tekrar giriş yapın.");
                return;
            }
            if (!selectedAptId) return;

            if (loggedInStudent.isTrial) {
                blockTrialVipFeature('Ders Randevusu');
                return;
            }

            const studentUid = authUser.uid;
            const aptRef = db.collection("appointments").doc(selectedAptId);
            const confirmBtn = document.getElementById('confirm-appointment-btn');
            confirmBtn.innerText = "Kontrol Ediliyor...";
            confirmBtn.disabled = true;

            let bookedAptData = null;

            db.runTransaction((transaction) => {
                return transaction.get(aptRef).then((aptDoc) => {
                    if (!aptDoc.exists) throw new Error("Randevu silinmiş veya artık mevcut değil.");
                    const aptData = aptDoc.data();
                    bookedAptData = aptData;

                    const currentBooked = Number(aptData.booked) || 0;
                    const capacity = Number(aptData.capacity) || 1;
                    const currentAttendees = Array.isArray(aptData.attendees) ? aptData.attendees : [];

                    if (currentBooked >= capacity) throw new Error("Üzgünüz, siz işlemi yaparken kontenjan doldu.");
                    if (currentAttendees.includes(studentUid)) throw new Error("Bu derse zaten kayıtlısınız.");

                    const newBooked = currentBooked + 1;
                    const newAttendees = [...currentAttendees, studentUid];

                    transaction.update(aptRef, { booked: newBooked, attendees: newAttendees });
                });
            }).then(() => {

                if (bookedAptData) {
                    let targetEmail = CONFIG.adminEmail;
                    let targetName = "Furkan Hoca";
                    if (bookedAptData.teacherId && bookedAptData.teacherId !== "furkan_admin") {
                        const tObj = sysTeachers.find(t => t.id === bookedAptData.teacherId);
                        if (tObj && tObj.email) {
                            targetEmail = tObj.email;
                            targetName = tObj.name;
                        }
                    }
                    const dateLabel = bookedAptData.year ? `${bookedAptData.date} ${bookedAptData.year}` : (bookedAptData.date || "");
                    sendBalMathEmail({
                        toEmail: targetEmail,
                        toName: targetName,
                        fromName: loggedInStudent.name,
                        subject: `Yeni Ders Randevusu: ${loggedInStudent.name} (${dateLabel} ${bookedAptData.time || ""})`,
                        message:
                            `Merhaba ${targetName},\n\n` +
                            `${loggedInStudent.name} (${loggedInStudent.grade || "Öğrenci"}) takvimden yeni bir ders randevusu aldı:\n\n` +
                            `Ders Türü: ${bookedAptData.type || "Ders"}\n` +
                            `Tarih / Saat: ${dateLabel} - ${bookedAptData.time || ""}\n\n` +
                            `Randevu detaylarını panelden kontrol edebilirsin.`
                    });
                }

                alert("Harika! Randevunuz başarıyla kaydedildi.");
                resetTimeSelection();
                switchPanelTab('panel-dashboard');
                renderStudentDashboard();
            }).catch((err) => {
                console.error("Randevu alma hatası:", err);
                const msg = (err && err.code === 'permission-denied')
                    ? "Yetki hatası: Firestore 'appointments' güncelleme kuralı bu işleme izin vermiyor."
                    : (err?.message || err);
                alert(msg);
                confirmBtn.innerText = "Randevuyu Kesinleştir";
                confirmBtn.disabled = false;
                selectDay(null, document.getElementById('selected-date-text').innerText, true);
            });
        }





       function openLiveClassStudent() {

            if (!loggedInStudent) {
                alert("Canlı derse katılmak için önce giriş yapmalısınız.");
                return;
            }

            if (loggedInStudent.isTrial) {
                blockTrialVipFeature('Canlı Ders');
                return;
            }

            const now = Date.now();
            const myApts = sysAppointments.filter(a =>
                a.attendees && a.attendees.includes(loggedInStudent.id)
            );

            if (myApts.length === 0) {
                alert("Kayıtlı aktif bir ders randevunuz bulunmuyor. Önce 'Ders Randevusu Al' sekmesinden saat seçebilirsiniz.");
                return;
            }

            let activeApt = null;
            for (const apt of myApts) {
                const aptTime = getAppointmentTimestamp(apt);
                // Ders saatinden 15 dk önce açılır, başlangıçtan 75 dk sonrasına kadar açık kalır
                if (now >= (aptTime - 15 * 60 * 1000) && now <= (aptTime + 75 * 60 * 1000)) {
                    activeApt = apt;
                    break;
                }
            }

            if (!activeApt) {
                alert("Derse sadece randevu saatinizden 15 dakika önce ve ders bitimine kadar girebilirsiniz.");
                return;
            }

            const targetTeacherId = activeApt.teacherId || "furkan_admin";
            openBalMathLiveClass("room_" + targetTeacherId);
        }



// --- GÜNCELLENMİŞ: ÖĞRENCİ ÇÖZÜM ARŞİVLEME MOTORU ---
     function updateStudentSolutionBadge() {
            const solBadge = document.getElementById('student-sol-badge');
            if (!solBadge) return;
            const newSolCount = Array.isArray(sysStudentSolutions)
                ? sysStudentSolutions.filter(sol => !sol.isUnderstood).length
                : 0;
            if (newSolCount > 0) {
                solBadge.innerText = newSolCount;
                solBadge.classList.remove('hidden');
            } else {
                solBadge.classList.add('hidden');
            }
        }

        function studentDeleteSolution(solId) {
            if (!confirm("Bu soruyu tamamen anladığınızdan emin misiniz? Çözüm 'Anladığım Geçmiş Sorular' arşivine taşınacaktır.")) return;

            db.collection("solutions").doc(solId).update({
                isUnderstood: true
            }).then(() => {
                if (Array.isArray(sysStudentSolutions)) {
                    const target = sysStudentSolutions.find(s => s.id === solId);
                    if (target) target.isUnderstood = true;
                }
                updateStudentSolutionBadge();
                renderStudentSolutionsList();
            }).catch(err => {
                console.error("Çözüm güncelleme hatası:", err);
                alert("İşlem sırasında bir hata oluştu.");
            });
        }
// --- YÖNETİCİ ARŞİV VE GERİ ÇEKME MOTORU (AKILLI ÖĞRENCİ FİLTRELİ) ---
        window.sysAdminSolutions = [];

        function renderAdminArchive() {
            const pastContainer = document.getElementById('admin-past-solutions-list');
            const studentFilter = document.getElementById('admin-archive-student-select');
            if(!pastContainer) return; 

            // 1. Açılır menüyü (dropdown) öğrencilerle doldur (Seçimi koruyarak)
            if(studentFilter) {
                const currentVal = studentFilter.value;
               let visibleStudents = typeof window.getFilteredStudentsForCurrentUser === 'function' ? window.getFilteredStudentsForCurrentUser() : sysStudents;
                
                let optionsHtml = '<option value="all">Tüm Öğrenciler (Karışık)</option>';
                visibleStudents.forEach(st => {
                    optionsHtml += `<option value="${escapeHtml(st.id)}">${escapeHtml(st.name)}</option>`;
                });
                
                studentFilter.innerHTML = optionsHtml;
                // Daha önce seçili olan bir öğrenci varsa aynen seçili kalsın
                if(currentVal && Array.from(studentFilter.options).some(opt => opt.value === currentVal)) {
                    studentFilter.value = currentVal;
                } else {
                    studentFilter.value = 'all';
                }
            }

            // 2. Verileri Filtrele
            const selectedStudentId = studentFilter ? studentFilter.value : 'all';
            let filteredSolutions = window.sysAdminSolutions;
            
            // Eğer belirli bir öğrenci seçildiyse sadece onu getir
            if(selectedStudentId !== 'all') {
                filteredSolutions = window.sysAdminSolutions.filter(sol => sol.studentId === selectedStudentId);
            }
            // Eğer öğretmen giriş yaptıysa ve "Tüm Öğrenciler" seçiliyse, arşivde başkasının öğrencisini görmesini engelle
           else if (loggedInTeacher) {
                const myStudentIds = (typeof window.getFilteredStudentsForCurrentUser === 'function' ? window.getFilteredStudentsForCurrentUser() : sysStudents).map(s => s.id);
                filteredSolutions = filteredSolutions.filter(sol => myStudentIds.includes(sol.studentId));
            }

            // 3. Ekrana Çiz
            pastContainer.innerHTML = '';
            if(filteredSolutions.length === 0) {
                pastContainer.innerHTML = '<div class="text-center text-gray-400 font-medium py-10 border-2 border-dashed border-gray-200 rounded-xl">Seçili öğrenciye ait yüklenmiş bir çözüm bulunmuyor.</div>';
                return;
            }
            
            filteredSolutions.forEach(sol => {
                const foundStudent = sysStudents.find(s => s.id === sol.studentId);
                const displayName = foundStudent ? foundStudent.name : (sol.studentName || 'Bilinmeyen Öğrenci');

                let diffBadge = '';
                if(sol.difficulty) {
                    if(sol.difficulty === 'Kolay') diffBadge = '<span class="bg-green-100 text-green-700 text-[10px] font-extrabold px-2 py-1 rounded ml-2 uppercase tracking-widest border border-green-200">🟢 Kolay</span>';
                    else if(sol.difficulty === 'Orta') diffBadge = '<span class="bg-yellow-100 text-yellow-700 text-[10px] font-extrabold px-2 py-1 rounded ml-2 uppercase tracking-widest border border-yellow-200">🟡 Orta</span>';
                    else if(sol.difficulty === 'ÖSYM Tarzı') diffBadge = '<span class="bg-purple-100 text-purple-700 text-[10px] font-extrabold px-2 py-1 rounded ml-2 uppercase tracking-widest border border-purple-200 shadow-sm">🟣 ÖSYM Tarzı</span>';
                    else if(sol.difficulty === 'VIP Zor') diffBadge = '<span class="bg-red-100 text-red-700 text-[10px] font-extrabold px-2 py-1 rounded ml-2 uppercase tracking-widest border border-red-200 shadow-sm">🔴 VIP Zor</span>';
                }

                const qNumBadgeText = sol.questionNumber ? `Soru ${sol.questionNumber}` : 'Soru';
                const subjectText = sol.subject && sol.subject.trim() !== '' ? `Konu: ${sol.subject}` : 'Konu Belirtilmedi';
                const safeImg = sol.imageUrl ? safeUrl(sol.imageUrl) : '';
                const safeLink = sol.link ? safeUrl(sol.link) : '';

                pastContainer.innerHTML += `
                    <div class="p-5 bg-gray-50 border border-gray-200 rounded-2xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 hover:shadow-md transition-all">
                        <div class="flex items-center gap-4">
                            ${safeImg && safeImg !== '#' ? `<img src="${escapeHtml(safeImg)}" onclick="openImageModal('${escapeJsStr(safeImg)}')" alt="Soru Resmi" class="w-12 h-12 sm:w-16 sm:h-16 object-cover rounded-xl cursor-zoom-in border-2 border-blue-200 hover:scale-105 transition-all shadow-sm flex-shrink-0" title="Resmi Büyütmek İçin Tıkla">` : `<div class="w-12 h-12 sm:w-16 sm:h-16 bg-blue-50 rounded-xl flex items-center justify-center text-blue-300 border-2 border-blue-100 flex-shrink-0 text-2xl" title="Görsel Yok">🖼️</div>`}
                            <div class="flex flex-col gap-1.5">
                                <div class="flex items-center flex-wrap gap-2">
                                    <span class="font-extrabold text-[#1A365D] text-lg">${escapeHtml(displayName)}</span>
                                    ${diffBadge}
                                </div>
                                <div class="flex items-center gap-2 flex-wrap">
                                    <span class="bg-gray-800 text-white text-xs font-bold px-2.5 py-1 rounded-md shadow-sm">${qNumBadgeText}</span>
                                    <span class="text-gray-600 font-semibold text-sm bg-white px-3 py-1 rounded-md border border-gray-200 shadow-sm">${escapeHtml(subjectText)}</span>
                                </div>
                            </div>
                        </div>
                        <div class="flex flex-col sm:flex-row items-center gap-2 w-full sm:w-auto mt-2 sm:mt-0">
                            ${safeLink && safeLink !== '#' ? `
                            <button type="button" onclick="window.open('${escapeJsStr(safeLink)}', '_blank', 'noopener,noreferrer')" class="bg-blue-100 text-blue-700 hover:bg-blue-200 font-bold px-4 py-3 rounded-xl text-sm border border-blue-300 transition-colors w-full sm:w-auto flex-shrink-0 shadow-sm cursor-pointer">
                                ▶ Çözümü İzle
                            </button>
                            ` : ''}
                            <button type="button" onclick="adminDeleteSolution('${escapeJsStr(sol.id)}')" class="bg-red-100 text-red-700 hover:bg-red-200 font-bold px-4 py-3 rounded-xl text-sm border border-red-300 transition-colors w-full sm:w-auto flex-shrink-0 shadow-sm cursor-pointer">
                                ✖ Çözümü Geri Çek (Sil)
                            </button>
                        </div>
                    </div>
                `;
            });
        }

       

function adminDeleteSolution(id) {
            if(confirm("DİKKAT: Bu çözümü sildiğinizde öğrencinin ekranından da ANINDA silinecektir. Emin misiniz?")) {
                db.collection("solutions").doc(id).get().then(doc => {
                    if(doc.exists) {
                        const studentId = doc.data().studentId;
                        
                        db.collection("solutions").doc(id).delete().then(() => {
                            // Silme işleminden sonra oluşturduğumuz Global Domino'yu tetikle!
                            if(typeof runDominoEngine === 'function') {
                                runDominoEngine(studentId);
                            }
                        });
                    } else {
                        db.collection("solutions").doc(id).delete();
                    }
                }).catch(error => console.error("Silme hatası:", error));
            }
        }        
        // YENİ EKLENEN: SIKÇA SORULAN SORULAR AÇILIR KAPANIR MOTORU
        function toggleFaq(id) {
            const el = document.getElementById(id);
            const icon = document.getElementById(id + '-icon');
            if (el.classList.contains('hidden')) {
                el.classList.remove('hidden');
                icon.style.transform = 'rotate(180deg)';
            } else {
                el.classList.add('hidden');
                icon.style.transform = 'rotate(0deg)';
            }
        }

// YENİ EKLENEN: İSTATİSTİK SAYAÇ ANİMASYONU MOTORU
        document.addEventListener('DOMContentLoaded', () => {
            const counters = document.querySelectorAll('.stat-counter');
            const observer = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if(entry.isIntersecting) {
                        const target = +entry.target.getAttribute('data-target');
                        let count = 0;
                        const inc = target / 50; 
                        const updateCount = () => {
                            count += inc;
                            if(count < target) { entry.target.innerText = Math.ceil(count); setTimeout(updateCount, 30); } 
                            else { entry.target.innerText = target; }
                        };
                        updateCount();
                        observer.unobserve(entry.target);
                    }
                });
            }, { threshold: 0.5 });
            counters.forEach(counter => observer.observe(counter));
        });


// ================= ÖDEV VE GÖREV MOTORU =================
        let sysTasks = [];

        

       // 2. Görev Atama (Yönetici/Koç) - KİMLİK ETİKETLİ
        window.assignTask = function(event) {
            event.preventDefault();
            const studentId = document.getElementById('task-student-select').value;
            const desc = document.getElementById('task-desc').value.trim();
            if(!studentId || !desc) return;

            const btn = event.target.querySelector('button[type="submit"]');
            const originalText = btn.innerText;
            btn.disabled = true; btn.innerText = "Atanıyor...";

            // YENİ: Görevi kimin verdiğini tespit et ve formatla
            let assignerInfo = "Yönetici";
            if (typeof loggedInTeacher !== 'undefined' && loggedInTeacher) {
                assignerInfo = `${loggedInTeacher.name} (${loggedInTeacher.branch || "Öğretmen"})`;
            } else if (typeof isFounderAdmin !== 'undefined' && isFounderAdmin) {
                assignerInfo = "Kurucu / Yönetici";
            }

            db.collection("tasks").add({
                studentId: studentId,
                desc: desc,
                completed: false,
                assigner: assignerInfo, // Görevi verenin kimlik etiketi eklendi!
                timestamp: firebase.firestore.FieldValue.serverTimestamp()
            }).then(() => {
                document.getElementById('task-desc').value = '';
                btn.disabled = false; btn.innerText = originalText;
            }).catch(err => {
                console.error(err);
                alert("Görev atanırken hata oluştu.");
                btn.disabled = false; btn.innerText = originalText;
            });
        };

       // 3. Görevleri Listele (Yönetici/Koç) - KİMLİK GÖSTERİMLİ
        window.renderAdminTasks = function() {
            const studentId = document.getElementById('task-student-select').value;
            const listEl = document.getElementById('admin-tasks-list');
            if(!listEl) return;

            if(!studentId) {
                listEl.innerHTML = '<div class="text-center py-6 border-2 border-dashed border-gray-200 rounded-xl bg-gray-50 text-gray-500 font-medium">Lütfen yukarıdan bir öğrenci seçin.</div>';
                return;
            }

            const studentTasks = sysTasks.filter(t => t.studentId === studentId);
            if(studentTasks.length === 0) {
                listEl.innerHTML = '<div class="text-center text-gray-400 py-6 border-2 border-dashed border-gray-200 rounded-xl bg-gray-50 font-medium">Bu öğrenciye atanmış görev bulunmuyor.</div>';
                return;
            }

            let html = '';
            studentTasks.forEach(t => {
                const lineThrough = t.completed ? 'line-through text-gray-400' : 'text-gray-800';
                const bgClass = t.completed ? 'bg-green-50 border-green-200' : 'bg-white border-gray-200';
                const icon = t.completed ? '<svg class="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M5 13l4 4L19 7"></path></svg>' : '';
                const iconBg = t.completed ? 'bg-green-500' : 'bg-gray-200';
                const dateStr = t.timestamp ? new Date(t.timestamp.toMillis()).toLocaleDateString('tr-TR') : 'Az önce';
                
                // Eskiden atanmış kimliği olmayan görevler için varsayılan değer
                const assignerName = t.assigner ? t.assigner : "Sistem / Yönetici";
                
                html += `
                <div class="flex items-center justify-between p-4 border ${bgClass} rounded-xl shadow-sm transition-all mb-2">
                    <div class="flex items-center gap-4">
                        <div class="w-6 h-6 rounded-full flex items-center justify-center ${iconBg}">${icon}</div>
                       <div>
                            <p class="font-bold ${lineThrough}">${escapeHtml(t.desc)}</p>
                            <p class="text-[10px] uppercase tracking-widest text-gray-400 font-bold mt-1">
                                Atanma: ${dateStr} <span class="mx-1 text-gray-300">|</span> Veren: <span class="text-blue-500">${escapeHtml(assignerName)}</span>
                            </p>
                        </div>
                    </div>
                    <button onclick="window.deleteTask('${t.id}')" class="text-red-400 hover:text-red-600 p-2 transition-colors" title="Görevi Sil"><svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg></button>
                </div>`;
            });
            listEl.innerHTML = html;
        };

       // 4. Görev Silme (Yönetici)
        window.deleteTask = function(taskId) {
            if(confirm("Bu görevi silmek istediğinize emin misiniz?")) {
                db.collection("tasks").doc(taskId).delete()
                    .catch(err => { console.error("Görev silme hatası:", err); alert("Görev silinirken bir hata oluştu."); });
            }
        };

      // 5. Görevleri Listele (Öğrenci) - VİP TASARIM VE KİMLİK GÖSTERİMLİ
        window.renderStudentTasks = function() {
            if(!loggedInStudent) return;
            const listEl = document.getElementById('student-tasks-list');
            if(!listEl) return;

            const myTasks = sysTasks.filter(t => t.studentId === loggedInStudent.id);
            const taskBadge = document.getElementById('student-tasks-badge');
            if (taskBadge) {
                const pendingTasksCount = myTasks.filter(t => !t.completed).length;
                if (pendingTasksCount > 0) {
                    taskBadge.innerText = pendingTasksCount;
                    taskBadge.classList.remove('hidden');
                } else {
                    taskBadge.classList.add('hidden');
                }
            }
            if (typeof updateStudentDashboardStats === 'function') updateStudentDashboardStats();
            
            if(myTasks.length === 0) {
                listEl.innerHTML = `
                <div class="flex flex-col items-center justify-center py-10 border-2 border-dashed border-gray-200 rounded-3xl bg-gray-50">
                    <div class="w-16 h-16 bg-white rounded-full shadow-sm flex items-center justify-center mb-4">
                        <svg class="w-8 h-8 text-yellow-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z"></path></svg>
                    </div>
                    <p class="text-gray-500 font-bold text-lg">Şu an aktif bir görevin yok.</p>
                    <p class="text-gray-400 text-sm mt-1">Hocaların sana görev atadığında burada görünecek.</p>
                </div>`;
                return;
            }

            let html = '';
            myTasks.forEach(t => {
                const isChecked = t.completed ? 'checked' : '';
                const cardClass = t.completed 
                    ? 'bg-gradient-to-r from-green-50 to-white border-green-200 opacity-80' 
                    : 'bg-white border-gray-200 hover:border-yellow-300 hover:shadow-lg transform hover:-translate-y-1';
                
                const textClass = t.completed ? 'line-through text-gray-400' : 'text-gray-800';
                const dateStr = t.timestamp ? new Date(t.timestamp.toMillis()).toLocaleDateString('tr-TR') : 'Yeni';
                
                // Eskiden atanmış kimliği olmayan görevler için varsayılan değer
                const assignerName = t.assigner ? t.assigner : "Sistem / Yönetici";
                const assignerColor = t.assigner && t.assigner.includes("Koç") ? "text-purple-500" : "text-blue-500";
                
                html += `
                <label class="group relative flex items-center p-5 md:p-6 border ${cardClass} rounded-2xl cursor-pointer transition-all duration-300 mb-4 overflow-hidden">
                    
                    <div class="flex-shrink-0 mr-5 relative">
                        <input type="checkbox" ${isChecked} onchange="window.toggleTaskComplete('${t.id}', this.checked)" class="peer absolute w-full h-full opacity-0 cursor-pointer z-10 left-0 top-0">
                        <div class="w-8 h-8 rounded-full border-2 flex items-center justify-center transition-all duration-300 ${t.completed ? 'border-green-500 bg-green-500' : 'border-gray-300 bg-white group-hover:border-yellow-400'}">
                            <svg class="w-5 h-5 text-white ${t.completed ? 'opacity-100 scale-100' : 'opacity-0 scale-50'} transition-all duration-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M5 13l4 4L19 7"></path>
                            </svg>
                        </div>
                    </div>

                    <div class="flex-1 pr-16 md:pr-24">
                        <h4 class="text-lg md:text-xl font-extrabold ${textClass} transition-colors duration-300">${escapeHtml(t.desc)}</h4>
                        <p class="text-xs font-semibold text-gray-400 mt-1.5 flex items-center gap-1.5 flex-wrap">
                            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>
                            Eklenme: ${dateStr}
                            <span class="mx-1 text-gray-300 font-black">·</span>
                            <svg class="w-3.5 h-3.5 ${assignerColor}" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path></svg>
                            <span class="${assignerColor}">${escapeHtml(assignerName)}</span>
                        </p>
                    </div>

                    ${t.completed ? `
                    <div class="absolute right-4 top-1/2 -translate-y-1/2">
                        <span class="bg-green-100 text-green-700 text-[10px] font-black px-3 py-1.5 rounded-full uppercase tracking-widest border border-green-200 shadow-sm">Bitti</span>
                    </div>` : ''}
                </label>`;
            });
            listEl.innerHTML = html;
        };



// 6. Görevi Tamamla (Öğrenci Tik Atınca)
        window.toggleTaskComplete = function(taskId, isCompleted) {
            db.collection("tasks").doc(taskId).update({
                completed: isCompleted,
                completedAt: isCompleted ? firebase.firestore.FieldValue.serverTimestamp() : null
            }).catch(err => {
                console.error("Görev işaretlenirken hata:", err);
            });
        };


      // ================= 3 GÜNLÜK ÜCRETSİZ DENEME KAYIT MOTORU =================
        async function registerTrialStudent(event) {
            event.preventDefault();

            const name = document.getElementById('trial-reg-name').value.trim();
            const grade = document.getElementById('trial-reg-grade').value;
            const rawEmail = document.getElementById('trial-reg-email').value.trim();
            const email = rawEmail.toLowerCase();
            const password = document.getElementById('trial-reg-password').value.trim();
            const btn = document.getElementById('btn-trial-reg-submit');

            if (!name || !email || password.length < 6) {
                alert("Lütfen tüm alanları eksiksiz doldurun ve en az 6 karakterli bir şifre belirleyin.");
                return;
            }

            btn.disabled = true;
            btn.innerText = "Hesap Oluşturuluyor...";

            // Aynı tarayıcıda açık bir oturum varsa önce temizle (study_room yetki uyarısını önler)
            if (auth.currentUser || loggedInStudent || loggedInTeacher || isFounderAdmin) {
                await logout(true);
            }

            let createdUser = null;

            try {
                await auth.setPersistence(firebase.auth.Auth.Persistence.SESSION);
                const cred = await auth.createUserWithEmailAndPassword(email, password);
                createdUser = cred.user;
                const uid = createdUser.uid;

                const now = Date.now();
                const trialDurationMs = TRIAL_DURATION_DAYS * 24 * 60 * 60 * 1000;

                await db.collection("students").doc(uid).set({
                    name: name,
                    email: email,
                    authUid: uid,
                    parentEmail: "",
                    studentPhone: "",
                    parentPhone: "",
                    grade: grade,
                    package: `Full VIP (${TRIAL_DURATION_DAYS} Günlük Deneme)`,
                    mathTeacherId: "furkan_admin",
                    coachId: "furkan_admin",
                    deleted: false,
                    totalQs: 0,
                    createdAt: new Date().toISOString(),
                    isFirstLogin: false,
                    isTrial: true,
                    trialExpiresAt: now + trialDurationMs
                });

                await auth.signOut();

                // 1) Kurucuya yeni deneme öğrencisi bildirimi
                sendBalMathEmail({
                    toEmail: CONFIG.adminEmail,
                    toName: "Furkan Hoca",
                    fromName: name,
                    subject: `Yeni Deneme Kaydı: ${name} (${grade})`,
                    message:
                        `Merhaba Furkan Hocam,\n\n` +
                        `Sisteme yeni bir ${TRIAL_DURATION_DAYS} günlük ücretsiz deneme öğrencisi kaydoldu:\n\n` +
                        `Öğrenci: ${name}\n` +
                        `Sınıf: ${grade}\n` +
                        `E-posta: ${email}\n\n` +
                        `Öğrenci listesinden hesabını görüntüleyebilirsin.`
                });

                // 2) Öğrenciye "Hoş Geldin" maili
                sendBalMathEmail({
                    toEmail: email,
                    toName: name,
                    fromName: "BalMath Akademi",
                    subject: `BalMath Akademi'ye Hoş Geldin, ${name}!`,
                    message:
                        `Merhaba ${name},\n\n` +
                        `${TRIAL_DURATION_DAYS} günlük ücretsiz deneme hesabın başarıyla oluşturuldu!\n\n` +
                        `Deneme süren boyunca panelinde şunları hemen kullanabilirsin:\n` +
                        `• ${TRIAL_MAX_QUESTIONS} adet örnek video soru çözümü\n` +
                        `• Sessiz Kütüphane ve Odak Sayacı\n` +
                        `• Genel & Branş Deneme Net Analizi\n\n` +
                        `Kayıt olduğun e-posta ve şifrenle aşağıdaki butondan hemen giriş yapabilirsin. İyi çalışmalar!`
                });

                alert(`Tebrikler! ${TRIAL_DURATION_DAYS} günlük ücretsiz deneme hesabınız oluşturuldu. Şimdi belirlediğiniz e-posta ve şifre ile giriş yapabilirsiniz.`);
                event.target.reset();

                navigateTo('login');
                const loginEmailInput = document.getElementById('login-username');
                if (loginEmailInput) loginEmailInput.value = email;
            } catch (err) {
                console.error("Deneme kayıt hatası:", err);
                if (createdUser) {
                    try { await createdUser.delete(); } catch (_) {}
                }
                if (err.code === 'auth/email-already-in-use') {
                    alert("Bu e-posta adresi sistemde zaten kayıtlı. Lütfen giriş ekranından giriş yapın veya farklı bir e-posta kullanın.");
                } else if (err.code === 'auth/invalid-email') {
                    alert("Lütfen geçerli bir e-posta adresi girin.");
                } else if (err.code === 'auth/weak-password') {
                    alert("Şifreniz en az 6 karakter olmalıdır.");
                } else {
                    alert("Kayıt sırasında bir bağlantı hatası oluştu. Lütfen tekrar deneyin.");
                }
            } finally {
                btn.disabled = false;
                btn.innerText = "Hesabı Oluştur ve Giriş Ekranına Git";
            }
        }


       

        


        // ================= DENEME ALANINA TAM HİZALI KAYDIRMA =================
       function scrollToTrialAndOpen(focusInput = false) {
            const bannerBox = document.getElementById('trial-banner-box') || document.getElementById('trial-register-box');
            const formBox = document.getElementById('trial-register-box');

            if (formBox) {
                formBox.classList.remove('hidden');
            }

            if (bannerBox) {
                bannerBox.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }

            if (focusInput) {
                setTimeout(() => {
                    const firstInput = document.getElementById('trial-reg-name') || (formBox ? formBox.querySelector('input, select') : null);
                    if (firstInput) firstInput.focus({ preventScroll: true });
                }, 400);
            }
        }


     // ================= KARMA NET SİMÜLATÖRÜ + MİNİ CHECK-UP =================
        function updateComboPlanner() {
            const curEl = document.getElementById('combo-current-net');
            const tgtEl = document.getElementById('combo-target-net');
            const botEl = document.getElementById('combo-bottleneck');
            const rhyEl = document.getElementById('combo-rhythm');
            const stkEl = document.getElementById('combo-stuck');

            const currentNet = Math.max(0, parseFloat(curEl ? curEl.value : 15) || 0);
            const targetNet = Math.max(0, parseFloat(tgtEl ? tgtEl.value : 30) || 0);
            const diff = targetNet - currentNet;
            const positiveDiff = Math.max(0, diff);

            const weeklyQuestions = Math.min(1200, Math.max(200, Math.round((250 + positiveDiff * 13.5) / 10) * 10));

            const diffEl = document.getElementById('combo-net-diff');
            const qEl = document.getElementById('combo-weekly-q');
            if (diffEl) {
                diffEl.textContent = diff > 0
                    ? `+${diff.toFixed(2).replace(/\.00$/, '')} Net`
                    : 'Koruma & Hız';
            }
            if (qEl) qEl.textContent = `${weeklyQuestions} Soru`;

            const bottleneck = botEl ? botEl.value : 'concepts';
            const rhythm = rhyEl ? rhyEl.value : 'semi';
            const stuck = stkEl ? stkEl.value : 'skip';

            const profileMap = {
                concepts: {
                    title: 'Tanım ve Kavram Mantığı Odaklı Plan',
                    badge: 'Odak: Kavram Mantığı',
                    base: 'Temel tanım ve ilişkileri netleştirerek başlayacağız.'
                },
                questions: {
                    title: 'Soru Analizi ve Kurgulama Odaklı Plan',
                    badge: 'Odak: Soru Kurgusu',
                    base: 'Soru metnini doğru modele çevirme ve adım kurma pratiğine odaklanacağız.'
                },
                careless: {
                    title: 'Dikkat ve Kontrol Odaklı Plan',
                    badge: 'Odak: Hata Azaltma',
                    base: 'Hazır netlerin kaçmasını önlemek için kontrol ve tempo adımları kuracağız.'
                },
                rhythm: {
                    title: 'Düzen ve Takip Odaklı Plan',
                    badge: 'Odak: İstikrar',
                    base: 'Günlük/haftalık görev takibiyle istikrarlı bir çalışma ritmi oturtacağız.'
                }
            };

            const rhythmMap = {
                irregular: 'İlk hafta her gün kısa ama sabit bir çalışma saati koyarak',
                semi: 'Mevcut düzenine net görev takibi ekleyerek',
                structured: 'Planlı yapını sistemli takip ile destekleyerek'
            };

            const stuckMap = {
                skip: 'çözemediğin soruları biriktirmeden inceleyip',
                video: 'çözüm videolarını pasif izlemek yerine kendi denemelerinle pekiştirip',
                ask: 'takıldığın sorularda vakit kaybetmeden destek alıp'
            };

            const chosen = profileMap[bottleneck] || profileMap.concepts;
            const titleEl = document.getElementById('combo-profile-title');
            const badgeEl = document.getElementById('combo-profile-badge');
            const sumEl = document.getElementById('combo-summary-text');

            if (titleEl) titleEl.textContent = chosen.title;
            if (badgeEl) badgeEl.textContent = chosen.badge;
            if (sumEl) {
                const introText = diff > 0
                    ? `${currentNet} netten ${targetNet} nete çıkmak için haftada ~${weeklyQuestions} soru hedefiyle ilerleyebilirsin.`
                    : `${currentNet} net seviyeni koruyup hız ve istikrarını artırmak için haftada ~${weeklyQuestions} soru hedefiyle ilerleyebilirsin.`;
                sumEl.textContent = `${introText} ${chosen.base} ${rhythmMap[rhythm] || ''} ${stuckMap[stuck] || ''} ilk 3 günde paneli test edebilirsin.`;
            }
        }


        updateComboPlanner();
        window.addEventListener('DOMContentLoaded', updateComboPlanner);
        setTimeout(updateComboPlanner, 200);