// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { hasPin, isUnlocked, lock, setPin, unlock } from '../src/ui/admin';
import { boardHTML, resultDoneHTML, resultFormHTML } from '../src/ui/leaderboard';
import { saveScore } from '../src/game/storage';

afterEach(() => {
  lock();
  localStorage.clear();
});

const PIN = '2580';
const PIN_KEY = 'skelplay:admin-pin';

describe('admin lock', () => {
  it('starts without a PIN and nothing unlocks it', async () => {
    expect(hasPin()).toBe(false);
    expect(await unlock(PIN)).toBe(false);
    expect(await unlock('')).toBe(false);
    expect(isUnlocked()).toBe(false);
  });
  it('unlocks only with the PIN set on this device, and relocks', async () => {
    expect(await setPin(PIN)).toBe(true);
    expect(isUnlocked()).toBe(true);
    lock();
    expect(await unlock('2581')).toBe(false);
    expect(isUnlocked()).toBe(false);
    expect(await unlock(PIN)).toBe(true);
    expect(isUnlocked()).toBe(true);
  });
  it('stores a salted hash, never the PIN itself', async () => {
    await setPin(PIN);
    const first = JSON.parse(localStorage.getItem(PIN_KEY)!);
    expect(Object.keys(first).sort()).toEqual(['hash', 'iterations', 'salt']);
    expect(first.hash).toMatch(/^[0-9a-f]{64}$/);
    await setPin(PIN);
    expect(JSON.parse(localStorage.getItem(PIN_KEY)!).hash).not.toBe(first.hash);
  });
  it('rejects bad PINs, and changing a PIN while locked', async () => {
    for (const bad of ['', '123', '12a4', '1234567890123']) expect(await setPin(bad)).toBe(false);
    expect(hasPin()).toBe(false);
    await setPin(PIN);
    lock();
    expect(await setPin('9999')).toBe(false);
    expect(await unlock(PIN)).toBe(true);
    expect(await setPin('9999')).toBe(true);
    lock();
    expect(await unlock(PIN)).toBe(false);
  });
  it('ignores a leftover unlock flag when no PIN is set', () => {
    sessionStorage.setItem('skelplay:admin', '1');
    expect(isUnlocked()).toBe(false);
  });
});

describe('boardHTML', () => {
  it('shows empty state without scores', () => {
    expect(boardHTML('fruit')).toContain('첫 주인공');
  });
  it('escapes names and ranks by score', () => {
    saveScore('fruit', { name: '<b>해커</b>', score: 5 });
    saveScore('fruit', { name: '1등', score: 99 });
    const html = boardHTML('fruit');
    expect(html).not.toContain('<b>');
    expect(html).toContain('&lt;b&gt;');
    expect(html.indexOf('1등')).toBeLessThan(html.indexOf('해커'));
  });
});

describe('boardHTML highlight', () => {
  it('marks the matching entry NEW', () => {
    saveScore('duo', { name: '나', score: 20 });
    saveScore('duo', { name: '너', score: 40 });
    const html = boardHTML('duo', { name: '나', score: 20 });
    expect(html).toContain('board-new');
    expect(html).toContain('NEW');
  });
  it('marks nothing without highlight', () => {
    saveScore('duo', { name: '나', score: 20 });
    expect(boardHTML('duo')).not.toContain('board-new');
  });
});

describe('result overlay states', () => {
  it('registration state shows the form', () => {
    expect(resultFormHTML(100)).toContain('regform');
    expect(resultFormHTML(100)).toContain('다시 도전');
  });
  it('done state hides the form and keeps retry', () => {
    const html = resultDoneHTML(100);
    expect(html).toContain('다시 도전');
    expect(html).not.toContain('regform');
  });
});
