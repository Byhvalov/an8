const KEYS = {
  ArrowUp: 'up', KeyW: 'up', ArrowLeft: 'left', KeyA: 'left',
  ArrowDown: 'down', KeyS: 'down', ArrowRight: 'right', KeyD: 'right'
};

function swipe(x, y) {
  if (Math.max(Math.abs(x), Math.abs(y)) < 30) return null;
  if (Math.abs(x) > Math.abs(y)) return x > 0 ? 'right' : 'left';
  return y > 0 ? 'down' : 'up';
}

export class GameUI {
  constructor(game, storage) {
    this.game = game;
    this.storage = storage;
    this.best = Math.max(storage.getBestScore(), game.score);
    const select = id => document.getElementById(id);
    this.field = select('board');
    this.overlay = select('overlay');
    this.outcome = select('outcome');
    this.result = select('result');
    this.score = select('score');
    this.record = select('best');
    this.gain = select('gain');
    this.undoButton = select('undo');
    this.retry = select('retry');
    this.continueButton = select('continue');
    this.undoLost = select('undo-lost');
    this.objective = select('objective');
    this.touch = null;


    const cells = document.createDocumentFragment();
    this.cells = this.game.board.map(row => row.map(() => {
      const cell = document.createElement('div');
      cell.className = 'cell';
      cells.append(cell);
      return cell;
    }));
    this.field.prepend(cells);

    select('restart').addEventListener('click', () => this.restart());
    this.retry.addEventListener('click', () => this.restart());
    this.undoButton.addEventListener('click', () => this.undo());
    this.undoLost.addEventListener('click', () => this.undo());
    this.continueButton.addEventListener('click', () => {
      this.game.continueGame();
      this.save();
      this.render();
    });
    this.gain.addEventListener('animationend', () => { this.gain.hidden = true; });
    this.bindInput();
    this.render();
  }

  bindInput() {
    document.addEventListener('keydown', event => {
      if (event.altKey || event.shiftKey) return;
      if ((event.ctrlKey || event.metaKey) && event.code === 'KeyZ') {
        event.preventDefault();
        this.undo();
      } else if (!event.ctrlKey && !event.metaKey && KEYS[event.code]) {
        event.preventDefault();
        this.move(KEYS[event.code]);
      }
    });
    this.field.addEventListener('touchstart', event => {
      if (event.touches.length !== 1 || event.target.closest('button')) {
        this.touch = null;
        return;
      }
      this.touch = event.changedTouches[0];
    }, { passive: true });
    this.field.addEventListener('touchend', event => {
      if (!this.touch) return;
      const start = this.touch;
      this.touch = null;
      const end = [...event.changedTouches].find(touch => touch.identifier === start.identifier);
      if (!end) return;
      const direction = swipe(end.clientX - start.clientX, end.clientY - start.clientY);
      if (direction) this.move(direction);
    }, { passive: true });
    this.field.addEventListener('touchcancel', () => { this.touch = null; });
  }

  move(direction) {
    const result = this.game.move(direction);
    if (!result.moved) return;
    this.save();
    this.render(result.spawned, result.gainedScore);
  }

  undo() {
    if (!this.game.undo()) return;
    this.save();
    this.render();
  }

  restart() {
    this.storage.clearGameState();
    this.game.reset();
    this.render();
  }

  save() {
    this.best = Math.max(this.best, this.game.score, this.storage.getBestScore());
    this.storage.saveBestScore(this.best);
    this.storage.saveGameState(this.game.serialize());
  }

  render(spawned = null, gained = 0) {
    this.game.board.forEach((row, y) => row.forEach((value, x) => {
      const cell = this.cells[y][x];
      cell.className = 'cell tile-' + (value > 2048 ? 'super' : value);
      cell.textContent = value ? String(value) : '';
      cell.setAttribute('aria-label', value ? String(value) : 'Пусто');
    }));
    if (spawned) {
      const cell = this.cells[spawned.row][spawned.col];
      void cell.offsetWidth;
      cell.classList.add('tile-new');
    }

    this.score.textContent = this.game.score;
    this.record.textContent = this.best;
    this.undoButton.disabled = this.game.history.length === 0;
    this.undoButton.textContent = 'Отменить ход (' + this.game.history.length + ')';
    this.gain.hidden = true;
    if (gained > 0) {
      this.gain.textContent = '+' + gained;
      void this.gain.offsetWidth;
      this.gain.hidden = false;
    }

    this.renderObjective();
    this.renderOverlay();
  }

  renderOverlay() {
    const wasHidden = this.overlay.hidden;
    const active = this.game.status === 'playing';
    const won = this.game.status === 'won';
    this.overlay.hidden = active;
    if (active) {
      if (!wasHidden) this.field.focus({ preventScroll: true });
      return;
    }
    this.outcome.textContent = won ? 'Победа! Вы собрали 2048' : 'Игра окончена';
    this.result.textContent = 'Итоговый счёт: ' + this.game.score;
    this.continueButton.hidden = !won;
    this.undoLost.hidden = won || this.game.history.length === 0;
    this.retry.textContent = won ? 'Начать заново' : 'Попробовать снова';
    if (wasHidden) (won ? this.continueButton : this.retry).focus({ preventScroll: true });
  }

  renderObjective() {

    const corners = [[0, 0], [0, 3], [3, 0], [3, 3]];
    const tile = Math.max(...corners.map(([row, col]) => this.game.board[row][col]));
    this.objective.textContent = tile >= 64 ? 'Цель выполнена' : 'Максимум в углах: ' + tile;
  }
}
