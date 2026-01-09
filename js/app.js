/**
 * App.js
 * Logic for the public flashcard view.
 */

document.addEventListener('DOMContentLoaded', () => {
  const cardsContainer = document.getElementById('cardsContainer');
  const currentDateDisplay = document.getElementById('currentDateDisplay');
  const prevBtn = document.getElementById('prevDay');
  const nextBtn = document.getElementById('nextDay');
  const toggleThemeBtn = document.getElementById('toggleTheme');
  const printBtn = document.getElementById('printBtn');

  // Settings UI
  const settingsBtn = document.getElementById('settingsBtn');
  const settingsModal = document.getElementById('settingsModal');
  const binIdInput = document.getElementById('binIdInput');
  const apiKeyInput = document.getElementById('apiKeyInput');
  const saveSettingsBtn = document.getElementById('saveSettingsBtn');

  let state = {
    currentDate: new Date().toISOString().split('T')[0], // Default to today
  }; // <-- Ensure this brace closes the state object correctly or check lines

  // --- Helper Functions ---

  function formatDate(dateStr) {
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    return new Date(dateStr).toLocaleDateString(undefined, options);
  }

  function getNextDate(dateStr, days = 1) {
    const date = new Date(dateStr);
    date.setDate(date.getDate() + days);
    return date.toISOString().split('T')[0];
  }

  // --- Rendering ---

  async function renderCards() {
    currentDateDisplay.textContent = formatDate(state.currentDate);
    cardsContainer.innerHTML = `
        <div style="text-align: center; width: 100%; grid-column: 1/-1; padding: 40px; color: var(--text-color);">
          <h3>Loading...</h3>
          <p>Fetching words from cloud...</p>
        </div>
      `;

    if (!window.Store.hasCredentials()) {
      cardsContainer.innerHTML = `
          <div style="text-align: center; width: 100%; grid-column: 1/-1; padding: 40px; color: var(--text-color);">
            <h3>Cloud Setup Required</h3>
            <p>Please click the ⚙️ Settings icon to connect to your database.</p>
          </div>
        `;
      return;
    }

    try {
      const words = await window.Store.getWordsByDate(state.currentDate);

      cardsContainer.innerHTML = '';

      if (!words || words.length === 0) {
        cardsContainer.innerHTML = `
            <div style="text-align: center; width: 100%; grid-column: 1/-1; padding: 40px; color: var(--text-color);">
              <h3>No words added for ${state.currentDate}</h3>
              <p>Please check back later or check the Admin panel.</p>
            </div>
          `;
        return;
      }

      words.forEach((item, index) => {
        const card = document.createElement('div');
        card.className = 'flashcard';
        card.onclick = (e) => {
          // Don't flip if clicking the speaker icon
          if (e.target.closest('.speaker-icon')) return;
          card.classList.toggle('flipped');
        };

        const front = `
            <div class="flashcard-front">
              <button class="speaker-icon" onclick="speak('${item.word}')">🔊</button>
              <h2 class="word-title">${item.word}</h2>
              
              <div class="meaning-box">
                <span class="label">Bangla Meaning</span>
                <div>${item.meanings.join(', ')}</div>
              </div>
    
              <div class="syn-ant-box">
                <div>
                  <span class="label">Synonyms</span>
                  <div style="color: var(--accent-color)">${item.synonyms.join(', ')}</div>
                </div>
                <div>
                  <span class="label">Antonyms</span>
                  <div style="color: #ef4444">${item.antonyms.join(', ')}</div>
                </div>
              </div>
              
              <div style="margin-top: auto; font-size: 0.8rem; opacity: 0.6;">Tap to flip</div>
            </div>
          `;

        const back = `
            <div class="flashcard-back">
              <h3 style="color: var(--primary-color); margin-bottom: 5px;">Context</h3>
              <p style="font-style: italic; font-size: 1.1rem; margin-bottom: 15px;">
                "${item.context || item.example || 'No context provided.'}"
              </p>

              <h3 style="color: var(--primary-color); margin-bottom: 5px;">Bangla Meaning</h3>
               <p style="font-size: 1.1rem; margin-bottom: 20px;">
                ${item.contextMeaning || '...'}
              </p>
              
              <div style="margin-top: auto; font-size: 0.8rem; opacity: 0.6;">
                Word ${index + 1} of 5 <br>
                ${state.currentDate}
              </div>
            </div>
          `;

        card.innerHTML = `<div class="flashcard-inner">${front}${back}</div>`;
        cardsContainer.appendChild(card);
      });

    } catch (err) {
      cardsContainer.innerHTML = `
          <div style="text-align: center; width: 100%; grid-column: 1/-1; padding: 40px; color: var(--text-color);">
            <h3>Error Loading Data</h3>
            <p>${err.message}</p>
          </div>
        `;
    }
  }

  // --- TTS ---
  window.speak = (text) => {
    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'en-US';
      window.speechSynthesis.speak(utterance);
    } else {
      alert('Browser does not support text-to-speech.');
    }
  };

  // --- Event Listeners ---

  // Load Creds to UI
  const creds = window.Store.getCredentials();
  if (creds) {
    binIdInput.value = creds.binId;
    apiKeyInput.value = creds.apiKey;
  }

  settingsBtn.addEventListener('click', () => {
    settingsModal.style.display = settingsModal.style.display === 'none' ? 'block' : 'none';
  });

  saveSettingsBtn.addEventListener('click', () => {
    const binId = binIdInput.value.trim();
    const apiKey = apiKeyInput.value.trim();
    if (binId && apiKey) {
      window.Store.setCredentials(binId, apiKey);
      alert('Connected!');
      settingsModal.style.display = 'none';
      renderCards(); // Reload
    } else {
      alert('Please enter both keys.');
    }
  });

  prevBtn.addEventListener('click', () => {
    state.currentDate = getNextDate(state.currentDate, -1);
    renderCards();
  });

  nextBtn.addEventListener('click', () => {
    state.currentDate = getNextDate(state.currentDate, 1);
    renderCards();
  });

  // Dark Mode Init & Toggle
  const isDarkMode = localStorage.getItem('darkMode') === 'true';
  if (isDarkMode) {
    document.body.classList.add('dark-mode');
    toggleThemeBtn.innerText = 'Light Mode';
  }

  toggleThemeBtn.addEventListener('click', () => {
    document.body.classList.toggle('dark-mode');
    const isDark = document.body.classList.contains('dark-mode');
    localStorage.setItem('darkMode', isDark);
    toggleThemeBtn.innerText = isDark ? 'Light Mode' : 'Dark Mode';
  });

  printBtn.addEventListener('click', () => {
    window.print();
  });

  // Initial Render
  renderCards();
});
