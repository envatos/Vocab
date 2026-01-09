/**
 * Store.js
 * Handles interactions with JSONBin.io.
 * Data format remains similar, but wrapped in a root object if needed by the bin.
 */

const CREDENTIALS_KEY = 'vocab_app_creds'; // { binId, apiKey }

const Store = {
  // Save credentials
  setCredentials: (binId, apiKey) => {
    localStorage.setItem(CREDENTIALS_KEY, JSON.stringify({ binId, apiKey }));
  },

  getCredentials: () => {
    const data = localStorage.getItem(CREDENTIALS_KEY);
    return data ? JSON.parse(data) : null;
  },

  hasCredentials: () => {
    const creds = Store.getCredentials();
    return creds && creds.binId && creds.apiKey;
  },

  // Fetch all data from the bin
  getAllData: async () => {
    const creds = Store.getCredentials();
    if (!creds) throw new Error("Missing Cloud Credentials");

    const response = await fetch(`https://api.jsonbin.io/v3/b/${creds.binId}/latest`, {
      method: 'GET',
      headers: {
        'X-Master-Key': creds.apiKey
      }
    });

    if (!response.ok) {
      if (response.status === 401 || response.status === 403) throw new Error("Invalid Credentials");
      throw new Error("Failed to fetch data");
    }

    const json = await response.json();
    return json.record || {};
  },

  // Get words for a specific date
  getWordsByDate: async (dateStr) => {
    try {
      const data = await Store.getAllData();
      return data[dateStr] || null;
    } catch (e) {
      console.error(e);
      throw e;
    }
  },

  // Save words (fetches current, updates, puts back)
  // Note: JSONBin standard update replaces the whole bin.
  saveWords: async (dateStr, wordsArray) => {
    const creds = Store.getCredentials();
    if (!creds) throw new Error("Missing Cloud Credentials");

    // 1. Get current data
    let currentData = {};
    try {
      currentData = await Store.getAllData();
    } catch (e) {
      // If fetch fails, maybe bin is empty or first time. 
      // But usually we need to read before write to avoid overwriting other days.
      console.warn("Could not fetch existing data, assuming empty or overwrite", e);
    }

    // 2. Update local object
    currentData[dateStr] = wordsArray;

    // 3. PUT back to bin
    const response = await fetch(`https://api.jsonbin.io/v3/b/${creds.binId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'X-Master-Key': creds.apiKey
      },
      body: JSON.stringify(currentData)
    });

    if (!response.ok) throw new Error("Failed to save data to cloud");

    return await response.json();
  }
};

window.Store = Store;
