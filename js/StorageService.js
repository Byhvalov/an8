export class StorageService {
  constructor() {
    this.bestKey = 'ceramics_best';
    this.stateKey = 'ceramics_state';
  }

  getBestScore() {
    try {
      const value = Number(localStorage.getItem(this.bestKey));
      return Number.isSafeInteger(value) && value > 0 ? value : 0;
    } catch {
      return 0;
    }
  }

  saveBestScore(score) {
    if (!Number.isSafeInteger(score) || score <= this.getBestScore()) return;
    try {
      localStorage.setItem(this.bestKey, String(score));
    } catch {}
  }

  loadGameState() {
    try {
      const data = JSON.parse(localStorage.getItem(this.stateKey));
      return data && Array.isArray(data.board) ? data : null;
    } catch {
      return null;
    }
  }

  saveGameState(state) {
    try {
      localStorage.setItem(this.stateKey, JSON.stringify(state));
    } catch {}
  }

  clearGameState() {
    try {
      localStorage.removeItem(this.stateKey);
    } catch {}
  }
}
