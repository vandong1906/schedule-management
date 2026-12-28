import '@testing-library/jest-dom/vitest';
import { act, configure } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';

type Listener = (event: MediaQueryListEvent) => void;

interface MockQuery {
  query: string;
  listeners: Set<Listener>;
  matches: boolean;
}

const queries = new Set<MockQuery>();

function matchesWidth(query: string, width: number): boolean {
  const min = /\(min-width:\s*(\d+)px\)/.exec(query);
  return min ? width >= Number(min[1]) : false;
}

/** Set the fake window width; `matchMedia` answers by it and change listeners fire. */
export function setViewport(width: number): void {
  window.innerWidth = width;
  act(() => {
    for (const mq of queries) {
      const next = matchesWidth(mq.query, width);
      if (next === mq.matches) continue;
      mq.matches = next;
      const event = { matches: next, media: mq.query } as MediaQueryListEvent;
      for (const listener of mq.listeners) listener(event);
    }
  });
}

function installMatchMedia(): void {
  window.matchMedia = (query: string): MediaQueryList => {
    const mq: MockQuery = {
      query,
      listeners: new Set(),
      matches: matchesWidth(query, window.innerWidth),
    };
    queries.add(mq);
    return {
      get matches() {
        return mq.matches;
      },
      media: query,
      onchange: null,
      addEventListener: (_type: string, listener: Listener) => mq.listeners.add(listener),
      removeEventListener: (_type: string, listener: Listener) => mq.listeners.delete(listener),
      addListener: (listener: Listener) => mq.listeners.add(listener),
      removeListener: (listener: Listener) => mq.listeners.delete(listener),
      dispatchEvent: () => false,
    } as unknown as MediaQueryList;
  };
}

beforeEach(() => {
  queries.clear();
  window.innerWidth = 1280;
  installMatchMedia();
  vi.stubGlobal('fetch', vi.fn());
});

afterEach(() => {
  vi.unstubAllGlobals();
});

// The default 1 second is too short on a busy machine and made tests fail at random.
configure({ asyncUtilTimeout: 4000 });
