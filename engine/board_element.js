// engine/board_element.js — Pure-leaf <atlas-board> Web Component (zero Three.js / WebGL).
// Wraps mountBoard() with standard attributes (src, board, subject, variant, theme, mode)
// and bubbles CustomEvents (atlas-board:height, atlas-board:assisted, atlas-board:step,
// atlas-board:predict, atlas-board:playback) for React, static HTML, and WKWebView hosts.

import { mountBoard } from './board.js';

const BaseElement = typeof HTMLElement === 'function' ? HTMLElement : class {};

export class AtlasBoardElement extends BaseElement {
  static get observedAttributes() {
    return ['src', 'board', 'subject', 'variant', 'theme', 'mode'];
  }

  constructor() {
    super();
    this._spec = null;
    this._controller = null;
    this._resizeObserver = null;
    this._mountToken = 0;
  }

  get spec() {
    return this._spec;
  }

  set spec(nextSpec) {
    this._spec = nextSpec || null;
    if (this.isConnected) this._remount();
  }

  get controller() {
    return this._controller;
  }

  connectedCallback() {
    this._applyThemeAttribute();
    this._remount();
  }

  disconnectedCallback() {
    this._mountToken++;
    this._teardown();
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal === newVal) return;
    if (name === 'theme') {
      this._applyThemeAttribute();
      return;
    }
    if (name === 'mode' && this._controller) {
      this._controller.setMode(newVal === 'text' ? 'text' : 'board');
      return;
    }
    if (this.isConnected) this._remount();
  }

  _applyThemeAttribute() {
    if (typeof this.setAttribute !== 'function') return;
    const theme = this.getAttribute('theme');
    if (theme === 'dark' || theme === 'light') {
      this.dataset.theme = theme;
    } else if (this.dataset) {
      delete this.dataset.theme;
    }
  }

  _emit(type, detail) {
    if (typeof CustomEvent !== 'function' || typeof this.dispatchEvent !== 'function') return;
    this.dispatchEvent(new CustomEvent(type, { bubbles: true, composed: true, detail }));
  }

  _teardown() {
    if (this._resizeObserver) {
      this._resizeObserver.disconnect();
      this._resizeObserver = null;
    }
    if (this._controller) {
      this._controller.destroy();
      this._controller = null;
    }
  }

  async _resolveSpec() {
    if (this._spec) return this._spec;
    const src = this.getAttribute('src');
    if (!src) return null;
    const mod = await import(/* @vite-ignore */ src);
    const boardId = this.getAttribute('board');
    if (boardId && mod.BOARDS && mod.BOARDS[boardId]) return mod.BOARDS[boardId];
    if (boardId && typeof mod.getBoard === 'function') return mod.getBoard(boardId);
    if (mod.default && typeof mod.default === 'object') {
      if (boardId && mod.default[boardId]) return mod.default[boardId];
      if (Array.isArray(mod.default.steps)) return mod.default;
    }
    if (mod.BOARDS && typeof mod.BOARDS === 'object') {
      const first = Object.values(mod.BOARDS)[0];
      if (first) return first;
    }
    return null;
  }

  async _remount() {
    const token = ++this._mountToken;
    this._teardown();
    let resolved = null;
    try {
      resolved = await this._resolveSpec();
    } catch (err) {
      if (token === this._mountToken) {
        this._emit('atlas-board:error', { message: String(err?.message || err) });
      }
      return;
    }
    if (token !== this._mountToken || !resolved || !this.isConnected) return;

    const subject = this.getAttribute('subject') || resolved.subject || undefined;
    const variant = this.getAttribute('variant') || undefined;
    const initialMode = this.getAttribute('mode') === 'text' ? 'text' : 'board';

    this._controller = mountBoard(this, resolved, {
      subject,
      variant,
      initialMode,
      onAssisted: detail => this._emit('atlas-board:assisted', detail),
      onStepChange: (stepIndex, step, ctx) => this._emit('atlas-board:step', { stepIndex, step, ...ctx }),
      onPredict: detail => this._emit('atlas-board:predict', detail),
      onPlaybackStateChange: detail => this._emit('atlas-board:playback', detail),
    });

    const reportHeight = () => {
      const h = Math.ceil(this.getBoundingClientRect?.().height || this.scrollHeight || 0);
      if (h > 0) this._emit('atlas-board:height', { height: h, boardId: resolved.id || '' });
    };

    if (typeof ResizeObserver === 'function') {
      this._resizeObserver = new ResizeObserver(reportHeight);
      this._resizeObserver.observe(this);
    }
    reportHeight();
  }
}

export function defineAtlasBoardElement(tagName = 'atlas-board') {
  if (typeof customElements !== 'undefined' && !customElements.get(tagName)) {
    customElements.define(tagName, AtlasBoardElement);
  }
  return AtlasBoardElement;
}

defineAtlasBoardElement();
