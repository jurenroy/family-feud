import { createSlice } from '@reduxjs/toolkit';
import { QUESTIONS } from '../data/questions';

export const ROUNDS_PER_GAME = 5;
export const MAX_STRIKES = 3;

// Ignore case, punctuation, and (parenthetical notes)
const clean = (s) =>
  s.replace(/\(.*?\)/g, '').toLowerCase().replace(/[^a-z0-9ñ ]/g, '').replace(/\s+/g, ' ').trim();

// Index of the hidden answer the guess matches, or -1
export const matchIndex = (roundIndex, guess) => {
  const g = clean(guess);
  if (!g) return -1;
  return QUESTIONS[roundIndex].answers.findIndex(({ text }) =>
    text.split('/').some((alt) => clean(alt) === g)
  );
};

// Random question the host hasn't used yet (called from components, not reducers)
export const pickRandomUnused = (used) => {
  const pool = QUESTIONS.map((_, i) => i).filter((i) => !used.includes(i));
  if (!pool.length) return -1;
  return pool[Math.floor(Math.random() * pool.length)];
};

const newRound = (roundIndex) => ({
  roundIndex,
  revealed: QUESTIONS[roundIndex].answers.map(() => false),
  pot: 0,
  strikes: 0,        // shared by the whole round
  answering: null,   // team the host picked for this answer
  owner: null,       // team that last scored; gets the pot unless stolen
  phase: 'choose',   // 'choose' | 'guess' | 'stealPick' | 'steal' | 'done'
  struckTeam: null,  // team that gave the 3rd strike
  stealTeam: null,
  lastEvent: null,
});

const initialState = {
  status: 'setup',   // 'setup' | 'playing' | 'over'
  teams: [],
  roundNumber: 0,
  usedQuestions: [],
  round: null,
};

// Add a correct answer to the pot. Ends the round if everything is revealed.
const revealAt = (state, idx, team, eventType = 'correct') => {
  const r = state.round;
  const { text, points } = QUESTIONS[r.roundIndex].answers[idx];
  r.revealed[idx] = true;
  r.pot += points;
  r.owner = team;
  r.lastEvent = { type: eventType, text, points };

  if (r.revealed.every(Boolean)) {
    state.teams[r.owner].score += r.pot;
    r.phase = 'done';
  } else {
    r.answering = null;
    r.phase = 'choose';
  }
};

const gameSlice = createSlice({
  name: 'game',
  initialState,
  reducers: {
    startGame(state, { payload: { names, firstIdx } }) {
      state.status = 'playing';
      state.teams = names.map((name) => ({ name, score: 0 }));
      state.roundNumber = 1;
      state.usedQuestions = [firstIdx];
      state.round = newRound(firstIdx);
    },

    // Host taps which team answers next
    chooseTeam(state, { payload: team }) {
      const r = state.round;
      if (r.phase !== 'choose') return;
      r.answering = team;
      r.phase = 'guess';
    },

    // Host types what the answering team said
    submitGuess(state, { payload: text }) {
      const r = state.round;

      if (r.phase === 'guess') {
        const idx = matchIndex(r.roundIndex, text);

        if (idx === -1) {
          r.strikes += 1;
          r.lastEvent = { type: 'wrong' };
          if (r.strikes >= MAX_STRIKES) {
            r.struckTeam = r.answering;
            r.answering = null;
            r.phase = 'stealPick';
            r.lastEvent = { type: 'threeStrikes' };
          } else {
            r.answering = null;
            r.phase = 'choose';
          }
          return;
        }

        if (r.revealed[idx]) {
          r.lastEvent = { type: 'dup', text };
          return;
        }

        revealAt(state, idx, r.answering);
        return;
      }

      if (r.phase === 'steal') {
        const idx = matchIndex(r.roundIndex, text);

        if (idx !== -1 && !r.revealed[idx]) {
          // Correct steal: add the matched points to the pot and award the pot.
          // The card stays hidden until the host clicks it.
          const { text: answer, points } = QUESTIONS[r.roundIndex].answers[idx];
          r.pot += points;
          state.teams[r.stealTeam].score += r.pot;
          r.lastEvent = { type: 'stealWin', text: answer, points };
        } else {
          // Failed steal: the team that scored keeps the pot
          if (r.owner !== null) state.teams[r.owner].score += r.pot;
          r.lastEvent = { type: 'stealFail' };
        }

        r.phase = 'stealDone';
        return;
      }
    },

    // Host picks the non-striking team that gets the steal
    pickStealTeam(state, { payload: team }) {
      const r = state.round;
      if (r.phase !== 'stealPick' || team === r.struckTeam) return;
      r.stealTeam = team;
      r.phase = 'steal';
    },

    // Host clicks a hidden card. During a steal, points were already awarded, so this only flips the card.
    hostReveal(state, { payload: idx }) {
        const r = state.round;
        if (r.revealed[idx]) return;
        if (r.phase === 'stealDone') {
          r.revealed[idx] = true;
          return;
        }
        if (r.phase !== 'guess') return;
        revealAt(state, idx, r.answering, 'host');
      },

      nextRound(state, { payload: nextIdx }) {
        const r = state.round;
        if (r.phase !== 'done' && r.phase !== 'stealDone') return;
  
        if (state.roundNumber >= ROUNDS_PER_GAME || nextIdx < 0) {
          state.status = 'over';
          return;
        }
  
        state.roundNumber += 1;
        state.usedQuestions.push(nextIdx);
        state.round = newRound(nextIdx);
      },

    endGame(state) {
      state.status = 'over';
    },

    resetGame() {
      return initialState;
    },
  },
});

export const {
  startGame,
  chooseTeam,
  submitGuess,
  pickStealTeam,
  hostReveal,
  nextRound,
  endGame,
  resetGame,
} = gameSlice.actions;

export default gameSlice.reducer;