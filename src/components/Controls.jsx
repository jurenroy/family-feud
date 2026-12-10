import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  MAX_STRIKES,
  ROUNDS_PER_GAME,
  chooseTeam,
  nextRound,
  pickRandomUnused,
  pickStealTeam,
  submitGuess,
} from '../store/gameSlice';

const EVENT_MESSAGES = {
  correct: (e) => `✅ "${e.text}" for ${e.points} pts!`,
  host: (e) => `🎯 Host revealed "${e.text}" for ${e.points} pts`,
  wrong: () => '❌ STRIKE!',
  threeStrikes: () => '💀 THREE STRIKES! Steal time...',
  dup: (e) => `Already on the board: "${e.text}"`,
  stealWin: (e) => `🎉 STEAL! "${e.text}" for ${e.points} pts, and the team gets the pot!`,
  stealFail: () => '🙅 Steal failed. The pot stays with the team that scored it.',
};

export default function Controls() {
  const dispatch = useDispatch();
  const { round, teams, roundNumber, usedQuestions } = useSelector((s) => s.game);
  const [guess, setGuess] = useState('');

  const ev = round.lastEvent;
  const msg = ev && EVENT_MESSAGES[ev.type]?.(ev);
  const isLast = roundNumber >= ROUNDS_PER_GAME;

  const submit = (e) => {
    e.preventDefault();
    if (!guess.trim()) return;
    dispatch(submitGuess(guess));
    setGuess('');
  };

  const form = (placeholder) => (
    <form onSubmit={submit} className="guess-form">
      <input
        autoFocus
        value={guess}
        onChange={(e) => setGuess(e.target.value)}
        placeholder={placeholder}
      />
      <button type="submit">Submit</button>
    </form>
  );

  return (
    <div className="controls panel">
      <div className="strikes">
        {Array.from({ length: MAX_STRIKES }).map((_, i) => (
          <span key={i} className={`x ${i < round.strikes ? 'on' : ''}`}>✕</span>
        ))}
      </div>

      {msg && <div className={`banner ${ev.type}`}>{msg}</div>}

      {round.phase === 'choose' && (
        <>
          <p className="prompt">Host: who is answering?</p>
          <div className="team-picks">
            {teams.map((t, i) => (
              <button key={i} className="pick" onClick={() => dispatch(chooseTeam(i))}>
                {t.name}
              </button>
            ))}
          </div>
        </>
      )}

      {round.phase === 'guess' && (
        <>
          <p className="prompt">
            🎤 <strong>{teams[round.answering].name}</strong> is answering
          </p>
          {form('Type what they said...')}
        </>
      )}

      {round.phase === 'stealPick' && (
        <>
          <div className="banner steal">STEAL! Host picks the team that gets one chance</div>
          <div className="team-picks">
            {teams.map(
              (t, i) =>
                i !== round.struckTeam && (
                  <button key={i} className="pick steal-pick" onClick={() => dispatch(pickStealTeam(i))}>
                    {t.name}
                  </button>
                )
            )}
          </div>
        </>
      )}

      {round.phase === 'steal' && (
        <>
          <p className="prompt">
            🎯 <strong>{teams[round.stealTeam].name}</strong> steals!
          </p>
          {form('Steal answer...')}
        </>
      )}

      {round.phase === 'stealDone' && (
        <p className="prompt">Host: click the cards to reveal them one by one</p>
      )}

      {(round.phase === 'done' || round.phase === 'stealDone') && (
        <button className="next" onClick={() => dispatch(nextRound(pickRandomUnused(usedQuestions)))}>
          {isLast ? '🏆 Final Results' : 'Next Question →'}
        </button>
      )}
    </div>
  );
}