import '@testing-library/jest-dom';

// jsdom doesn't implement ResizeObserver, but useVirtualList relies on it
// to measure row heights. A minimal stub is enough for tests: we don't
// need real layout measurements, just for the observer API to exist.
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}

if (typeof globalThis.ResizeObserver === 'undefined') {
  globalThis.ResizeObserver = ResizeObserverStub as unknown as typeof ResizeObserver;
}
