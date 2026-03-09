const canvas = document.getElementById("myCanvas");
const ctx = canvas.getContext("2d");
const tigerImg = document.getElementById("tigerImage");
const goatImg = document.getElementById("goatImage");
const gameOverScreen = document.getElementById("gameOverScreen");
const winnerMsg = document.getElementById("winnerMsg");
const rulesModal = document.getElementById("rulesModal");

let turn,
  goatsPlaced,
  goatsKilled,
  selectedSpot,
  spots,
  hoveredSpot = null,
  gameActive = true;

// PERFECTLY SYMMETRICAL COORDINATES
const rawSpots = [
  { x: 550, y: 50 }, // 0: Apex
  { x: 250, y: 170 },
  { x: 450, y: 170 },
  { x: 500, y: 170 },
  { x: 600, y: 170 },
  { x: 650, y: 170 },
  { x: 850, y: 170 }, // 1-6 (Row 1)
  { x: 150, y: 290 },
  { x: 350, y: 290 },
  { x: 450, y: 290 },
  { x: 650, y: 290 },
  { x: 750, y: 290 },
  { x: 950, y: 290 }, // 7-12 (Row 2)
  { x: 50, y: 410 },
  { x: 250, y: 410 },
  { x: 400, y: 410 },
  { x: 700, y: 410 },
  { x: 850, y: 410 },
  { x: 1050, y: 410 }, // 13-18 (Row 3)
  { x: 150, y: 530 },
  { x: 350, y: 530 },
  { x: 750, y: 530 },
  { x: 950, y: 530 }, // 19-22 (Base Row)
];

// COMPREHENSIVE ADJACENCY MAP
const adj = {
  0: [2, 3, 4, 5],
  1: [2, 7],
  2: [1, 3, 0, 8],
  3: [2, 4, 0, 9],
  4: [3, 5, 0, 10],
  5: [4, 6, 0, 11],
  6: [5, 12],
  7: [1, 8, 13],
  8: [7, 9, 2, 14],
  9: [8, 10, 3, 15],
  10: [9, 11, 4, 16],
  11: [10, 12, 5, 17],
  12: [11, 6, 18],
  13: [7, 14],
  14: [13, 15, 8, 19],
  15: [14, 16, 9, 20],
  16: [15, 17, 10, 21],
  17: [16, 18, 11, 22],
  18: [17, 12],
  19: [14, 20],
  20: [19, 21, 15],
  21: [20, 22, 16],
  22: [21, 17],
};

// COMPREHENSIVE JUMP MAP (From, Over, To)
const jumps = [
  { f: 0, o: 2, t: 8 },
  { f: 0, o: 3, t: 9 },
  { f: 0, o: 4, t: 10 },
  { f: 0, o: 5, t: 11 },
  { f: 1, o: 2, t: 3 },
  { f: 2, o: 3, t: 4 },
  { f: 3, o: 4, t: 5 },
  { f: 4, o: 5, t: 6 },
  { f: 7, o: 8, t: 9 },
  { f: 8, o: 9, t: 10 },
  { f: 9, o: 10, t: 11 },
  { f: 10, o: 11, t: 12 },
  { f: 13, o: 14, t: 15 },
  { f: 14, o: 15, t: 16 },
  { f: 15, o: 16, t: 17 },
  { f: 16, o: 17, t: 18 },
  { f: 2, o: 8, t: 14 },
  { f: 8, o: 14, t: 19 },
  { f: 3, o: 9, t: 15 },
  { f: 9, o: 15, t: 20 },
  { f: 4, o: 10, t: 16 },
  { f: 10, o: 16, t: 21 },
  { f: 5, o: 11, t: 17 },
  { f: 11, o: 17, t: 22 },
  { f: 1, o: 7, t: 13 },
  { f: 6, o: 12, t: 18 },
];

const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
function playEffect(freq, type = "sine", duration = 0.2) {
  if (audioCtx.state === "suspended") audioCtx.resume();
  const osc = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
  g.gain.setValueAtTime(0.1, audioCtx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + duration);
  osc.connect(g);
  g.connect(audioCtx.destination);
  osc.start();
  osc.stop(audioCtx.currentTime + duration);
}

function initGame() {
  gameActive = true;
  turn = "GOAT";
  goatsPlaced = 0;
  goatsKilled = 0;
  selectedSpot = null;
  gameOverScreen.style.display = "none";
  rulesModal.style.display = "none";
  spots = rawSpots.map((pos, i) => ({
    id: i,
    x: pos.x,
    y: pos.y,
    occupant: i === 0 || i === 3 || i === 4 ? "TIGER" : null,
  }));
  updateUI();
  drawBoard();
}

function drawBoard() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.beginPath();
  ctx.lineWidth = 6;
  ctx.strokeStyle = "#CAA472";

  // PERFECT GEOMETRICAL DRAWING
  ctx.moveTo(550, 50);
  ctx.lineTo(150, 530);
  ctx.lineTo(950, 530);
  ctx.closePath();
  ctx.moveTo(550, 50);
  ctx.lineTo(350, 530);
  ctx.lineTo(750, 530);
  ctx.closePath();
  ctx.moveTo(250, 170);
  ctx.lineTo(850, 170);
  ctx.lineTo(950, 290);
  ctx.lineTo(150, 290);
  ctx.closePath();
  ctx.moveTo(150, 290);
  ctx.lineTo(950, 290);
  ctx.lineTo(1050, 410);
  ctx.lineTo(50, 410);
  ctx.closePath();
  ctx.stroke();

  spots.forEach((spot) => {
    const isHovered = hoveredSpot === spot && gameActive;
    const isSelected = selectedSpot === spot;

    // LEGAL MOVE GLOW
    if (selectedSpot && !spot.occupant && gameActive) {
      const canSlide = adj[selectedSpot.id]?.includes(spot.id);
      const canJump =
        turn === "TIGER" &&
        jumps.some(
          (j) =>
            (j.f === selectedSpot.id &&
              j.t === spot.id &&
              spots[j.o].occupant === "GOAT") ||
            (j.t === selectedSpot.id &&
              j.f === spot.id &&
              spots[j.o].occupant === "GOAT"),
        );

      if (canSlide || canJump) {
        ctx.beginPath();
        ctx.arc(spot.x, spot.y, 22, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(46, 204, 113, 0.4)";
        ctx.fill();
      }
    }

    ctx.beginPath();
    ctx.arc(spot.x, spot.y, isHovered ? 12 : 8, 0, Math.PI * 2);
    ctx.fillStyle = isSelected ? "#FFD700" : "#01321c";
    ctx.fill();

    if (spot.occupant === "TIGER") {
      ctx.drawImage(tigerImg, spot.x - 25, spot.y - 25, 50, 50);
    } else if (spot.occupant === "GOAT") {
      ctx.drawImage(goatImg, spot.x - 20, spot.y - 20, 40, 40);
    }
  });
}

canvas.addEventListener("mousedown", (e) => {
  if (!gameActive) return;
  const rect = canvas.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;
  const clicked = spots.find(
    (s) => Math.sqrt((s.x - x) ** 2 + (s.y - y) ** 2) < 25,
  );

  if (!clicked) return;

  if (turn === "GOAT") {
    if (goatsPlaced < 15 && !clicked.occupant) {
      clicked.occupant = "GOAT";
      goatsPlaced++;
      turn = "TIGER";
      playEffect(400);
    } else if (goatsPlaced === 15) {
      if (clicked.occupant === "GOAT") selectedSpot = clicked;
      else if (
        selectedSpot &&
        !clicked.occupant &&
        adj[selectedSpot.id]?.includes(clicked.id)
      ) {
        clicked.occupant = "GOAT";
        selectedSpot.occupant = null;
        selectedSpot = null;
        turn = "TIGER";
        playEffect(400);
      }
    }
  } else {
    // TIGER TURN
    if (clicked.occupant === "TIGER") selectedSpot = clicked;
    else if (selectedSpot && !clicked.occupant) {
      if (adj[selectedSpot.id]?.includes(clicked.id)) {
        clicked.occupant = "TIGER";
        selectedSpot.occupant = null;
        selectedSpot = null;
        turn = "GOAT";
        playEffect(300);
      } else {
        const jump = jumps.find(
          (j) =>
            (j.f === selectedSpot.id && j.t === clicked.id) ||
            (j.t === selectedSpot.id && j.f === clicked.id),
        );

        if (jump && spots[jump.o].occupant === "GOAT") {
          spots[jump.o].occupant = null;
          clicked.occupant = "TIGER";
          selectedSpot.occupant = null;
          goatsKilled++;
          playEffect(150, "square", 0.4);
          selectedSpot = null;
          turn = "GOAT";
        }
      }
    }
  }
  updateUI();
  drawBoard();
  checkWin();
});

function checkWin() {
  let msg = "";
  if (goatsKilled >= 5) msg = "TIGERS WIN!";
  const tigers = spots.filter((s) => s.occupant === "TIGER");
  const trapped = tigers.every((t) => {
    const canMove = adj[t.id]?.some((id) => !spots[id].occupant);
    const canJump = jumps.some(
      (j) =>
        (j.f === t.id &&
          !spots[j.t].occupant &&
          spots[j.o].occupant === "GOAT") ||
        (j.t === t.id &&
          !spots[j.f].occupant &&
          spots[j.o].occupant === "GOAT"),
    );
    return !canMove && !canJump;
  });
  if (trapped) msg = "GOATS WIN!";

  if (msg) {
    gameActive = false;
    winnerMsg.innerText = msg;
    gameOverScreen.style.display = "block";
    playEffect(500, "sine", 1);
  }
}

function updateUI() {
  document.getElementById("goatScore").innerText = goatsPlaced;
  document.getElementById("goatKill").innerText = goatsKilled;
  document.getElementById("turnDisplay").innerText = turn;
  document.getElementById("turnDisplay").className =
    turn === "GOAT" ? "label label-success" : "label label-warning";
}

canvas.addEventListener("mousemove", (e) => {
  if (!gameActive) return;
  const rect = canvas.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;
  hoveredSpot = spots.find(
    (s) => Math.sqrt((s.x - x) ** 2 + (s.y - y) ** 2) < 20,
  );
  drawBoard();
});

// UI Controls
function resetGame() {
  initGame();
}
function showRules() {
  rulesModal.style.display = "block";
}
function hideRules() {
  rulesModal.style.display = "none";
}

window.onload = initGame;
