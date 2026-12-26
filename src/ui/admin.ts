// 관리자 모드 잠금. 핀 번호는 소스에 두지 않고 기기마다 선생님이 직접 정한다.
// 저장되는 것은 무작위 솔트를 섞은 PBKDF2 해시뿐이며 원래 번호는 남지 않는다.
// 점수처럼 이 브라우저의 localStorage만 지키는 가림막이다: 개발자 도구를 다루는
// 사람까지 막아야 하는 데이터가 생기면 서버 인증을 둘 것.
const UNLOCK_KEY = 'skelplay:admin';
const PIN_KEY = 'skelplay:admin-pin';
const ITERATIONS = 600_000;

export const PIN_MIN = 4;
export const PIN_MAX = 12;

interface PinRecord {
  salt: string;
  hash: string;
  iterations: number;
}

const HEX_32_BYTES = /^[0-9a-f]{64}$/;
const HEX_16_BYTES = /^[0-9a-f]{32}$/;

function toHex(bytes: Uint8Array): string {
  return [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function fromHex(hex: string): Uint8Array<ArrayBuffer> {
  return Uint8Array.from(hex.match(/../g) ?? [], (h) => parseInt(h, 16));
}

async function derive(pin: string, salt: string, iterations: number): Promise<string> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, [
    'deriveBits'
  ]);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: fromHex(salt), iterations },
    key,
    256
  );
  return toHex(new Uint8Array(bits));
}

function readPin(): PinRecord | null {
  try {
    const rec = JSON.parse(localStorage.getItem(PIN_KEY) ?? 'null') as PinRecord | null;
    if (!rec || !HEX_16_BYTES.test(rec.salt) || !HEX_32_BYTES.test(rec.hash)) return null;
    return Number.isInteger(rec.iterations) && rec.iterations > 0 ? rec : null;
  } catch {
    return null;
  }
}

export function hasPin(): boolean {
  return readPin() !== null;
}

export function isValidPin(pin: string): boolean {
  return new RegExp(`^\\d{${PIN_MIN},${PIN_MAX}}$`).test(pin);
}

// 새 핀 번호를 이 기기에 저장한다. 이미 정해져 있으면 잠금을 푼 상태에서만 바꿀 수 있다.
export async function setPin(pin: string): Promise<boolean> {
  if (!isValidPin(pin) || (hasPin() && !isUnlocked())) return false;
  try {
    const salt = toHex(crypto.getRandomValues(new Uint8Array(16)));
    const hash = await derive(pin, salt, ITERATIONS);
    localStorage.setItem(PIN_KEY, JSON.stringify({ salt, hash, iterations: ITERATIONS }));
    sessionStorage.setItem(UNLOCK_KEY, '1');
  } catch {
    // 저장소가 막혔거나 암호화 기능이 없는 환경(비HTTPS)에서는 열지 않는다.
    return false;
  }
  return isUnlocked();
}

export function isUnlocked(): boolean {
  try {
    return hasPin() && sessionStorage.getItem(UNLOCK_KEY) === '1';
  } catch {
    return false;
  }
}

export async function unlock(pin: string): Promise<boolean> {
  const rec = readPin();
  if (!rec) return false;
  try {
    if ((await derive(pin, rec.salt, rec.iterations)) !== rec.hash) return false;
    sessionStorage.setItem(UNLOCK_KEY, '1');
  } catch {
    return false;
  }
  return isUnlocked();
}

export function lock(): void {
  try {
    sessionStorage.removeItem(UNLOCK_KEY);
  } catch {
    // 무시
  }
}
