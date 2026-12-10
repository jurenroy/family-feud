import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { pickRandomUnused, startGame } from '../store/gameSlice';

export default function TeamSetup() {
  const dispatch = useDispatch();
  const [names, setNames] = useState(['Team 1', 'Team 2']);

  const update = (i, value) =>
    setNames((prev) => prev.map((n, j) => (j === i ? value : n)));

  const start = () => {
    const finalNames = names.map((n, i) => n.trim() || `Team ${i + 1}`);
    dispatch(startGame({ names: finalNames, firstIdx: pickRandomUnused([]) }));
  };

  return (
    <div className="setup">
      <h1 className="logo">FAMILY<br />FEUD</h1>
      <p className="tagline">🎄 Christmas Edition 🎄</p>

      <div className="setup-grid">
        {names.map((n, i) => (
          <label key={i} className="setup-team">
            <span>Team {i + 1}</span>
            <input value={n} maxLength={18} onChange={(e) => update(i, e.target.value)} />
          </label>
        ))}
      </div>

      <button className="start" onClick={start}>Start Game</button>
      <p className="hint">Scores start at 0. Questions are picked at random, 5 rounds per game.</p>
    </div>
  );
}