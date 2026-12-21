(function () {
    const LETTERS = ["A", "B", "C", "D"];
    const STORAGE_KEY_WRONG = "metro_isare_wrong_ids_v1";
    const STORAGE_KEY_BEST = "metro_isare_best_score_v1";
    const STORAGE_KEY_SOUND = "metro_isare_sound_on_v1";

    const questionsData = window.questionsData || [];
    const TOPICS_DATA = window.TOPICS_DATA || [];
    const CAT_LABELS = window.CAT_LABELS || {
        signalling: "İşarəvermə (1–180)",
        tunnel_safety: "Tunelə keçid, ƏM və YTX (181–305)"
    };

    let currentCategory = "all";

    const tabQ = document.getElementById("tabQuestions");
    const allTitle = document.getElementById("startAllTitle");
    const allCatBtn = document.querySelector('[data-cat="all"]');
    if (tabQ) tabQ.textContent = `Suallar (${questionsData.length})`;
    if (allTitle) allTitle.textContent = `Bütün suallar (${questionsData.length})`;
    if (allCatBtn) allCatBtn.textContent = `Hamısı (${questionsData.length})`;

    let audioCtx = null;
    let soundEnabled = true;
    try {
        if (localStorage.getItem(STORAGE_KEY_SOUND) === "0") soundEnabled = false;
    } catch (e) {}

    function ensureAudioCtx() {
        if (!audioCtx) {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (AC) audioCtx = new AC();
        }
        if (audioCtx && audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
    }
    function playTone(freq, duration = 0.14, type = "sine", gainVal = 0.12, delay = 0) {
        if (!soundEnabled) return;
        ensureAudioCtx();
        if (!audioCtx) return;
        try {
            const now = audioCtx.currentTime + delay;
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.type = type;
            osc.frequency.setValueAtTime(freq, now);
            gain.gain.setValueAtTime(0.001, now);
            gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.015);
            gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            osc.start(now);
            osc.stop(now + duration + 0.02);
        } catch (e) {}
    }
    function playCorrectSound() {
        playTone(523.25, 0.12, "triangle", 0.12, 0);
        playTone(659.25, 0.12, "triangle", 0.12, 0.07);
        playTone(783.99, 0.2, "triangle", 0.13, 0.14);
    }
    function playWrongSound() {
        playTone(220, 0.18, "sawtooth", 0.1, 0);
        playTone(165, 0.28, "sawtooth", 0.1, 0.12);
    }
    function playTickSound() { playTone(880, 0.045, "square", 0.04, 0); }
    function playFinishSound() {
        playTone(523.25, 0.12, "triangle", 0.12, 0);
        playTone(659.25, 0.12, "triangle", 0.12, 0.1);
        playTone(783.99, 0.12, "triangle", 0.12, 0.2);
        playTone(1046.5, 0.3, "triangle", 0.14, 0.3);
    }
    function updateSoundButtons() {
        const btn = document.getElementById("soundToggleBtn");
        if (btn) btn.textContent = soundEnabled ? "🔊 Səs: ON" : "🔇 Səs: OFF";
    }
    document.getElementById("soundToggleBtn")?.addEventListener("click", () => {
        soundEnabled = !soundEnabled;
        try { localStorage.setItem(STORAGE_KEY_SOUND, soundEnabled ? "1" : "0"); } catch (e) {}
        updateSoundButtons();
        if (soundEnabled) playTickSound();
    });

    function getRank(points) {
        if (points >= 1200) return "H";
        if (points >= 900) return "HS";
        if (points >= 650) return "HSRM";
        if (points >= 450) return "HSMM";
        if (points >= 250) return "HSM";
        return "HSPN";
    }
    function getBestScore() {
        try {
            const v = parseInt(localStorage.getItem(STORAGE_KEY_BEST) || "0", 10);
            return Number.isFinite(v) && v > 0 ? v : 0;
        } catch (e) { return 0; }
    }
    function saveBestScore(val) {
        const best = getBestScore();
        if (val > best) {
            try { localStorage.setItem(STORAGE_KEY_BEST, String(val)); } catch (e) {}
            return val;
        }
        return best;
    }
    function getWrongIds() {
        try {
            const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY_WRONG) || "[]");
            return Array.isArray(parsed) ? parsed : [];
        } catch (e) { return []; }
    }
    function saveWrongIds(ids) {
        try {
            localStorage.setItem(STORAGE_KEY_WRONG, JSON.stringify([...new Set(ids)].sort((a, b) => a - b)));
        } catch (e) {}
        updateWrongBadges();
    }
    function addWrongId(id) {
        const ids = getWrongIds();
        if (!ids.includes(id)) { ids.push(id); saveWrongIds(ids); }
    }
    function removeWrongId(id) { saveWrongIds(getWrongIds().filter(x => x !== id)); }

    function updateWrongBadges() {
        const count = getWrongIds().length;
        const hint = document.getElementById("wrongCountHint");
        const badgeSetup = document.getElementById("wrongBadgeSetup");
        const startWrongBtn = document.getElementById("startWrongBtn");
        const clearWrap = document.getElementById("clearWrongWrap");
        const best = getBestScore();
        const bestEl = document.getElementById("bestScoreSetup");
        const rankEl = document.getElementById("rankSetup");
        if (bestEl) bestEl.textContent = `${best} xal`;
        if (rankEl) rankEl.textContent = getRank(best);
        if (badgeSetup) badgeSetup.textContent = count;
        if (count > 0) {
            hint?.classList.remove("hidden");
            if (hint) hint.textContent = `Səhv: ${count}`;
            if (startWrongBtn) startWrongBtn.disabled = false;
            clearWrap?.classList.remove("hidden");
        } else {
            hint?.classList.add("hidden");
            if (startWrongBtn) startWrongBtn.disabled = true;
            clearWrap?.classList.add("hidden");
        }
    }

    function escapeHtml(str) {
        return String(str).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    }
    function highlightNumbers(text) {
        return escapeHtml(text).replace(/(\d+(?:[.,]\d+)?)/g, '<span class="num-highlight">$1</span>');
    }
    function highlightSearchTerm(text, query) {
        if (!query) return highlightNumbers(text);
        const escapedText = escapeHtml(text);
        const safeQuery = escapeHtml(query).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const regex = new RegExp(`(${safeQuery})`, "gi");
        return escapedText.split(/(\d+(?:[.,]\d+)?)/g).map(part => {
            if (/^\d+(?:[.,]\d+)?$/.test(part)) {
                return `<span class="num-highlight">${part.replace(regex, '<mark class="search-mark">$1</mark>')}</span>`;
            }
            return part.replace(regex, '<mark class="search-mark">$1</mark>');
        }).join("");
    }

    const questionsContainer = document.getElementById("questionsContainer");
    const searchInput = document.getElementById("searchInput");
    const clearSearchBtn = document.getElementById("clearSearchBtn");
    const noResultsMsg = document.getElementById("noResultsMsg");
    const searchStatusText = document.getElementById("searchStatusText");
    const topicsListEl = document.getElementById("topicsList");
    const topicsCountBadge = document.getElementById("topicsCountBadge");

    function renderTopics(filterQuery = "") {
        if (!topicsListEl) return;
        const query = filterQuery.trim();
        const lowerQuery = query.toLowerCase();
        const filtered = TOPICS_DATA.filter(t => {
            if (!lowerQuery) return true;
            return [t.title, t.lead || "", t.subHeading || "", ...(t.items || []), t.note || ""]
                .join(" ").toLowerCase().includes(lowerQuery);
        });
        if (topicsCountBadge) topicsCountBadge.textContent = `${filtered.length} mövzu`;
        if (!filtered.length) {
            topicsListEl.innerHTML = '<div class="text-center py-8 text-slate-400 bg-slate-900/60 rounded-xl border border-slate-700">Axtarışa uyğun mövzu tapılmadı.</div>';
            return;
        }
        topicsListEl.innerHTML = filtered.map(t => `
            <details class="bg-slate-900/85 border border-slate-700 border-l-4 border-l-orange-500 rounded-xl p-3.5" ${query ? "open" : ""}>
                <summary class="cursor-pointer font-bold text-white text-sm sm:text-base">${highlightSearchTerm(t.title, query)}</summary>
                ${t.lead ? `<p class="text-slate-300 text-xs sm:text-sm mt-2.5 leading-relaxed">${highlightSearchTerm(t.lead, query)}</p>` : ""}
                ${t.subHeading ? `<div class="text-orange-300 font-semibold text-xs sm:text-sm mt-2.5">${highlightSearchTerm(t.subHeading, query)}</div>` : ""}
                ${t.items && t.items.length ? `<ol class="list-decimal pl-5 mt-2 space-y-1.5 text-slate-200 text-xs sm:text-sm leading-relaxed">${t.items.map(i => `<li>${highlightSearchTerm(i, query)}</li>`).join("")}</ol>` : ""}
                ${t.note ? `<div class="mt-2.5 p-2.5 rounded-lg bg-slate-800/90 text-slate-300 text-xs leading-relaxed">${highlightSearchTerm(t.note, query)}</div>` : ""}
            </details>
        `).join("");
    }

    function renderQuestions(filterQuery = "") {
        if (!questionsContainer) return;
        const query = filterQuery.trim();
        const lowerQuery = query.toLowerCase();
        questionsContainer.innerHTML = "";
        let visibleCount = 0;
        const frag = document.createDocumentFragment();

        questionsData.forEach(item => {
            if (currentCategory !== "all" && item.cat !== currentCategory) return;
            const qTextFull = `${item.id}. ${item.q}`;
            const qMatch = qTextFull.toLowerCase().includes(lowerQuery);
            const optMatch = item.o.some(opt => opt.toLowerCase().includes(lowerQuery));
            if (query && !qMatch && !optMatch) return;

            visibleCount++;
            const card = document.createElement("div");
            card.className = "q-card" + (query ? " open" : "");

            const headerBtn = document.createElement("button");
            headerBtn.type = "button";
            headerBtn.className = "w-full flex items-center justify-between gap-3 px-4 py-3.5 text-left focus:outline-none hover:bg-white/[0.03] transition";

            const titleSpan = document.createElement("span");
            titleSpan.className = "text-white font-medium leading-snug pr-1";
            titleSpan.style.fontSize = "1em";
            titleSpan.innerHTML = highlightSearchTerm(qTextFull, query);

            const arrowSpan = document.createElement("span");
            arrowSpan.className = "chevron-icon text-slate-300 shrink-0 text-xs";
            arrowSpan.textContent = "▼";

            headerBtn.append(titleSpan, arrowSpan);
            headerBtn.addEventListener("click", () => card.classList.toggle("open"));

            const contentWrapper = document.createElement("div");
            contentWrapper.className = "accordion-content";
            const innerDiv = document.createElement("div");
            innerDiv.className = "accordion-inner";
            const bodyDiv = document.createElement("div");
            bodyDiv.className = "px-4 pb-4 pt-2 border-t border-slate-700/70 space-y-2";

            const catBadge = document.createElement("div");
            catBadge.className = "text-[11px] font-semibold text-orange-300/80 mb-1";
            catBadge.textContent = CAT_LABELS[item.cat] || "";
            bodyDiv.appendChild(catBadge);

            item.o.forEach((optText, idx) => {
                const letter = LETTERS[idx];
                const isCorrect = letter === item.a;
                const row = document.createElement("div");
                row.className = isCorrect
                    ? "flex items-start gap-2.5 p-2.5 rounded-xl bg-green-900/35 border border-green-500/70 text-green-100 font-medium"
                    : "flex items-start gap-2.5 p-2.5 rounded-xl bg-slate-900/50 border border-slate-700/60 text-slate-300";
                row.style.fontSize = "0.94em";
                row.innerHTML = `
                    <span class="w-6 h-6 rounded-full ${isCorrect ? "bg-green-500 text-slate-950" : "bg-slate-800 border border-slate-600 text-slate-300"} font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">${letter}</span>
                    <span class="leading-snug flex-1">${highlightSearchTerm(optText, query)}</span>
                `;
                bodyDiv.appendChild(row);
            });

            innerDiv.appendChild(bodyDiv);
            contentWrapper.appendChild(innerDiv);
            card.append(headerBtn, contentWrapper);
            frag.appendChild(card);
        });

        questionsContainer.appendChild(frag);
        if (searchStatusText) {
            searchStatusText.innerHTML = query
                ? `Axtarış nəticəsi: <strong class="text-orange-400">${visibleCount}</strong> sual tapıldı.`
                : "Sualın adına toxunun, variantlar açılsın. Düzgün cavab yaşıl rənglə işarələnib.";
        }
        noResultsMsg?.classList.toggle("hidden", visibleCount > 0);
    }

    document.querySelectorAll(".cat-filter-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            currentCategory = btn.dataset.cat;
            document.querySelectorAll(".cat-filter-btn").forEach(b => {
                b.className = "cat-filter-btn px-3 py-1.5 rounded-full text-xs font-semibold bg-slate-800 text-slate-300 border border-slate-600 hover:bg-slate-700 transition";
            });
            btn.className = "cat-filter-btn px-3 py-1.5 rounded-full text-xs font-semibold bg-orange-500 text-white transition";
            renderQuestions(searchInput?.value || "");
        });
    });

    const questionsSection = document.getElementById("questionsSection");
    const quizSection = document.getElementById("quizSection");
    const gameSection = document.getElementById("gameSection");
    const tabQuestions = document.getElementById("tabQuestions");
    const tabQuiz = document.getElementById("tabQuiz");
    const tabGame = document.getElementById("tabGame");

    const TAB_ACTIVE = "rounded-full py-2.5 px-2 font-semibold text-xs sm:text-sm transition-all bg-white text-gray-900 border border-white shadow truncate";
    const TAB_IDLE = "rounded-full py-2.5 px-2 font-semibold text-xs sm:text-sm transition-all bg-transparent text-white border border-white/80 hover:bg-white/10 truncate";

    let timerInterval = null;
    function stopQuizTimer() { if (timerInterval) { clearInterval(timerInterval); timerInterval = null; } }

    function switchTab(tab) {
        questionsSection?.classList.toggle("hidden", tab !== "questions");
        quizSection?.classList.toggle("hidden", tab !== "quiz");
        gameSection?.classList.toggle("hidden", tab !== "game");
        if (tabQuestions) tabQuestions.className = tab === "questions" ? TAB_ACTIVE : TAB_IDLE;
        if (tabQuiz) tabQuiz.className = tab === "quiz" ? TAB_ACTIVE : TAB_IDLE;
        if (tabGame) tabGame.className = tab === "game" ? TAB_ACTIVE : TAB_IDLE;
        if (tab === "quiz") updateWrongBadges();
        else stopQuizTimer();
        if (tab === "game") renderTopics(searchInput?.value || "");
    }
    tabQuestions?.addEventListener("click", () => switchTab("questions"));
    tabQuiz?.addEventListener("click", () => switchTab("quiz"));
    tabGame?.addEventListener("click", () => switchTab("game"));

    let searchTimer = null;
    searchInput?.addEventListener("input", e => {
        const val = e.target.value;
        clearSearchBtn?.classList.toggle("hidden", val.length === 0);
        clearTimeout(searchTimer);
        searchTimer = setTimeout(() => {
            if (gameSection && !gameSection.classList.contains("hidden")) renderTopics(val);
            else {
                if (quizSection && !quizSection.classList.contains("hidden")) switchTab("questions");
                renderQuestions(val);
            }
        }, 80);
    });
    clearSearchBtn?.addEventListener("click", () => {
        if (!searchInput) return;
        searchInput.value = "";
        clearSearchBtn.classList.add("hidden");
        renderQuestions("");
        renderTopics("");
        searchInput.focus();
    });

    let currentFontSize = 15;
    document.getElementById("fontDecBtn")?.addEventListener("click", () => {
        if (currentFontSize > 12) { currentFontSize--; document.documentElement.style.setProperty("--app-font-size", currentFontSize + "px"); }
    });
    document.getElementById("fontIncBtn")?.addEventListener("click", () => {
        if (currentFontSize < 22) { currentFontSize++; document.documentElement.style.setProperty("--app-font-size", currentFontSize + "px"); }
    });

    const quizSetupView = document.getElementById("quizSetupView");
    const quizActiveView = document.getElementById("quizActiveView");
    const quizResultView = document.getElementById("quizResultView");
    const quizProgressText = document.getElementById("quizProgressText");
    const quizScoreBadge = document.getElementById("quizScoreBadge");
    const quizProgressBar = document.getElementById("quizProgressBar");
    const quizQuestionMeta = document.getElementById("quizQuestionMeta");
    const quizQuestionText = document.getElementById("quizQuestionText");
    const quizOptionsContainer = document.getElementById("quizOptionsContainer");
    const quizFeedbackBox = document.getElementById("quizFeedbackBox");
    const nextQuestionBtn = document.getElementById("nextQuestionBtn");
    const livesDisplay = document.getElementById("livesDisplay");
    const timerDisplay = document.getElementById("timerDisplay");
    const comboBadge = document.getElementById("comboBadge");
    const liveRankText = document.getElementById("liveRankText");
    const fiftyFiftyBtn = document.getElementById("fiftyFiftyBtn");
    const quizCategorySelect = document.getElementById("quizCategorySelect");

    let selectedTimerSeconds = 30, timeLeft = 30, activeQuizList = [], currentIndex = 0;
    let correctCount = 0, wrongCountSession = 0, scorePoints = 0, combo = 0, lives = 3;
    let fiftyFiftyUsed = false, sessionWrongIds = [], answered = false;

    function getQuizPoolByCategory() {
        const cat = quizCategorySelect?.value || "all";
        return cat === "all" ? [...questionsData] : questionsData.filter(q => q.cat === cat);
    }
    quizCategorySelect?.addEventListener("change", () => {
        if (allTitle) allTitle.textContent = `Bütün suallar (${getQuizPoolByCategory().length})`;
    });
    document.querySelectorAll(".timer-opt").forEach(btn => {
        btn.addEventListener("click", () => {
            selectedTimerSeconds = parseInt(btn.dataset.timer, 10) || 0;
            document.querySelectorAll(".timer-opt").forEach(b => {
                b.className = "timer-opt py-2 rounded-xl text-xs sm:text-sm font-semibold border border-slate-600 bg-slate-800 text-slate-200 transition";
            });
            btn.className = "timer-opt py-2 rounded-xl text-xs sm:text-sm font-semibold border border-orange-500 bg-orange-500/20 text-orange-300 transition";
        });
    });
    function shuffleArray(arr) {
        const copy = [...arr];
        for (let i = copy.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [copy[i], copy[j]] = [copy[j], copy[i]];
        }
        return copy;
    }
    function updateLivesUI() {
        if (livesDisplay) livesDisplay.textContent = "♥".repeat(Math.max(0, lives)) + "♡".repeat(Math.max(0, 3 - lives));
    }
    function updateScoreUI() {
        if (quizScoreBadge) quizScoreBadge.textContent = `${scorePoints} xal`;
        if (liveRankText) liveRankText.textContent = `Rütbə: ${getRank(scorePoints)}`;
        if (comboBadge) {
            if (combo >= 2) { comboBadge.textContent = `x${Math.min(combo, 5)}`; comboBadge.classList.remove("hidden"); }
            else comboBadge.classList.add("hidden");
        }
    }
    function showQuizSetup() {
        stopQuizTimer();
        quizSetupView?.classList.remove("hidden");
        quizActiveView?.classList.add("hidden");
        quizResultView?.classList.add("hidden");
        updateWrongBadges();
    }
    function startQuiz(list) {
        if (!list || !list.length) return;
        ensureAudioCtx();
        activeQuizList = list;
        currentIndex = 0; correctCount = 0; wrongCountSession = 0; scorePoints = 0;
        combo = 0; lives = 3; fiftyFiftyUsed = false; sessionWrongIds = [];
        quizSetupView?.classList.add("hidden");
        quizResultView?.classList.add("hidden");
        quizActiveView?.classList.remove("hidden");
        loadQuizQuestion();
    }
    function startQuestionTimer() {
        stopQuizTimer();
        if (selectedTimerSeconds <= 0) {
            if (timerDisplay) {
                timerDisplay.textContent = "∞";
                timerDisplay.className = "bg-slate-800 text-slate-300 border border-slate-600 px-2.5 py-1 rounded-full font-bold text-xs sm:text-sm";
            }
            return;
        }
        timeLeft = selectedTimerSeconds;
        if (timerDisplay) {
            timerDisplay.textContent = `${timeLeft}s`;
            timerDisplay.className = "bg-slate-800 text-slate-200 border border-slate-600 px-2.5 py-1 rounded-full font-bold text-xs sm:text-sm";
        }
        timerInterval = setInterval(() => {
            if (answered) { stopQuizTimer(); return; }
            timeLeft--;
            if (timerDisplay) timerDisplay.textContent = `${timeLeft}s`;
            if (timeLeft <= 5 && timeLeft > 0) {
                if (timerDisplay) timerDisplay.className = "bg-red-900/60 text-red-300 border border-red-500 px-2.5 py-1 rounded-full font-bold text-xs sm:text-sm animate-pulse";
                playTickSound();
            }
            if (timeLeft <= 0) { stopQuizTimer(); handleQuizTimeout(); }
        }, 1000);
    }
    function loadQuizQuestion() {
        answered = false;
        const item = activeQuizList[currentIndex];
        const total = activeQuizList.length;
        if (quizProgressText) quizProgressText.textContent = `Sual ${currentIndex + 1} / ${total}`;
        updateScoreUI(); updateLivesUI();
        if (quizProgressBar) quizProgressBar.style.width = `${((currentIndex + 1) / total) * 100}%`;
        if (fiftyFiftyBtn) { fiftyFiftyBtn.disabled = fiftyFiftyUsed; fiftyFiftyBtn.textContent = fiftyFiftyUsed ? "50/50 (istifadə)" : "50/50"; }
        if (quizQuestionMeta) quizQuestionMeta.textContent = `Sual #${item.id} • ${CAT_LABELS[item.cat] || ""}`;
        if (quizQuestionText) quizQuestionText.innerHTML = highlightNumbers(item.q);
        quizFeedbackBox?.classList.add("hidden");
        nextQuestionBtn?.classList.add("hidden");
        if (!quizOptionsContainer) return;
        quizOptionsContainer.innerHTML = "";
        item.o.forEach((optText, idx) => {
            const letter = LETTERS[idx];
            const btn = document.createElement("button");
            btn.type = "button";
            btn.dataset.letter = letter;
            btn.className = "w-full text-left px-4 py-3.5 rounded-xl bg-slate-800/90 border border-slate-600/80 text-slate-100 hover:bg-slate-700/90 transition font-medium flex items-start gap-3";
            btn.innerHTML = `<span class="w-7 h-7 rounded-full bg-slate-900 border border-slate-500 flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">${letter}</span><span class="leading-snug">${highlightNumbers(optText)}</span>`;
            btn.addEventListener("click", () => handleQuizAnswer(letter));
            quizOptionsContainer.appendChild(btn);
        });
        startQuestionTimer();
    }
    fiftyFiftyBtn?.addEventListener("click", () => {
        if (answered || fiftyFiftyUsed || !quizOptionsContainer) return;
        const item = activeQuizList[currentIndex];
        const wrongBtns = Array.from(quizOptionsContainer.querySelectorAll("button")).filter(b => b.dataset.letter !== item.a);
        shuffleArray(wrongBtns).slice(0, 2).forEach(b => { b.disabled = true; b.classList.add("opacity-25", "line-through"); });
        fiftyFiftyUsed = true; fiftyFiftyBtn.disabled = true; fiftyFiftyBtn.textContent = "50/50 (istifadə)";
        playTickSound();
    });
    function handleQuizTimeout() {
        if (answered || !quizOptionsContainer) return;
        answered = true; playWrongSound(); combo = 0; lives--; wrongCountSession++;
        const item = activeQuizList[currentIndex];
        const correctIdx = LETTERS.indexOf(item.a);
        addWrongId(item.id); sessionWrongIds.push(item.id);
        quizOptionsContainer.querySelectorAll("button").forEach((btn, idx) => {
            btn.disabled = true;
            if (idx === correctIdx) btn.className = "w-full text-left px-4 py-3.5 rounded-xl bg-green-900/45 border border-green-500 text-green-100 font-semibold flex items-start gap-3";
            else btn.classList.add("opacity-45");
        });
        updateLivesUI(); updateScoreUI();
        if (quizFeedbackBox) {
            quizFeedbackBox.innerHTML = `<strong class="text-red-400">Vaxt bitdi! (-1 can)</strong> Düzgün variant: <strong class="text-green-400">${item.a}</strong> — ${highlightNumbers(item.o[correctIdx])}`;
            quizFeedbackBox.classList.remove("hidden");
        }
        const isGameOver = lives <= 0 || currentIndex >= activeQuizList.length - 1;
        if (nextQuestionBtn) { nextQuestionBtn.textContent = isGameOver ? "Nəticəyə bax →" : "Növbəti sual →"; nextQuestionBtn.classList.remove("hidden"); }
    }
    function handleQuizAnswer(selectedLetter) {
        if (answered || !quizOptionsContainer) return;
        answered = true; stopQuizTimer();
        const item = activeQuizList[currentIndex];
        const correctIdx = LETTERS.indexOf(item.a);
        const selectedIdx = LETTERS.indexOf(selectedLetter);
        quizOptionsContainer.querySelectorAll("button").forEach((btn, idx) => {
            btn.disabled = true;
            btn.classList.remove("hover:bg-slate-700/90");
            if (idx === correctIdx) btn.className = "w-full text-left px-4 py-3.5 rounded-xl bg-green-900/45 border border-green-500 text-green-100 font-semibold flex items-start gap-3";
            else if (idx === selectedIdx) btn.className = "w-full text-left px-4 py-3.5 rounded-xl bg-red-900/45 border border-red-500 text-red-100 font-medium flex items-start gap-3";
            else btn.classList.add("opacity-45");
        });
        if (selectedLetter === item.a) {
            correctCount++; combo++;
            const mult = Math.min(combo, 5);
            const timeBonus = selectedTimerSeconds > 0 ? Math.max(0, Math.round(timeLeft / 3)) : 5;
            const earned = 10 * mult + timeBonus;
            scorePoints += earned; removeWrongId(item.id); playCorrectSound();
            if (quizFeedbackBox) quizFeedbackBox.innerHTML = `<strong class="text-green-400">Düzgün cavab! (+${earned} xal)</strong>${combo >= 2 ? ` <span class="text-orange-300 font-semibold">Kombo x${mult}!</span>` : ""} Variant: <strong>${item.a}</strong>`;
        } else {
            combo = 0; lives--; wrongCountSession++; addWrongId(item.id); sessionWrongIds.push(item.id); playWrongSound();
            if (quizFeedbackBox) quizFeedbackBox.innerHTML = `<strong class="text-red-400">Səhv cavab (-1 can).</strong> Düzgün variant: <strong class="text-green-400">${item.a}</strong> — ${highlightNumbers(item.o[correctIdx])}`;
        }
        updateLivesUI(); updateScoreUI();
        quizFeedbackBox?.classList.remove("hidden");
        const isGameOver = lives <= 0 || currentIndex >= activeQuizList.length - 1;
        if (nextQuestionBtn) { nextQuestionBtn.textContent = isGameOver ? "Nəticəyə bax →" : "Növbəti sual →"; nextQuestionBtn.classList.remove("hidden"); }
    }
    nextQuestionBtn?.addEventListener("click", () => {
        if (lives <= 0 || currentIndex >= activeQuizList.length - 1) showQuizResults();
        else { currentIndex++; loadQuizQuestion(); }
    });
    function showQuizResults() {
        stopQuizTimer(); playFinishSound();
        quizActiveView?.classList.add("hidden"); quizResultView?.classList.remove("hidden");
        const best = saveBestScore(scorePoints); const rank = getRank(scorePoints);
        document.getElementById("resScore").textContent = scorePoints;
        document.getElementById("resBest").textContent = best;
        document.getElementById("resCorrect").textContent = correctCount;
        document.getElementById("resWrong").textContent = wrongCountSession;
        document.getElementById("resultRankBadge").textContent = `Rütbə: ${rank}`;
        const emoji = document.getElementById("resultEmoji");
        const title = document.getElementById("resultTitle");
        const summary = document.getElementById("resultSummaryText");
        if (lives <= 0) { emoji.textContent = "💔"; title.textContent = "Canlar bitdi!"; summary.textContent = "Səhv etdiyiniz suallar yadda saxlanıldı."; }
        else if (wrongCountSession === 0) { emoji.textContent = "🏆"; title.textContent = "Mükəmməl!"; summary.textContent = "Bütün suallara səhvsiz cavab verdiniz!"; }
        else { emoji.textContent = "🎯"; title.textContent = "Viktorina bitdi!"; summary.textContent = `Toplam ${scorePoints} xal qazandınız. Rütbəniz: ${rank}.`; }
        const retryBtn = document.getElementById("retryWrongFromResultBtn");
        if (retryBtn) {
            if (sessionWrongIds.length > 0) { retryBtn.classList.remove("hidden"); retryBtn.textContent = `Səhvləri təkrarla (${sessionWrongIds.length})`; }
            else retryBtn.classList.add("hidden");
        }
        updateWrongBadges();
    }
    document.getElementById("startAllBtn")?.addEventListener("click", () => startQuiz(getQuizPoolByCategory()));
    document.getElementById("startRandom20Btn")?.addEventListener("click", () => startQuiz(shuffleArray(getQuizPoolByCategory()).slice(0, 20)));
    document.getElementById("startRandom100Btn")?.addEventListener("click", () => startQuiz(shuffleArray(getQuizPoolByCategory()).slice(0, 100)));
    document.getElementById("startWrongBtn")?.addEventListener("click", () => {
        const wrongIds = getWrongIds();
        startQuiz(questionsData.filter(item => wrongIds.includes(item.id)));
    });
    document.getElementById("clearWrongBtn")?.addEventListener("click", () => saveWrongIds([]));
    document.getElementById("backToMenuBtn")?.addEventListener("click", showQuizSetup);
    document.getElementById("backToSetupFromResultBtn")?.addEventListener("click", showQuizSetup);
    document.getElementById("retryWrongFromResultBtn")?.addEventListener("click", () => {
        startQuiz(questionsData.filter(item => sessionWrongIds.includes(item.id)));
    });

    renderQuestions();
    renderTopics();
    updateWrongBadges();
    updateSoundButtons();
})();
