import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

afterEach(cleanup);

// jsdom has no modal dialogs. This stand-in only tracks `open` and fires `close`, at once instead
// of a moment later as browsers do. The real Esc key, focus trap and backdrop, and a dialog that is
// shown again before `close` arrives, have to be checked in a browser.
HTMLDialogElement.prototype.showModal = function () {
  this.open = true;
};
HTMLDialogElement.prototype.close = function () {
  if (!this.open) return;
  this.open = false;
  this.dispatchEvent(new Event('close'));
};
