import React, { useEffect, useRef, useState } from 'react';

/*** CONFIG ***/
const canvasSize = 400;           // canvas px
const tileCount  = 20;            // 20×20 grid
const tileSize   = canvasSize / tileCount;
const tickInterval = 150;         // ms per tick
const MAX_MINES    = 10;          // limit

const directions = {
  ArrowUp:    { x: 0,  y: -1 },
  ArrowDown:  { x: 0,  y:  1 },
  ArrowLeft:  { x: -1, y: 0 },
  ArrowRight: { x: 1,  y: 0 },
};

/*** FOOD TYPES ***/
const FOOD_TYPES = [
  { name: 'Apple',   color: '#ff4d4d', points: 1 },
  { name: 'Banana',  color: '#ffff66', points: 2 },
  { name: 'Pear',    color: '#66ff66', points: 3 },
  { name: 'Berry',   color: '#ff66ff', points: 5 },
];

/*** MINE SETTINGS ***/
const MINE_COLOR = '#444444';
const MINE_NAME  = 'Mine';

/*** COMPONENT ***/
export default function SnakeGame() {
  const canvasRef = useRef(null);
  const [snake, setSnake]       = useState([{ x: 10, y: 10 }]); // center start
  const [food, setFood]         = useState(generateFood());
  const [obstacles, setObstacles] = useState([]);
  const [direction, setDirection] = useState(directions.ArrowRight);
  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [paused, setPaused] = useState(false);

  /* ---------- KEY HANDLING ---------- */
  useEffect(() => {
    const handleKey = e => {
      if (Object.keys(directions).includes(e.key)) {
        const newDir = directions[e.key];
        // prevent 180‑deg turns
        if (
          (newDir.x === -direction.x && newDir.y === -direction.y) ||
          (newDir.x === direction.x && newDir.y === direction.y)
        ) return;
        setDirection(newDir);
      } else if (e.key === 'p') {
        setPaused(p => !p);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [direction]);

  /* ---------- GAME LOOP ---------- */
  useEffect(() => {
    if (gameOver) return;

    const interval = setInterval(() => {
      if (paused) return;

      setSnake(prev => {
        const newHead = {
          x: prev[0].x + direction.x,
          y: prev[0].y + direction.y,
        };

        /* ----- WALL COLLISION ----- */
        if (
          newHead.x < 0 || newHead.x >= tileCount ||
          newHead.y < 0 || newHead.y >= tileCount
        ) {
          setGameOver(true);
          return prev;
        }

        /* ----- SELF COLLISION ----- */
        if (prev.some(seg => seg.x === newHead.x && seg.y === newHead.y)) {
          setGameOver(true);
          return prev;
        }

        /* ----- MINE COLLISION ----- */
        if (obstacles.some(m => m.x === newHead.x && m.y === newHead.y)) {
          setGameOver(true);
          return prev;
        }

        const newSnake = [newHead, ...prev];
        let newFood = food; // may change when eating

        /* ----- FOOD EATEN? ----- */
        if (newHead.x === food.x && newHead.y === food.y) {
          setScore(s => s + food.points);

          // spawn a fresh food (after snake has grown)
          newFood = generateFood(newSnake, obstacles);
          setFood(newFood);

          /* ----- ADD / REPLACE MINE ----- */
          setObstacles(prevObs => {
            if (prevObs.length < MAX_MINES) {
              // simply add a new mine
              return [
                ...prevObs,
                generateMine(newSnake, prevObs, newFood, prevObs),
              ];
            } else {
              // replace a random existing mine
              const idx = Math.floor(Math.random() * prevObs.length);
              const newMine = generateMine(
                newSnake,
                prevObs,
                newFood,
                prevObs.filter((_, i) => i !== idx)   // exclude the one being replaced
              );
              return prevObs.map((m, i) => (i === idx ? newMine : m));
            }
          });
        } else {
          newSnake.pop(); // normal move, no growth
        }

        return newSnake;
      });
    }, tickInterval);

    return () => clearInterval(interval);
  }, [direction, paused, gameOver, food, obstacles]);

  /* ---------- DRAWING ---------- */
  useEffect(() => {
    const ctx = canvasRef.current.getContext('2d');
    ctx.clearRect(0, 0, canvasSize, canvasSize);

    // food
    ctx.fillStyle = food.color;
    ctx.fillRect(food.x * tileSize, food.y * tileSize, tileSize, tileSize);

    // obstacles (mines)
    ctx.fillStyle = MINE_COLOR;
    obstacles.forEach(m => {
      ctx.fillRect(m.x * tileSize, m.y * tileSize, tileSize, tileSize);
    });

    // snake
    ctx.fillStyle = '#00c853';
    snake.forEach(seg => {
      ctx.fillRect(seg.x * tileSize, seg.y * tileSize, tileSize, tileSize);
    });
  }, [snake, food, obstacles]);

  /* ---------- RESTART HANDLER ---------- */
  useEffect(() => {
    const handleRestart = e => {
      if (e.key === 'Enter' && gameOver) {
        setSnake([{ x: 10, y: 10 }]);
        setFood(generateFood());
        setObstacles([]);
        setScore(0);
        setGameOver(false);
      }
    };
    window.addEventListener('keydown', handleRestart);
    return () => window.removeEventListener('keydown', handleRestart);
  }, [gameOver]);

  /* ---------- UI ---------- */
  return (
    <div style={{ textAlign: 'center', fontFamily: 'sans-serif' }}>
      <h2>React Snake</h2>
      <canvas ref={canvasRef} width={canvasSize} height={canvasSize} />
      <p>Score: <strong>{score}</strong></p>
      <p>Mines: <strong>{obstacles.length}</strong> / {MAX_MINES}</p>
{/*  ===  OVERLAY  ====================================================== */}



      {/* Legend */}
      <div style={{ marginTop: 10 }}>
        {FOOD_TYPES.map(t => (
          <span key={t.name} style={{ marginRight: 12 }}>
            <span
              style={{
                display: 'inline-block',
                width: 12,
                height: 12,
                backgroundColor: t.color,
                marginRight: 4,
              }}
            />
            {t.points} pts
          </span>
        ))}
        <span style={{ marginRight: 12 }}>
          <span
            style={{
              display: 'inline-block',
              width: 12,
              height: 12,
              backgroundColor: MINE_COLOR,
              marginRight: 4,
            }}
          />
          {MINE_NAME}
        </span>
      </div>
    </div>
  );
}

/* ---------- HELPER FUNCTIONS ---------- */

/**
 * Create a fresh food item, avoiding the snake and all current obstacles.
 */
function generateFood(snake = [], obstacles = []) {
  const tryPlace = () => {
    const pos = {
      x: Math.floor(Math.random() * tileCount),
      y: Math.floor(Math.random() * tileCount),
    };
    if (
      snake.some(s => s.x === pos.x && s.y === pos.y) ||
      obstacles.some(o => o.x === pos.x && o.y === pos.y)
    ) {
      return tryPlace(); // collision – try again
    }
    return pos;
  };
  const type = FOOD_TYPES[Math.floor(Math.random() * FOOD_TYPES.length)];
  const foodPos = tryPlace();
  return { ...type, ...foodPos };
}

/**
 * Create a new mine.  
 * `snake` – the current snake (used to avoid the snake itself).  
 * `obs`   – current list of mines.  
 * `newFood` – the food that will appear next (used to keep the mine away from it).  
 * `excludeObs` – obstacles that **should not** be considered when looking for an empty spot
 *                (useful when we are *replacing* a mine).
 */
function generateMine(snake, obs, newFood, excludeObs = []) {
  const tryPlace = () => {
    const pos = {
      x: Math.floor(Math.random() * tileCount),
      y: Math.floor(Math.random() * tileCount),
    };
    if (
      snake.some(s => s.x === pos.x && s.y === pos.y) ||
      excludeObs.some(o => o.x === pos.x && o.y === pos.y) ||
      (newFood && newFood.x === pos.x && newFood.y === pos.y)
    ) {
      return tryPlace(); // collision – try again
    }
    return pos;
  };
  const minePos = tryPlace();
  return { ...minePos, color: MINE_COLOR, name: MINE_NAME };
}
