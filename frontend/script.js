document.addEventListener('DOMContentLoaded', () => {
    // UI Elements
    const textInput = document.getElementById('text-input');
    const videoUrlInput = document.getElementById('video-url');
    const fileInput = document.getElementById('document-file');
    const submitBtn = document.getElementById('submit-btn');
    const errorMessage = document.getElementById('error-message');
    const engineSelect = document.getElementById('ai-engine');

    const tabText = document.getElementById('tab-text');
    const tabUrl = document.getElementById('tab-url');
    const tabFile = document.getElementById('tab-file');

    const urlOverlay = document.getElementById('url-overlay');
    const emptyState = document.getElementById('empty-state');
    const transcriptContent = document.getElementById('transcript-content');
    const loadingOverlay = document.getElementById('loading-overlay');

    const gaugeFill = document.getElementById('gauge-fill');
    const gaugeScoreValue = document.getElementById('gauge-score-value');
    const aiSummaryBox = document.getElementById('ai-summary-box');
    const summaryContent = document.getElementById('summary-content');

    const historyOverlay = document.getElementById('history-overlay');
    const navHistory = document.getElementById('nav-history');
    const closeHistory = document.getElementById('close-history');
    const historyList = document.getElementById('history-list');
    const clearHistoryBtn = document.getElementById('clear-history-btn');

    const tooltip = document.getElementById('claim-tooltip');

    const API_URL_TRANSCRIPT = 'http://127.0.0.1:5000/api/transcript';
    const API_URL_FILE = 'http://127.0.0.1:5000/api/factcheck_file';

    let currentMode = 'file';

    // --- Tab Logic ---
    function setMode(mode) {
        currentMode = mode;
        [tabText, tabUrl, tabFile].forEach(t => t.classList.remove('active'));

        urlOverlay.classList.add('hidden');
        emptyState.classList.add('hidden');
        textInput.classList.add('hidden');
        transcriptContent.classList.add('hidden');

        if (mode === 'text') {
            tabText.classList.add('active');
            textInput.classList.remove('hidden');
            textInput.focus();
        } else if (mode === 'url') {
            tabUrl.classList.add('active');
            urlOverlay.classList.remove('hidden');
            videoUrlInput.focus();
        } else if (mode === 'file') {
            tabFile.classList.add('active');
            emptyState.classList.remove('hidden');
        }
        updateSubmitState();
    }

    tabText.addEventListener('click', () => setMode('text'));
    tabUrl.addEventListener('click', () => setMode('url'));
    tabFile.addEventListener('click', () => setMode('file'));

    // --- Sample Logic ---
    document.getElementById('samples-btn').addEventListener('click', () => {
        const sampleText = "The Great Wall of China is the only human-made structure visible from space with the naked eye. Actually, this is a common myth; it's very difficult to see without aid. Another claim is that humans only use 10% of their brains. This is also false, as neurological research shows we use virtually every part of the brain.";
        textInput.value = sampleText;
        setMode('text');
        textInput.dispatchEvent(new Event('input'));
    });

    // --- Input Handling ---
    textInput.addEventListener('input', updateSubmitState);

    videoUrlInput.addEventListener('input', updateSubmitState);
    fileInput.addEventListener('change', updateSubmitState);

    function updateSubmitState() {
        let hasInput = false;
        if (currentMode === 'text') hasInput = textInput.value.trim().length >= 5;
        else if (currentMode === 'url') hasInput = videoUrlInput.value.trim().length > 0;
        else if (currentMode === 'file') hasInput = fileInput.files.length > 0;

        submitBtn.disabled = !hasInput;
        if (hasInput) {
            submitBtn.style.background = '#7c3aed';
            submitBtn.style.color = 'white';
            submitBtn.style.borderColor = '#7c3aed';

            // Auto-transition screen for file upload
            if (currentMode === 'file' && fileInput.files.length > 0 && aiSummaryBox.classList.contains('hidden')) {
                emptyState.classList.add('hidden');
                transcriptContent.classList.remove('hidden');
                transcriptContent.innerHTML = `
                    <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100%; min-height: 400px; color: #64748b; gap: 1.25rem; text-align: center;">
                        <div style="background: #f5f3ff; padding: 1.5rem; border-radius: 50%; color: #7c3aed; margin-bottom: 0.5rem;">
                            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>
                        </div>
                        <div>
                            <div style="font-weight: 600; font-size: 1.25rem; color: #1e293b; margin-bottom: 0.5rem;">${fileInput.files[0].name}</div>
                            <div style="font-size: 0.95rem; color: #64748b; max-width: 300px; margin: 0 auto;">File ready for analysis. Click the button below to check for facts.</div>
                        </div>
                        <button class="action-btn-small" style="background: #f1f5f9; color: #475569; margin-top: 0.5rem; border: 1px solid #e2e8f0;" onclick="document.getElementById('document-file').click()">Change File</button>
                    </div>
                `;
            }
        } else {
            submitBtn.style.background = 'white';
            submitBtn.style.color = '#64748b';
            submitBtn.style.borderColor = '#e2e8f0';

            // If we're in file mode and no file is selected, show empty state
            if (currentMode === 'file' && aiSummaryBox.classList.contains('hidden')) {
                emptyState.classList.remove('hidden');
                transcriptContent.classList.add('hidden');
            }
        }
    }

    // Upload Action
    document.getElementById('upload-action').addEventListener('click', () => {
        fileInput.click();
    });

    // --- History Logic ---
    navHistory.addEventListener('click', (e) => {
        e.preventDefault();
        renderHistory();
        historyOverlay.classList.remove('hidden');
    });

    closeHistory.addEventListener('click', () => historyOverlay.classList.add('hidden'));

    function getHistory() {
        return JSON.parse(localStorage.getItem('trustAnalyzerHistory')) || [];
    }

    function saveToHistory(title, data) {
        const history = getHistory();
        const newItem = {
            url: title,
            date: new Date().toISOString(),
            score: data.factCheck.result.score,
            summary: data.factCheck.result.summary,
            fullData: data
        };
        history.unshift(newItem);
        if (history.length > 20) history.pop();
        localStorage.setItem('trustAnalyzerHistory', JSON.stringify(history));
    }

    function renderHistory() {
        const history = getHistory();
        historyList.innerHTML = '';
        if (history.length === 0) {
            historyList.innerHTML = '<div style="padding:2rem; text-align:center; color:#94a3b8;">No past scans.</div>';
            return;
        }
        history.forEach(item => {
            const div = document.createElement('div');
            div.style.padding = '1rem';
            div.style.borderBottom = '1px solid #f1f5f9';
            div.style.cursor = 'pointer';
            div.innerHTML = `
                <div style="font-weight:500; font-size:0.9rem; color:#1e293b;">${item.url}</div>
                <div style="font-size:0.75rem; color:#64748b;">${new Date(item.date).toLocaleDateString()} • Score: ${item.score}%</div>
            `;
            div.onclick = () => {
                loadScanResult(item.fullData);
                historyOverlay.classList.add('hidden');
            };
            historyList.appendChild(div);
        });
    }

    clearHistoryBtn.onclick = () => {
        localStorage.removeItem('trustAnalyzerHistory');
        renderHistory();
    };

    // --- New Scan ---
    document.getElementById('nav-new-scan').addEventListener('click', (e) => {
        e.preventDefault();
        textInput.value = '';
        videoUrlInput.value = '';
        fileInput.value = '';
        aiSummaryBox.classList.add('hidden');
        transcriptContent.classList.add('hidden');
        errorMessage.classList.add('hidden');

        // Reset Stats
        document.getElementById('count-true').textContent = '0';
        document.getElementById('count-false').textContent = '0';
        document.getElementById('count-unverified').textContent = '0';

        // Reset Gauge
        gaugeFill.style.transform = 'rotate(45deg)';
        gaugeFill.style.borderColor = '#fecaca'; // Reset to default pink
        gaugeScoreValue.textContent = '0%';

        setMode('file');
    });

    // --- Main Submit Logic ---
    submitBtn.addEventListener('click', async () => {
        if (submitBtn.disabled) return;

        errorMessage.classList.add('hidden');
        submitBtn.disabled = true;
        submitBtn.classList.add('submitting');
        loadingOverlay.classList.remove('hidden');

        try {
            let response;
            let title = '';
            const engine = engineSelect.value;

            if (currentMode === 'url') {
                const url = videoUrlInput.value.trim();
                title = url;
                response = await fetch(API_URL_TRANSCRIPT, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ url, engine })
                });
            } else if (currentMode === 'file' || currentMode === 'text') {
                const formData = new FormData();
                if (currentMode === 'file') {
                    formData.append('file', fileInput.files[0]);
                    title = fileInput.files[0].name;
                } else {
                    const blob = new Blob([textInput.value], { type: 'text/plain' });
                    formData.append('file', blob, 'pasted-text.txt');
                    title = "Pasted Text";
                }
                formData.append('engine', engine);
                response = await fetch(API_URL_FILE, {
                    method: 'POST',
                    body: formData
                });
            }

            const data = await response.json();
            if (!response.ok) throw new Error(data.error || 'Failed to analyze');

            // Check for errors returned within the factCheck object
            if (data.factCheck && data.factCheck.error) {
                throw new Error(data.factCheck.error);
            }

            if (!data.factCheck || !data.factCheck.result) {
                throw new Error("Invalid response format from AI service.");
            }

            saveToHistory(title, data);
            loadScanResult(data);
        } catch (err) {
            errorMessage.textContent = err.message;
            errorMessage.classList.remove('hidden');
        } finally {
            submitBtn.classList.remove('submitting');
            submitBtn.disabled = false;
            loadingOverlay.classList.add('hidden');
            updateSubmitState();
        }
    });

    // --- Results Rendering ---
    function loadScanResult(data) {
        const result = data.factCheck.result;

        // Show content area
        textInput.classList.add('hidden');
        emptyState.classList.add('hidden');
        urlOverlay.classList.add('hidden');
        transcriptContent.classList.remove('hidden');

        // Gauge Animation
        // Gauge is 180 degrees. 0% score = 45deg rotation (start), 100% score = 225deg rotation (end)?
        // Actually, CSS is: border-top: transparent, border-left: transparent.
        // rotate(45deg) shows the right-bottom arc.
        // Let's simplify: rotate(45deg + (score * 1.8)deg)
        const rotation = 45 + (result.score * 1.8);
        gaugeFill.style.transform = `rotate(${rotation}deg)`;
        gaugeScoreValue.textContent = `${result.score}%`;

        // Dynamic Gauge Color
        if (result.score > 80) gaugeFill.style.borderColor = '#22c55e';
        else if (result.score > 40) gaugeFill.style.borderColor = '#eab308';
        else gaugeFill.style.borderColor = '#ef4444';

        // Keep top/left transparent for the semicircle effect
        gaugeFill.style.borderTopColor = 'transparent';
        gaugeFill.style.borderLeftColor = 'transparent';

        // Summary
        aiSummaryBox.classList.remove('hidden');
        summaryContent.textContent = result.summary;

        // Transcript Highlights
        let highlightedText = data.transcript;
        let counts = { TRUE: 0, FALSE: 0, UNVERIFIED: 0 };

        if (result.claims) {
            result.claims.forEach(claim => {
                if (!claim.quote || !claim.status) return;

                const status = claim.status.toUpperCase();
                if (counts.hasOwnProperty(status)) {
                    counts[status]++;
                }

                let cls = 'unverified-claim';
                if (status === 'TRUE') cls = 'true-claim';
                if (status === 'FALSE') cls = 'false-claim';

                // Fuzzy matching: split into words and allow flexible whitespace between them
                const words = claim.quote.trim().split(/\s+/);
                if (words.length === 0) return;

                const escapedWords = words.map(word => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
                const flexQuote = escapedWords.join('\\s+');
                const regex = new RegExp(`(${flexQuote})`, 'gi');

                highlightedText = highlightedText.replace(regex, `<span class="claim-highlight ${cls}" data-explanation="${claim.explanation || ''}" data-source="${claim.source_url || ''}">$1</span>`);
            });
        }

        document.getElementById('count-true').textContent = counts.TRUE;
        document.getElementById('count-false').textContent = counts.FALSE;
        document.getElementById('count-unverified').textContent = counts.UNVERIFIED;

        transcriptContent.innerHTML = highlightedText.replace(/\n/g, '<br>');
    }

    // Tooltip logic
    transcriptContent.addEventListener('click', (e) => {
        const target = e.target.closest('.claim-highlight');
        if (!target) {
            tooltip.classList.add('hidden');
            return;
        }

        const explanation = target.getAttribute('data-explanation');
        const source = target.getAttribute('data-source');

        tooltip.innerHTML = `
            <div style="font-weight:600; margin-bottom:0.5rem; color:#1e293b;">AI Explanation</div>
            <div style="color:#475569; margin-bottom:0.75rem;">${explanation || 'No detailed explanation available.'}</div>
            ${source ? `<a href="${source}" target="_blank" style="color:#7c3aed; text-decoration:none; font-weight:500;">Read Source &rarr;</a>` : ''}
        `;

        const rect = target.getBoundingClientRect();
        tooltip.style.top = `${rect.bottom + window.scrollY + 5}px`;
        tooltip.style.left = `${Math.min(window.innerWidth - 300, rect.left + window.scrollX)}px`;
        tooltip.classList.remove('hidden');

        e.stopPropagation();
    });

    document.addEventListener('click', () => tooltip.classList.add('hidden'));

    // Initialize in File mode
    setMode('file');
});
