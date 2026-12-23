/* ------------------------------------------------------------------------
 * Crawlspace: one saved run, kept in this browser.
 *
 * Rogue saved your game so you could stop for dinner, not so you could take a
 * fight back, and deleted the file when you died. So does this: the run is
 * written after every turn and cleared by death.
 *
 * Storage can be missing, full or blocked (private windows, embedded frames).
 * None of that should ever stop the game, so every failure just means "no save".
 * ---------------------------------------------------------------------- */
const SAVE_KEY = "crawlspace.run";

export function createSaveSlot(getStorage = () => window.localStorage) {
  function attempt(action) {
    try {
      return action(getStorage());
    } catch {
      return null;
    }
  }

  return {
    load: () => attempt((storage) => JSON.parse(storage.getItem(SAVE_KEY))),
    clear: () => attempt((storage) => storage.removeItem(SAVE_KEY)),
    // Call after every command. A finished run is not worth keeping. Returns
    // false if the browser would not take it.
    keep(game) {
      return attempt((storage) => {
        if (game.gameOver) storage.removeItem(SAVE_KEY);
        else storage.setItem(SAVE_KEY, JSON.stringify(game.snapshot()));
        return true;
      }) === true;
    },
  };
}
