import { useDispatch, useSelector } from 'react-redux';
import Board from './components/Board';
import Controls from './components/Controls';
import TeamSetup from './components/TeamSetup';
import { QUESTIONS } from './data/questions';
import { ROUNDS_PER_GAME, endGame, resetGame } from './store/gameSlice';

export default function App() {
  const dispatch = useDispatch();
  const { status, teams, round, roundNumber } = useSelector((s) => s.game);

  if (status === 'setup') {
    return (
      <div className="app center">
        <TeamSetup />
      </div>
    );
  }

  if (status === 'over') {
    const ranked = [...teams].sort((a, b) => b.score - a.score);
    return (
      <div className="app center">
        <h1 className="logo">FINAL<br />RESULTS</h1>
        <ol className="final">
          {ranked.map((t, i) => (
            <li key={i} className={i === 0 ? 'winner' : ''}>
              <span>{i === 0 ? '👑 ' : ''}{t.name}</span>
              <strong>{t.score}</strong>
            </li>
          ))}
        </ol>
        <button className="start" onClick={() => dispatch(resetGame())}>Play Again</button>
      </div>
    );
  }

  const q = QUESTIONS[round.roundIndex];
  const liveTeam = round.answering ?? round.stealTeam;

  return (
    <div className="app">
      <div className="topbar">
        <span className="brand">FAMILY FEUD</span>
        <div className="top-actions">
          <button className="ghost" onClick={() => dispatch(endGame())}>End game</button>
          <button
            className="ghost"
            onClick={() => window.confirm('Reset everything and go back to team setup?') && dispatch(resetGame())}
          >
            Reset
          </button>
        </div>
      </div>

      <header className="scores">
        {teams.map((t, i) => (
          <div key={i} className={`team ${liveTeam === i ? 'active' : ''}`}>
            <span className="team-name">{t.name}</span>
            <span className="score">{t.score}</span>
          </div>
        ))}
      </header>

      <section className="question">
        <span className="round-label">Round {roundNumber} / {ROUNDS_PER_GAME}</span>
        <h2>{q.question}</h2>
        <div className="pot">POT <strong>{round.pot}</strong></div>
      </section>

      <Board />
      <Controls />
    </div>
  );
}