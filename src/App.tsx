import { useEffect, useState, useCallback } from 'react';

const WIDTH = 8;
const CANDY_TYPES = [
  { id: 'red', emoji: '🍓', bg: 'bg-rose-500/20 border-rose-400' },
  { id: 'orange', emoji: '🍊', bg: 'bg-orange-500/20 border-orange-400' },
  { id: 'yellow', emoji: '🍋', bg: 'bg-amber-400/20 border-amber-300' },
  { id: 'green', emoji: '🍏', bg: 'bg-emerald-500/20 border-emerald-400' },
  { id: 'blue', emoji: '🫐', bg: 'bg-sky-500/20 border-sky-400' },
  { id: 'purple', emoji: '🍇', bg: 'bg-purple-500/20 border-purple-400' },
] as const;

type CandyId = (typeof CANDY_TYPES)[number]['id'] | '';

function getRandomCandy(): CandyId {
  return CANDY_TYPES[Math.floor(Math.random() * CANDY_TYPES.length)].id;
}

function createInitialBoard(): CandyId[] {
  return Array.from({ length: WIDTH * WIDTH }, () => getRandomCandy());
}

export default function App() {
  const [board, setBoard] = useState<CandyId[]>(createInitialBoard);
  const [selected, setSelected] = useState<number | null>(null);
  const [score, setScore] = useState<number>(0);

  const checkAndClearMatches = useCallback((currentBoard: CandyId[]) => {
    const nextBoard = [...currentBoard];
    const matchedIndexes = new Set<number>();

    for (let row = 0; row < WIDTH; row++) {
      for (let col = 0; col <= WIDTH - 3; col++) {
        const i = row * WIDTH + col;
        const color = nextBoard[i];
        if (!color) continue;

        if (nextBoard[i + 1] === color && nextBoard[i + 2] === color) {
          matchedIndexes.add(i);
          matchedIndexes.add(i + 1);
          matchedIndexes.add(i + 2);
          let k = col + 3;
          while (k < WIDTH && nextBoard[row * WIDTH + k] === color) {
            matchedIndexes.add(row * WIDTH + k);
            k++;
          }
        }
      }
    }

    for (let col = 0; col < WIDTH; col++) {
      for (let row = 0; row <= WIDTH - 3; row++) {
        const i = row * WIDTH + col;
        const color = nextBoard[i];
        if (!color) continue;

        if (
          nextBoard[i + WIDTH] === color &&
          nextBoard[i + WIDTH * 2] === color
        ) {
          matchedIndexes.add(i);
          matchedIndexes.add(i + WIDTH);
          matchedIndexes.add(i + WIDTH * 2);
          let k = row + 3;
          while (k < WIDTH && nextBoard[k * WIDTH + col] === color) {
            matchedIndexes.add(k * WIDTH + col);
            k++;
          }
        }
      }
    }

    if (matchedIndexes.size > 0) {
      matchedIndexes.forEach((idx) => {
        nextBoard[idx] = '';
      });
      return { updated: true, nextBoard, points: matchedIndexes.size * 10 };
    }

    return { updated: false, nextBoard, points: 0 };
  }, []);

  const applyGravity = useCallback((currentBoard: CandyId[]) => {
    const nextBoard = [...currentBoard];
    let moved = false;

    for (let col = 0; col < WIDTH; col++) {
      for (let row = WIDTH - 1; row >= 0; row--) {
        const idx = row * WIDTH + col;
        if (nextBoard[idx] === '') {
          let above = row - 1;
          while (above >= 0 && nextBoard[above * WIDTH + col] === '') {
            above--;
          }
          if (above >= 0) {
            nextBoard[idx] = nextBoard[above * WIDTH + col];
            nextBoard[above * WIDTH + col] = '';
            moved = true;
          } else {
            nextBoard[idx] = getRandomCandy();
            moved = true;
          }
        }
      }
    }

    return { moved, nextBoard };
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setBoard((prev) => {
        const { moved, nextBoard: droppedBoard } = applyGravity(prev);
        if (moved) return droppedBoard;

        const { updated, nextBoard: clearedBoard, points } =
          checkAndClearMatches(prev);
        if (updated) {
          setScore((s) => s + points);
          return clearedBoard;
        }
        return prev;
      });
    }, 150);

    return () => clearInterval(timer);
  }, [applyGravity, checkAndClearMatches]);

  const handleCellClick = (index: number) => {
    if (selected === null) {
      setSelected(index);
      return;
    }

    if (selected === index) {
      setSelected(null);
      return;
    }

    const row1 = Math.floor(selected / WIDTH);
    const col1 = selected % WIDTH;
    const row2 = Math.floor(index / WIDTH);
    const col2 = index % WIDTH;

    const isAdjacent = Math.abs(row1 - row2) + Math.abs(col1 - col2) === 1;

    if (!isAdjacent) {
      setSelected(index);
      return;
    }

    const tempBoard = [...board];
    const temp = tempBoard[selected];
    tempBoard[selected] = tempBoard[index];
    tempBoard[index] = temp;

    const { updated } = checkAndClearMatches(tempBoard);

    if (updated) {
      setBoard(tempBoard);
    }
    setSelected(null);
  };

  const resetGame = () => {
    setBoard(createInitialBoard());
    setScore(0);
    setSelected(null);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md flex items-center justify-between mb-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Mini Match-3</h1>
          <p className="text-xs text-slate-400">
            Do adjacent candies par tap karke swap karo
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="bg-slate-800 px-3 py-1.5 rounded-lg text-sm font-semibold">
            Score: <span className="text-amber-400">{score}</span>
          </div>
          <button
            onClick={resetGame}
            className="bg-indigo-600 hover:bg-indigo-500 px-3 py-1.5 rounded-lg text-sm font-medium transition"
          >
            Reset
          </button>
        </div>
      </div>

      <div
        className="grid grid-cols-8 gap-1.5 bg-slate-900 p-2.5 rounded-2xl border border-slate-800 shadow-2xl"
        style={{ width: '100%', maxWidth: '420px', aspectRatio: '1 / 1' }}
      >
        {board.map((candyId, idx) => {
          const candy = CANDY_TYPES.find((c) => c.id === candyId);
          const isSelected = selected === idx;

          return (
            <button
              key={idx}
              onClick={() => handleCellClick(idx)}
              className={`flex items-center justify-center rounded-xl border text-2xl transition-transform active:scale-90 ${
                candy ? candy.bg : 'bg-slate-800/40 border-transparent'
              } ${
                isSelected
                  ? 'ring-2 ring-white scale-105 z-10'
                  : 'hover:brightness-110'
              }`}
            >
              {candy?.emoji ?? ''}
            </button>
          );
        })}
      </div>
    </div>
  );
}
