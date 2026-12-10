import { useDispatch, useSelector } from 'react-redux';
import { QUESTIONS } from '../data/questions';
import { hostReveal } from '../store/gameSlice';

export default function Board() {
  const dispatch = useDispatch();
  const round = useSelector((s) => s.game.round);
  const answers = QUESTIONS[round.roundIndex].answers;
  const showAll = round.phase === 'done';
  const canReveal = round.phase === 'guess' || round.phase === 'stealDone';

  return (
    <div className="board">
      {answers.map((a, i) => {
        const open = round.revealed[i] || showAll;
        return (
          <button
            key={i}
            className={`card ${open ? 'open' : ''}`}
            disabled={!canReveal || round.revealed[i]}
            onClick={() => dispatch(hostReveal(i))}
            title={canReveal ? 'Host: reveal this answer' : ''}
          >
            <div className="card-inner">
              <div className="face back">{i + 1}</div>
              <div className="face front">
                <span className="answer-text">{a.text}</span>
                <strong className="points">{a.points}</strong>
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}