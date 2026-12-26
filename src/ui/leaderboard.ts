import './leaderboard.css';
import { topScores } from '../game/storage';
import { esc } from './modal';
import type { PlayableId } from './app';

function fmtDate(ms?: number): string {
  if (!ms) return '';
  const d = new Date(ms);
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

// 리더보드 목록. 메달은 모양(원·사각·외곽선)으로 순위를 구분한다 (WCAG 1.4.1).
// highlight와 이름·점수가 같은 첫 행은 NEW 표시로 강조한다.
export function boardHTML(gameId: PlayableId, highlight?: { name: string; score: number }): string {
  const list = topScores(gameId);
  if (list.length === 0) {
    return `<p class="board-empty">아직 기록이 없어요. 첫 주인공이 되어 보세요.</p>`;
  }
  let marked = false;
  return (
    `<ol class="board">` +
    list
      .map((s, i) => {
        const isNew =
          !marked && highlight !== undefined && s.name === highlight.name && s.score === highlight.score;
        if (isNew) marked = true;
        return (
          `<li class="board-row${isNew ? ' board-new' : ''}"><span class="medal medal-${Math.min(i + 1, 3)}" aria-hidden="true">${i + 1}</span>` +
          `<span class="board-name">${esc(s.name)}${isNew ? ' <span class="board-newtag">NEW</span>' : ''}</span>` +
          `<span class="board-score">${s.score}점</span>` +
          (s.date ? `<span class="board-date">${esc(fmtDate(s.date))}</span>` : '') +
          `</li>`
        );
      })
      .join('') +
    `</ol>`
  );
}

// 60초 종료 오버레이: 등록 전(폼+다시 도전)과 등록 후(다시 도전만).
export function resultFormHTML(score: number): string {
  return (
    `<p>60초 챌린지 종료! ${score}점</p>` +
    `<form id="regform"><p><label for="regname">리더보드에 올릴 이름</label></p>` +
    `<p><input id="regname" name="regname" maxlength="12" autocomplete="off" aria-describedby="reg-err"> ` +
    `<button type="submit" class="btn">등록</button></p>` +
    `<p id="reg-err" class="form-err" role="alert"></p></form>` +
    `<button type="button" id="again" class="btn btn-pulse">다시 도전</button>`
  );
}

export function resultDoneHTML(score: number): string {
  return (
    `<p>60초 챌린지 종료! ${score}점 — 등록 완료!</p>` +
    `<button type="button" id="again" class="btn btn-pulse">다시 도전</button>`
  );
}

export function refreshBoard(root: ParentNode, gameId: PlayableId): void {
  const ol = root.querySelector('#ranks');
  if (ol) ol.innerHTML = boardHTML(gameId);
}
