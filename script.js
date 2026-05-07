const CONFIG = {
  lives: 3,
  maxHull: 100,
  runnerSceneLength: 25,
  skiffSceneLength: 22,
  harborSceneLength: 24,
  dawnSceneLength: 26,
  krakenSceneLength: 32,
  tortugaSceneLength: 16,
  playerSpeed: 230,
  laneSnap: 0.14,
  obstacleFrequency: {
    alley: 1.05,
    skiff: 1.08,
    harbor: 1.25,
    dawn: 1.1,
    kraken: 1.2,
    tortuga: 0.95
  },
  cannonReloadTime: 1.15,
  collisionDamage: {
    small: 12,
    medium: 18,
    heavy: 26
  },
  pickupRepair: 16,
  rewardOdds: {
    fullWin: { freeShot: 0.67, tattooOnly: 0.33 },
    barelySurvive: { freeShot: 0.33, tattooOnly: 0.67 },
    loseAltogether: { freeShot: 0.1, tattooOnly: 0.9 }
  },
  midpointScene: "dawn",
  failLines: [
    "Buck up next time, sailor.",
    "Time for Davy Jones' Locker.",
    "Back to swabbing the decks for you.",
    "Should have stayed in Bristol.",
    "Fish food.",
    "Beware the Black Spot.",
    "The tide had your number.",
    "The harbor rats will sing of this one."
  ]
};

const MISSION_TEXT = [
  "Captain,",
  "The harbor watch has turned.",
  "The cutter waits beyond the wharf.",
  "Escape before dawn, survive the squall, and make for Tortuga.",
  "The Kraken remembers."
];

const SCENE_KEYS = {
  CHEST: "chest",
  ALLEY: "alley",
  WHARF: "wharf",
  HARBOR: "harbor",
  DAWN: "dawn",
  KRAKEN: "kraken",
  TORTUGA: "tortuga",
  REWARD: "reward"
};

const CHECKPOINTS = [
  { key: SCENE_KEYS.ALLEY, label: "Alley" },
  { key: SCENE_KEYS.WHARF, label: "Skiff / Wharf" },
  { key: SCENE_KEYS.HARBOR, label: "Harbor Cannon Escape" },
  { key: SCENE_KEYS.DAWN, label: "Dawn Battle" },
  { key: SCENE_KEYS.KRAKEN, label: "Kraken" },
  { key: SCENE_KEYS.TORTUGA, label: "Tortuga Approach" }
];

const TITLE_CARDS = {
  chest: "",
  alley: "The Alley",
  wharf: "The Wharf",
  harbor: "Raise Sail",
  dawn: "Dawn Guns",
  kraken: "The Kraken Remembers",
  tortuga: "Tortuga"
};

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const ui = {
  livesHud: document.getElementById("livesHud"),
  hullHud: document.getElementById("hullHud"),
  checkpointHud: document.getElementById("checkpointHud"),
  statusHud: document.getElementById("statusHud"),
  titleCard: document.getElementById("titleCard"),
  scenePrompt: document.getElementById("scenePrompt"),
  startButton: document.getElementById("startButton"),
  restartButton: document.getElementById("restartButton"),
  muteButton: document.getElementById("muteButton"),
  transitionOverlay: document.getElementById("transitionOverlay"),
  transitionTitle: document.getElementById("transitionTitle"),
  rewardScreen: document.getElementById("rewardScreen"),
  failScreen: document.getElementById("failScreen"),
  rewardTitle: document.getElementById("rewardTitle"),
  rewardSummary: document.getElementById("rewardSummary"),
  rewardOutcome: document.getElementById("rewardOutcome"),
  rewardCode: document.getElementById("rewardCode"),
  downloadTattooButton: document.getElementById("downloadTattooButton"),
  playAgainButton: document.getElementById("playAgainButton"),
  tattooCanvas: document.getElementById("tattooCanvas"),
  failTitle: document.getElementById("failTitle"),
  failSummary: document.getElementById("failSummary"),
  failLine: document.getElementById("failLine"),
  failReplayButton: document.getElementById("failReplayButton"),
  failCloseButton: document.getElementById("failCloseButton")
};

const game = {
  width: canvas.width,
  height: canvas.height,
  lastTime: 0,
  sceneKey: SCENE_KEYS.CHEST,
  scene: null,
  lives: CONFIG.lives,
  hull: CONFIG.maxHull,
  checkpointKey: SCENE_KEYS.ALLEY,
  checkpointLabel: "Alley",
  completedKraken: false,
  arrivedAtTortuga: false,
  tattooEligible: false,
  sessionReward: null,
  rewardCode: "",
  over: false,
  transitionTimer: 0,
  shake: 0,
  flash: 0,
  input: {
    active: false,
    down: false,
    dragging: false,
    pointerId: null,
    x: canvas.width / 2,
    y: canvas.height * 0.8,
    startX: 0,
    startY: 0,
    tapQueued: false,
    quickTap: false,
    justReleased: false
  }
};

const sound = createSoundManager();

initializeUi();
setScene(SCENE_KEYS.CHEST, true);
requestAnimationFrame(loop);

function initializeUi() {
  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerup", onPointerUp);
  canvas.addEventListener("pointercancel", onPointerUp);

  ui.startButton.addEventListener("click", () => {
    sound.unlock();
    if (game.sceneKey === SCENE_KEYS.CHEST) {
      game.scene.handleTap(game.width / 2, game.height * 0.76);
    } else if (game.scene?.cta) {
      game.scene.cta();
    }
  });

  ui.restartButton.addEventListener("click", () => {
    restartRun();
  });

  ui.muteButton.addEventListener("click", () => {
    sound.enabled = !sound.enabled;
    ui.muteButton.textContent = `Sound Hooks: ${sound.enabled ? "On" : "Off"}`;
  });

  ui.downloadTattooButton.addEventListener("click", () => {
    const link = document.createElement("a");
    link.download = `thar-be-pirates-tattoo-${game.rewardCode || "reward"}.png`;
    link.href = ui.tattooCanvas.toDataURL("image/png");
    link.click();
  });

  ui.playAgainButton.addEventListener("click", () => {
    ui.rewardScreen.classList.add("hidden");
    restartRun();
  });

  ui.failReplayButton.addEventListener("click", () => {
    ui.failScreen.classList.add("hidden");
    restartRun();
  });

  ui.failCloseButton.addEventListener("click", () => {
    ui.failScreen.classList.add("hidden");
    restartRun();
  });
}

function loop(timestamp) {
  const delta = Math.min(0.033, (timestamp - game.lastTime) / 1000 || 0.016);
  game.lastTime = timestamp;

  if (!game.over && game.scene?.update) {
    game.scene.update(delta);
  }

  render();
  updateHud();

  game.shake = Math.max(0, game.shake - delta * 3);
  game.flash = Math.max(0, game.flash - delta * 2.2);
  game.input.quickTap = false;
  game.input.justReleased = false;
  requestAnimationFrame(loop);
}

function setScene(sceneKey, skipCard = false) {
  game.sceneKey = sceneKey;
  game.scene = createScene(sceneKey);
  ui.titleCard.textContent = TITLE_CARDS[sceneKey] || "";
  if (!skipCard && TITLE_CARDS[sceneKey]) {
    showTransition(TITLE_CARDS[sceneKey]);
  }
}

function showTransition(title) {
  ui.transitionTitle.textContent = title;
  ui.transitionOverlay.classList.remove("hidden");
  window.clearTimeout(game.transitionTimer);
  game.transitionTimer = window.setTimeout(() => {
    ui.transitionOverlay.classList.add("hidden");
  }, 1200);
}

function restartRun() {
  game.lives = CONFIG.lives;
  game.hull = CONFIG.maxHull;
  game.checkpointKey = SCENE_KEYS.ALLEY;
  game.checkpointLabel = "Alley";
  game.completedKraken = false;
  game.arrivedAtTortuga = false;
  game.tattooEligible = false;
  game.sessionReward = null;
  game.rewardCode = "";
  game.over = false;
  ui.rewardScreen.classList.add("hidden");
  ui.failScreen.classList.add("hidden");
  ui.restartButton.classList.add("hidden");
  ui.startButton.classList.remove("hidden");
  ui.startButton.textContent = "Tap Chest";
  setScene(SCENE_KEYS.CHEST, true);
}

function loseLife(reason) {
  if (game.over) return;

  game.lives -= 1;
  game.hull = CONFIG.maxHull;
  game.shake = Math.max(game.shake, 0.9);
  game.flash = Math.max(game.flash, 0.6);
  sound.play("hit");

  if (game.lives <= 0) {
    game.lives = 0;
    game.over = true;
    if (game.tattooEligible) {
      lockReward("loseAltogether");
      showRewardScreen(`The sea takes its due. ${reason}`);
    } else {
      showFailScreen(reason);
    }
    return;
  }

  setScene(game.checkpointKey);
  ui.statusHud.textContent = `Lost a life. ${reason} Restarting from ${game.checkpointLabel}.`;
}

function advanceTo(sceneKey, checkpointKey = null) {
  if (checkpointKey) {
    const checkpoint = CHECKPOINTS.find((item) => item.key === checkpointKey);
    if (checkpoint) {
      game.checkpointKey = checkpoint.key;
      game.checkpointLabel = checkpoint.label;
    }
  }
  if (sceneKey === CONFIG.midpointScene && !game.tattooEligible) {
    game.tattooEligible = true;
    ui.statusHud.textContent = "You reached dawn. Tattoo prize is now locked in.";
  }
  setScene(sceneKey);
}

function lockReward(tier) {
  if (game.sessionReward) return;

  const odds = CONFIG.rewardOdds[tier];
  const freeShot = Math.random() < odds.freeShot;
  game.sessionReward = {
    tier,
    label: freeShot ? "Free Mai Tai Shot" : "Tattoo Only",
    freeShot
  };

  const stamp = new Date();
  game.rewardCode = [
    "TBP",
    stamp.getFullYear().toString().slice(-2),
    String(stamp.getMonth() + 1).padStart(2, "0"),
    String(stamp.getDate()).padStart(2, "0"),
    String(stamp.getHours()).padStart(2, "0"),
    String(stamp.getMinutes()).padStart(2, "0"),
    String(Math.floor(Math.random() * 899) + 100)
  ].join("-");
}

function showRewardScreen(summary) {
  const tierTitle = {
    fullWin: "You beat the whole cursed voyage.",
    barelySurvive: "You dragged that wreck into Tortuga.",
    loseAltogether: "The legend lives on, even in defeat."
  };

  const tierText = {
    fullWin: "Full Win",
    barelySurvive: "Barely Survive",
    loseAltogether: "Lost Altogether"
  };

  if (!game.sessionReward) {
    lockReward("loseAltogether");
  }

  ui.rewardTitle.textContent = "You earned your first tattoo";
  ui.rewardSummary.textContent = `${tierTitle[game.sessionReward.tier]} ${summary}`;
  ui.rewardOutcome.textContent = `${tierText[game.sessionReward.tier]}: ${game.sessionReward.label}`;
  ui.rewardCode.textContent = `Reward Code: ${game.rewardCode}`;
  drawTattoo(ui.tattooCanvas.getContext("2d"), game.sessionReward.tier);
  game.over = true;
  game.sceneKey = SCENE_KEYS.REWARD;
  game.scene = baseScene("Reward");
  ui.failScreen.classList.add("hidden");
  ui.rewardScreen.classList.remove("hidden");
  ui.startButton.classList.add("hidden");
  ui.restartButton.classList.remove("hidden");
  ui.restartButton.textContent = "Play Again";
}

function showFailScreen(reason) {
  const failLine = CONFIG.failLines[Math.floor(Math.random() * CONFIG.failLines.length)];
  game.over = true;
  game.sceneKey = SCENE_KEYS.REWARD;
  game.scene = baseScene("Failure");
  ui.rewardScreen.classList.add("hidden");
  ui.failTitle.textContent = "Thar ya blew it matey";
  ui.failSummary.textContent = `The voyage ended before dawn. ${reason}`;
  ui.failLine.textContent = failLine;
  ui.failScreen.classList.remove("hidden");
  ui.startButton.classList.add("hidden");
  ui.restartButton.classList.add("hidden");
}

function updateHud() {
  ui.livesHud.textContent = "o".repeat(game.lives).padEnd(CONFIG.lives, "-");
  ui.hullHud.textContent = `${Math.max(0, Math.round(game.hull))}%`;
  ui.checkpointHud.textContent = game.tattooEligible
    ? `Checkpoint: ${game.checkpointLabel} · Tattoo Locked`
    : `Checkpoint: ${game.checkpointLabel}`;

  if (game.scene?.prompt) {
    ui.scenePrompt.textContent = game.scene.prompt;
  }

  if (game.sceneKey === SCENE_KEYS.CHEST) {
    ui.startButton.classList.remove("hidden");
    ui.startButton.textContent = game.scene?.scrollReady ? "Set Sail" : "Tap Chest";
    ui.restartButton.classList.add("hidden");
  } else if (game.sceneKey !== SCENE_KEYS.REWARD) {
    ui.startButton.classList.add("hidden");
    ui.restartButton.classList.add("hidden");
  }
}

function damageHull(amount, reason) {
  game.hull = Math.max(0, game.hull - amount);
  game.shake = Math.max(game.shake, 0.55);
  game.flash = Math.max(game.flash, 0.32);
  if (game.hull <= 0) {
    loseLife(reason);
  }
}

function healHull(amount) {
  game.hull = Math.min(CONFIG.maxHull, game.hull + amount);
}

function onPointerDown(event) {
  sound.unlock();
  const point = getCanvasPoint(event);
  const input = game.input;
  input.active = true;
  input.down = true;
  input.dragging = false;
  input.pointerId = event.pointerId;
  input.x = point.x;
  input.y = point.y;
  input.startX = point.x;
  input.startY = point.y;
  canvas.setPointerCapture(event.pointerId);
  game.scene?.handleTap(point.x, point.y);
}

function onPointerMove(event) {
  if (!game.input.down || game.input.pointerId !== event.pointerId) return;
  const point = getCanvasPoint(event);
  game.input.x = point.x;
  game.input.y = point.y;
  if (Math.hypot(point.x - game.input.startX, point.y - game.input.startY) > 10) {
    game.input.dragging = true;
  }
}

function onPointerUp(event) {
  if (game.input.pointerId !== event.pointerId) return;
  const point = getCanvasPoint(event);
  const distance = Math.hypot(point.x - game.input.startX, point.y - game.input.startY);
  game.input.quickTap = distance < 14;
  game.input.justReleased = true;
  game.input.active = false;
  game.input.down = false;
  game.input.dragging = false;
  game.input.pointerId = null;
}

function getCanvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * game.width,
    y: ((event.clientY - rect.top) / rect.height) * game.height
  };
}

function createScene(sceneKey) {
  switch (sceneKey) {
    case SCENE_KEYS.CHEST:
      return createChestScene();
    case SCENE_KEYS.ALLEY:
      return createAlleyScene();
    case SCENE_KEYS.WHARF:
      return createWharfScene();
    case SCENE_KEYS.HARBOR:
      return createHarborScene();
    case SCENE_KEYS.DAWN:
      return createDawnScene();
    case SCENE_KEYS.KRAKEN:
      return createKrakenScene();
    case SCENE_KEYS.TORTUGA:
      return createTortugaScene();
    default:
      return createChestScene();
  }
}

function baseScene(prompt) {
  return {
    time: 0,
    prompt,
    cta: null,
    update(delta) {
      this.time += delta;
    },
    draw() {},
    handleTap() {}
  };
}

function createChestScene() {
  const scene = baseScene("Tap the chest, read the mission, then Set Sail.");
  scene.chestOpened = false;
  scene.scrollReady = false;
  scene.buttonRect = { x: 112, y: 664, w: 166, h: 58 };
  scene.handleTap = (x, y) => {
    if (!scene.chestOpened) {
      scene.chestOpened = true;
      sound.play("chest");
      ui.statusHud.textContent = "The chest creaks open.";
      window.setTimeout(() => {
        scene.scrollReady = true;
      }, 500);
      return;
    }

    if (scene.scrollReady && pointInRect(x, y, scene.buttonRect)) {
      ui.statusHud.textContent = "You make for the alleys.";
      advanceTo(SCENE_KEYS.ALLEY, SCENE_KEYS.ALLEY);
    }
  };
  scene.cta = () => {
    if (!scene.chestOpened) {
      scene.handleTap(game.width / 2, game.height * 0.72);
    } else if (scene.scrollReady) {
      scene.handleTap(scene.buttonRect.x + 10, scene.buttonRect.y + 10);
    }
  };
  scene.draw = () => {
    drawNightBackdrop("#02050c", "#0d1730", 0.2);
    drawStars(0.3);
    drawFog("#283448", 0.16);

    const glow = scene.chestOpened ? 0.9 : 0.3;
    const chestY = 478 + Math.sin(scene.time * 1.9) * 3;
    ctx.save();
    ctx.translate(game.width / 2, chestY);
    ctx.shadowBlur = 30;
    ctx.shadowColor = `rgba(255, 210, 130, ${glow})`;
    ctx.fillStyle = "#26160b";
    roundedRect(ctx, -82, -36, 164, 72, 20);
    ctx.fill();
    ctx.fillStyle = "#59351d";
    roundedRect(ctx, -84, -42, 168, 38, 18);
    ctx.fill();
    if (scene.chestOpened) {
      ctx.save();
      ctx.rotate(-0.46);
      ctx.fillStyle = "#734423";
      roundedRect(ctx, -84, -54, 168, 26, 18);
      ctx.fill();
      ctx.restore();
      for (let i = 0; i < 14; i += 1) {
        const angle = (Math.PI * 2 * i) / 14;
        ctx.fillStyle = `rgba(255, 214, 113, ${0.38 + Math.sin(scene.time * 5 + i) * 0.12})`;
        ctx.beginPath();
        ctx.arc(Math.cos(angle) * 46, -14 + Math.sin(angle) * 16, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    if (scene.scrollReady) {
      ctx.save();
      ctx.translate(38, 138);
      ctx.fillStyle = "#edd9b3";
      roundedRect(ctx, 0, 0, 314, 500, 28);
      ctx.fill();
      ctx.strokeStyle = "rgba(97, 61, 18, 0.28)";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = "#4c3720";
      ctx.font = "700 28px Georgia";
      ctx.fillText("Captain,", 28, 60);
      ctx.font = "22px Georgia";
      MISSION_TEXT.slice(1).forEach((line, index) => {
        wrapText(line, 28, 116 + index * 76, 258, 30);
      });
      ctx.fillStyle = "#c08c34";
      roundedRect(ctx, scene.buttonRect.x - 38, scene.buttonRect.y - 138, scene.buttonRect.w, scene.buttonRect.h, 18);
      ctx.fill();
      ctx.fillStyle = "#1d1103";
      ctx.font = "700 24px Georgia";
      ctx.fillText("Set Sail", 126, 550);
      ctx.restore();
    }
  };
  return scene;
}

/* Scene 2: one-thumb alley runner with jump timing and a balustrade finale. */
function createAlleyScene() {
  const scene = baseScene("Drag left-right to dodge. Quick tap to jump.");
  scene.player = { x: game.width / 2, y: 710, targetX: game.width / 2, width: 38, height: 74, vy: 0, airborne: false };
  scene.obstacles = [];
  scene.spawnTimer = 0;
  scene.progress = 0;
  scene.jumpMomentTriggered = false;
  scene.balustradeCleared = false;
  scene.update = (delta) => {
    scene.time += delta;
    scene.progress += delta / CONFIG.runnerSceneLength;
    scene.spawnTimer -= delta;

    if (game.input.down) {
      scene.player.targetX = clamp(game.input.x, 74, game.width - 74);
    }

    scene.player.x = lerp(scene.player.x, scene.player.targetX, CONFIG.laneSnap);

    if (game.input.quickTap && !scene.player.airborne) {
      scene.player.vy = -620;
      scene.player.airborne = true;
      sound.play("jump");
    }

    if (scene.player.airborne) {
      scene.player.vy += 1600 * delta;
      scene.player.y += scene.player.vy * delta;
      if (scene.player.y >= 710) {
        scene.player.y = 710;
        scene.player.vy = 0;
        scene.player.airborne = false;
      }
    }

    if (scene.spawnTimer <= 0) {
      scene.spawnTimer = 0.7 + Math.random() * CONFIG.obstacleFrequency.alley;
      scene.obstacles.push(createAlleyObstacle(scene.progress > 0.78 && !scene.jumpMomentTriggered));
      if (scene.progress > 0.78) {
        scene.jumpMomentTriggered = true;
      }
    }

    scene.obstacles.forEach((obstacle) => {
      obstacle.y += obstacle.speed * delta;
    });
    scene.obstacles = scene.obstacles.filter((obstacle) => obstacle.y < game.height + 120 && !obstacle.hit);

    scene.obstacles.forEach((obstacle) => {
      if (rectHit(scene.player.x - 18, scene.player.y - 66, 36, 66, obstacle.x - obstacle.w / 2, obstacle.y - obstacle.h / 2, obstacle.w, obstacle.h)) {
        if (obstacle.type === "balustrade" && scene.player.airborne) {
          obstacle.hit = true;
          scene.balustradeCleared = true;
          ui.statusHud.textContent = "Clean jump over the balustrade.";
          sound.play("success");
          return;
        }

        if (!obstacle.hit && !(scene.player.airborne && obstacle.low)) {
          obstacle.hit = true;
          damageHull(obstacle.damage, "The watch closes in through the alley.");
          if (game.scene !== scene) return;
        }
      }
    });

    if (scene.progress >= 1) {
      if (scene.jumpMomentTriggered && !scene.balustradeCleared) {
        damageHull(CONFIG.collisionDamage.heavy, "You clip the balustrade on the wharf jump.");
        if (game.scene !== scene) return;
      }
      ui.statusHud.textContent = "You reach the wharf.";
      advanceTo(SCENE_KEYS.WHARF, SCENE_KEYS.WHARF);
    }
  };
  scene.draw = () => {
    drawAlleyBackdrop(scene.time, scene.progress);
    drawRunnerLane(scene.progress);
    scene.obstacles.forEach(drawAlleyObstacle);
    drawRunnerPlayer(scene.player);
    drawProgressBar(scene.progress, "#d1ac63");
  };
  return scene;
}

/* Scene 3: skiff steering, cutter approach, and a short Raise Sail tap challenge. */
function createWharfScene() {
  const scene = baseScene("Drag to steer the skiff. Tap fast to raise sail when prompted.");
  scene.mode = "skiff";
  scene.player = { x: game.width / 2, y: 708, width: 44, height: 90 };
  scene.obstacles = [];
  scene.spawnTimer = 0;
  scene.progress = 0;
  scene.raiseSailTaps = 0;
  scene.moonAlign = 0;
  scene.update = (delta) => {
    scene.time += delta;

    if (scene.mode === "skiff") {
      scene.progress += delta / CONFIG.skiffSceneLength;
      if (game.input.down) {
        scene.player.x = clamp(game.input.x, 62, game.width - 62);
      }
      scene.spawnTimer -= delta;
      if (scene.spawnTimer <= 0) {
        scene.spawnTimer = 0.65 + Math.random() * CONFIG.obstacleFrequency.skiff;
        scene.obstacles.push(createWaterObstacle("wharf"));
      }
      scene.obstacles.forEach((item) => {
        item.y += item.speed * delta;
      });
      scene.obstacles = scene.obstacles.filter((item) => item.y < game.height + 100 && !item.hit);
      scene.obstacles.forEach((item) => {
        if (!item.hit && rectHit(scene.player.x - 18, scene.player.y - 56, 36, 72, item.x - item.w / 2, item.y - item.h / 2, item.w, item.h)) {
          item.hit = true;
          damageHull(item.damage, "The skiff crunches through the pilings.");
          if (game.scene !== scene) return;
        }
      });

      if (scene.progress >= 1) {
        scene.mode = "raise";
        scene.prompt = "Tap anywhere 3 times to raise sail.";
        ui.statusHud.textContent = "You catch the cutter. Raise sail.";
      }
    } else if (scene.mode === "raise") {
      if (game.input.quickTap) {
        scene.raiseSailTaps += 1;
        sound.play("success");
        if (scene.raiseSailTaps >= 3) {
          scene.mode = "moon";
          scene.prompt = "Hold the bow under the moon for a breath.";
          ui.statusHud.textContent = "Sails up. Point her toward the moon.";
        }
      }
    } else if (scene.mode === "moon") {
      const target = game.width * 0.68;
      const diff = Math.abs(scene.player.x - target);
      scene.player.x = lerp(scene.player.x, game.input.down ? game.input.x : scene.player.x, 0.12);
      scene.moonAlign += diff < 26 ? delta : -delta * 0.4;
      scene.moonAlign = clamp(scene.moonAlign, 0, 2.2);
      if (scene.moonAlign >= 2.2) {
        ui.statusHud.textContent = "Moon found. Harbor guns ahead.";
        advanceTo(SCENE_KEYS.HARBOR, SCENE_KEYS.HARBOR);
      }
    }
  };
  scene.draw = () => {
    drawWaterBackdrop(scene.time, "#071221", "#205274", 0.25);
    drawWharfSilhouette();
    scene.obstacles.forEach(drawWaterObstacle);
    drawMoon(0.68, 0.22, 36, "rgba(255, 244, 205, 0.95)");
    drawSkiff(scene.player.x, scene.player.y, scene.mode !== "skiff");
    if (scene.mode === "raise") {
      drawCenterPrompt("Raise Sail", `${scene.raiseSailTaps} / 3`);
    }
    if (scene.mode === "skiff") {
      drawProgressBar(scene.progress, "#82c7df");
    }
  };
  return scene;
}

/* Scene 4: touch-to-fire harbor escape with steering, reload, and cannon pressure. */
function createHarborScene() {
  return createNavalBattleScene({
    prompt: "Drag to steer. Tap enemy skiffs to fire when reloaded.",
    duration: CONFIG.harborSceneLength,
    palette: ["#061222", "#112543", "#224f74"],
    titleStatus: "The harbor erupts behind you.",
    checkpointOnComplete: SCENE_KEYS.DAWN,
    nextScene: SCENE_KEYS.DAWN,
    targetLabel: "Harbor skiffs",
    spawnEnemy: () => createEnemyBoat("harbor"),
    spawnHazard: () => createWaterObstacle("harbor"),
    bgRenderer: (scene) => {
      drawNightBackdrop("#040912", "#12213c", 0.18);
      drawMoon(0.76, 0.18, 28, "rgba(244, 244, 219, 0.9)");
      drawHarborWalls();
      drawSea(scene.time, "#12273e", "#19334d", 0.55);
    }
  });
}

/* Scene 5: dawn broadside fight with pickups and calmer readability before the storm. */
function createDawnScene() {
  const scene = createNavalBattleScene({
    prompt: "Drag to dodge volleys. Tap ships for broadsides. Grab floating pickups.",
    duration: CONFIG.dawnSceneLength,
    palette: ["#2e5975", "#7bb4ce", "#e8c37d"],
    titleStatus: "Dawn breaks over the guns.",
    checkpointOnComplete: SCENE_KEYS.KRAKEN,
    nextScene: SCENE_KEYS.KRAKEN,
    targetLabel: "Ships of the line",
    spawnEnemy: () => createEnemyBoat("dawn"),
    spawnHazard: () => createCannonVolley(),
    bgRenderer: (sceneRef) => {
      drawDawnBackdrop(sceneRef.time);
      drawSea(sceneRef.time, "#3a7aa0", "#5ea1c1", 0.48);
      drawCloudBank(sceneRef.time);
    }
  });
  scene.pickups = [];
  const baseUpdate = scene.update.bind(scene);
  scene.update = (delta) => {
    baseUpdate(delta);
    if (Math.random() < delta * 0.3) {
      scene.pickups.push(createPickup());
    }
    scene.pickups.forEach((pickup) => {
      pickup.y += pickup.speed * delta;
      if (!pickup.hit && rectHit(scene.player.x - 24, scene.player.y - 68, 48, 84, pickup.x - 16, pickup.y - 16, 32, 32)) {
        pickup.hit = true;
        healHull(CONFIG.pickupRepair);
        sound.play("success");
        ui.statusHud.textContent = `Recovered ${pickup.label}.`;
      }
    });
    scene.pickups = scene.pickups.filter((pickup) => pickup.y < game.height + 60 && !pickup.hit);
  };
  const baseDraw = scene.draw.bind(scene);
  scene.draw = () => {
    baseDraw();
    scene.pickups.forEach(drawPickup);
  };
  return scene;
}

/* Scene 6: the maelstrom and Kraken climax with steering, shooting, cutting free, and repairs. */
function createKrakenScene() {
  const scene = baseScene("Drag from the whirlpool. Tap tentacles to fire. Tap deck grabs to cut free.");
  scene.player = { x: game.width / 2, y: 676, reload: 0 };
  scene.center = { x: game.width / 2, y: 472 };
  scene.tentacles = [];
  scene.deckThreats = [];
  scene.repairs = [];
  scene.spawnTimer = 0;
  scene.deckTimer = 1.8;
  scene.repairTimer = 3.2;
  scene.progress = 0;
  scene.cleared = 0;
  scene.update = (delta) => {
    scene.time += delta;
    scene.progress += delta / CONFIG.krakenSceneLength;
    scene.player.reload = Math.max(0, scene.player.reload - delta);
    const pull = normalizedVector(scene.player.x - scene.center.x, scene.player.y - scene.center.y);

    if (game.input.down) {
      scene.player.x = lerp(scene.player.x, game.input.x, 0.07);
    }
    scene.player.x += pull.x * 56 * delta;
    scene.player.y += pull.y * 18 * delta;
    scene.player.x = clamp(scene.player.x, 66, game.width - 66);
    scene.player.y = clamp(scene.player.y, 610, 752);

    const distance = Math.hypot(scene.player.x - scene.center.x, scene.player.y - scene.center.y);
    if (distance < 148) {
      damageHull(delta * 24, "The maelstrom drags the cutter under.");
      if (game.scene !== scene) return;
    }

    scene.spawnTimer -= delta;
    scene.deckTimer -= delta;
    scene.repairTimer -= delta;

    if (scene.spawnTimer <= 0) {
      scene.spawnTimer = 0.95 + Math.random() * CONFIG.obstacleFrequency.kraken;
      scene.tentacles.push(createTentacleTarget());
    }
    if (scene.deckTimer <= 0) {
      scene.deckTimer = 1.9 + Math.random() * 1.6;
      scene.deckThreats.push(createDeckTentacle());
    }
    if (scene.repairTimer <= 0) {
      scene.repairTimer = 3.4 + Math.random() * 2;
      scene.repairs.push(createRepairPickup());
    }

    scene.tentacles.forEach((tentacle) => {
      tentacle.y += tentacle.speed * delta;
      if (!tentacle.hit && tentacle.y > game.height - 120) {
        tentacle.hit = true;
        damageHull(CONFIG.collisionDamage.medium, "Kraken limbs crash against the hull.");
        if (game.scene !== scene) return;
      }
    });
    scene.deckThreats.forEach((deck) => {
      deck.life -= delta;
      if (deck.life <= 0 && !deck.hit) {
        deck.hit = true;
        damageHull(CONFIG.collisionDamage.medium, "Deck tentacles pin the crew.");
        if (game.scene !== scene) return;
      }
    });
    scene.repairs.forEach((repair) => {
      repair.y += repair.speed * delta;
      if (!repair.hit && rectHit(scene.player.x - 24, scene.player.y - 64, 48, 80, repair.x - 18, repair.y - 18, 36, 36)) {
        repair.hit = true;
        healHull(CONFIG.pickupRepair + 4);
        sound.play("success");
      }
    });

    scene.tentacles = scene.tentacles.filter((item) => item.y < game.height + 80 && !item.destroyed);
    scene.deckThreats = scene.deckThreats.filter((item) => !item.destroyed && !item.hit);
    scene.repairs = scene.repairs.filter((item) => item.y < game.height + 40 && !item.hit);

    if (scene.progress >= 1 && scene.cleared >= 6) {
      game.completedKraken = true;
      ui.statusHud.textContent = "The storm breaks. Tortuga ahead.";
      advanceTo(SCENE_KEYS.TORTUGA, SCENE_KEYS.TORTUGA);
    }
  };
  scene.handleTap = (x, y) => {
    const deckHit = scene.deckThreats.find((deck) => circleHit(x, y, deck.x, deck.y, deck.r + 22));
    if (deckHit) {
      deckHit.destroyed = true;
      sound.play("slash");
      scene.cleared += 1;
      return;
    }

    const tentacle = scene.tentacles.find((item) => circleHit(x, y, item.x, item.y, item.r + 16));
    if (tentacle && scene.player.reload <= 0) {
      tentacle.destroyed = true;
      scene.player.reload = CONFIG.cannonReloadTime;
      scene.cleared += 1;
      sound.play("cannon");
      game.shake = Math.max(game.shake, 0.65);
    }
  };
  scene.draw = () => {
    drawStormBackdrop(scene.time);
    drawMaelstrom(scene.center.x, scene.center.y, scene.time);
    drawSea(scene.time, "#0a1c1e", "#1f433d", 0.68);
    scene.repairs.forEach(drawRepairPickup);
    scene.tentacles.forEach(drawTentacleTarget);
    scene.deckThreats.forEach(drawDeckTentacle);
    drawShip(scene.player.x, scene.player.y, scene.player.reload);
    drawLightning(scene.time);
    drawProgressBar(scene.progress, "#c7f5d8");
    drawReloadHud(scene.player.reload);
  };
  return scene;
}

/* Scene 7: calmer flotsam taps, quick repairs, and the guaranteed tattoo reward at sunny Tortuga. */
function createTortugaScene() {
  const scene = baseScene("Tap flotsam to repair and collect loot. Ride the wind into Tortuga.");
  scene.player = { x: game.width / 2, y: 682 };
  scene.flotsam = [];
  scene.progress = 0;
  scene.wind = 0;
  scene.spawnTimer = 0.7;
  scene.update = (delta) => {
    scene.time += delta;
    scene.progress += delta / CONFIG.tortugaSceneLength;
    scene.wind = Math.min(1, scene.wind + delta * 0.18);
    scene.spawnTimer -= delta;
    if (scene.spawnTimer <= 0) {
      scene.spawnTimer = 0.85 + Math.random() * CONFIG.obstacleFrequency.tortuga;
      scene.flotsam.push(createFlotsam());
    }

    if (game.input.down) {
      scene.player.x = lerp(scene.player.x, game.input.x, 0.08);
    } else {
      scene.player.x = lerp(scene.player.x, game.width * 0.78, 0.02 + scene.wind * 0.02);
    }
    scene.player.x = clamp(scene.player.x, 72, game.width - 72);

    scene.flotsam.forEach((item) => {
      item.y += item.speed * delta;
      if (!item.hit && rectHit(scene.player.x - 24, scene.player.y - 60, 48, 72, item.x - 18, item.y - 18, 36, 36)) {
        item.hit = true;
        healHull(6);
      }
    });
    scene.flotsam = scene.flotsam.filter((item) => item.y < game.height + 50 && !item.hit);

    if (scene.progress >= 1) {
      game.arrivedAtTortuga = true;
      const barely = game.lives === 1 || game.hull <= 28;
      lockReward(barely ? "barelySurvive" : "fullWin");
      showRewardScreen("The gulls scream and the taverns cheer in sunny Tortuga.");
    }
  };
  scene.handleTap = (x, y) => {
    const flotsam = scene.flotsam.find((item) => circleHit(x, y, item.x, item.y, 26));
    if (flotsam) {
      flotsam.hit = true;
      healHull(CONFIG.pickupRepair);
      sound.play("success");
      ui.statusHud.textContent = `Recovered ${flotsam.label}.`;
    }
  };
  scene.draw = () => {
    drawTortugaBackdrop(scene.time);
    drawIsland();
    drawSea(scene.time, "#2d8ca6", "#5ec6d5", 0.38);
    scene.flotsam.forEach(drawFlotsam);
    drawShip(scene.player.x, scene.player.y, 0);
    drawGulls(scene.time);
    drawProgressBar(scene.progress, "#f4f8c8");
  };
  return scene;
}

function createNavalBattleScene(options) {
  const scene = baseScene(options.prompt);
  scene.player = { x: game.width / 2, y: 676, reload: 0 };
  scene.progress = 0;
  scene.targets = [];
  scene.hazards = [];
  scene.spawnEnemyTimer = 0.8;
  scene.spawnHazardTimer = 1.2;
  scene.update = (delta) => {
    scene.time += delta;
    scene.progress += delta / options.duration;
    scene.player.reload = Math.max(0, scene.player.reload - delta);

    if (game.input.down) {
      scene.player.x = lerp(scene.player.x, clamp(game.input.x, 66, game.width - 66), 0.09);
    }

    scene.spawnEnemyTimer -= delta;
    scene.spawnHazardTimer -= delta;

    if (scene.spawnEnemyTimer <= 0) {
      scene.spawnEnemyTimer = 1.2 + Math.random() * 1.15;
      scene.targets.push(options.spawnEnemy());
    }
    if (scene.spawnHazardTimer <= 0) {
      scene.spawnHazardTimer = 0.9 + Math.random() * 1.3;
      scene.hazards.push(options.spawnHazard());
    }

    scene.targets.forEach((target) => {
      target.y += target.speed * delta;
      if (target.y > game.height - 80 && !target.hit) {
        target.hit = true;
        damageHull(CONFIG.collisionDamage.medium, `${options.targetLabel} rake the cutter.`);
        if (game.scene !== scene) return;
      }
    });
    scene.hazards.forEach((hazard) => {
      hazard.y += hazard.speed * delta;
      if (!hazard.hit && rectHit(scene.player.x - 22, scene.player.y - 64, 44, 76, hazard.x - hazard.w / 2, hazard.y - hazard.h / 2, hazard.w, hazard.h)) {
        hazard.hit = true;
        damageHull(hazard.damage, "Enemy fire and rocks tear into the hull.");
        if (game.scene !== scene) return;
      }
    });

    scene.targets = scene.targets.filter((target) => target.y < game.height + 80 && !target.destroyed);
    scene.hazards = scene.hazards.filter((hazard) => hazard.y < game.height + 80 && !hazard.hit);

    if (scene.progress >= 1) {
      if (options.nextScene === SCENE_KEYS.KRAKEN) {
        ui.statusHud.textContent = "Clouds roll in. The sea turns strange.";
      }
      advanceTo(options.nextScene, options.checkpointOnComplete);
    }
  };
  scene.handleTap = (x, y) => {
    const target = scene.targets.find((item) => circleHit(x, y, item.x, item.y, item.r + 14));
    if (target && scene.player.reload <= 0) {
      target.destroyed = true;
      scene.player.reload = CONFIG.cannonReloadTime;
      game.shake = Math.max(game.shake, 0.55);
      sound.play("cannon");
      ui.statusHud.textContent = `${options.targetLabel} blasted.`;
    }
  };
  scene.draw = () => {
    options.bgRenderer(scene);
    scene.hazards.forEach(drawWaterObstacle);
    scene.targets.forEach(drawEnemyBoat);
    drawShip(scene.player.x, scene.player.y, scene.player.reload);
    drawProgressBar(scene.progress, "#e7d8a1");
    drawReloadHud(scene.player.reload);
  };
  return scene;
}

function render() {
  ctx.clearRect(0, 0, game.width, game.height);
  ctx.save();
  const shakeMagnitude = game.shake * 10;
  ctx.translate((Math.random() - 0.5) * shakeMagnitude, (Math.random() - 0.5) * shakeMagnitude);
  game.scene?.draw();
  ctx.restore();

  if (game.flash > 0) {
    ctx.fillStyle = `rgba(255,255,255,${game.flash * 0.18})`;
    ctx.fillRect(0, 0, game.width, game.height);
  }
}

function createAlleyObstacle(forceBalustrade = false) {
  if (forceBalustrade) {
    return {
      type: "balustrade",
      x: game.width / 2,
      y: -60,
      w: 260,
      h: 38,
      speed: 380,
      damage: CONFIG.collisionDamage.heavy,
      hit: false,
      low: false
    };
  }

  const types = [
    ["barrel", 52, 52, "#5f3d24", CONFIG.collisionDamage.medium, false],
    ["puddle", 78, 28, "rgba(112, 147, 180, 0.48)", CONFIG.collisionDamage.small, true],
    ["cart", 96, 58, "#48311d", CONFIG.collisionDamage.heavy, false],
    ["cobbles", 58, 26, "#626161", CONFIG.collisionDamage.small, true],
    ["footpad", 44, 62, "#27191a", CONFIG.collisionDamage.medium, false]
  ];
  const pick = types[Math.floor(Math.random() * types.length)];
  return {
    type: pick[0],
    x: 64 + Math.random() * (game.width - 128),
    y: -50,
    w: pick[1],
    h: pick[2],
    color: pick[3],
    damage: pick[4],
    low: pick[5],
    speed: 330 + Math.random() * 110,
    hit: false
  };
}

function createWaterObstacle(mode) {
  const pools = {
    wharf: [
      ["barrel", 34, 34, "#7a4a26", CONFIG.collisionDamage.small],
      ["piling", 28, 72, "#4f3d31", CONFIG.collisionDamage.medium],
      ["debris", 66, 24, "#7c6548", CONFIG.collisionDamage.small]
    ],
    harbor: [
      ["rock", 42, 36, "#5c6574", CONFIG.collisionDamage.medium],
      ["fire", 34, 34, "#d16d4d", CONFIG.collisionDamage.heavy],
      ["barrel", 36, 36, "#7d4e2c", CONFIG.collisionDamage.small]
    ]
  };
  const pick = pools[mode][Math.floor(Math.random() * pools[mode].length)];
  return {
    type: pick[0],
    x: 56 + Math.random() * (game.width - 112),
    y: -54,
    w: pick[1],
    h: pick[2],
    color: pick[3],
    damage: pick[4],
    speed: 260 + Math.random() * 110,
    hit: false
  };
}

function createEnemyBoat(mode) {
  return {
    x: 72 + Math.random() * (game.width - 144),
    y: -70,
    r: mode === "dawn" ? 30 : 24,
    speed: mode === "dawn" ? 170 + Math.random() * 50 : 210 + Math.random() * 65,
    color: mode === "dawn" ? "#503826" : "#41281c",
    sail: mode === "dawn" ? "#e1c590" : "#d9ccb7"
  };
}

function createCannonVolley() {
  return {
    type: "volley",
    x: 56 + Math.random() * (game.width - 112),
    y: -38,
    w: 30,
    h: 30,
    color: "#171a22",
    damage: CONFIG.collisionDamage.medium,
    speed: 300 + Math.random() * 80,
    hit: false
  };
}

function createPickup() {
  const labels = ["powder barrel", "rope", "sailcloth", "luck coin"];
  return {
    x: 60 + Math.random() * (game.width - 120),
    y: -28,
    speed: 210 + Math.random() * 50,
    label: labels[Math.floor(Math.random() * labels.length)],
    hit: false
  };
}

function createTentacleTarget() {
  return {
    x: 54 + Math.random() * (game.width - 108),
    y: -60,
    r: 28 + Math.random() * 10,
    speed: 220 + Math.random() * 50,
    destroyed: false,
    hit: false
  };
}

function createDeckTentacle() {
  return {
    x: 92 + Math.random() * (game.width - 184),
    y: 670 + Math.random() * 70,
    r: 32,
    life: 1.5,
    destroyed: false,
    hit: false
  };
}

function createRepairPickup() {
  return {
    x: 58 + Math.random() * (game.width - 116),
    y: -20,
    speed: 230 + Math.random() * 40,
    hit: false
  };
}

function createFlotsam() {
  const labels = ["timber", "map scrap", "rum cask", "oyster shell"];
  return {
    x: 58 + Math.random() * (game.width - 116),
    y: -34,
    speed: 180 + Math.random() * 40,
    label: labels[Math.floor(Math.random() * labels.length)],
    hit: false
  };
}

function drawNightBackdrop(top, bottom, moonGlow) {
  const gradient = ctx.createLinearGradient(0, 0, 0, game.height);
  gradient.addColorStop(0, top);
  gradient.addColorStop(1, bottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, game.width, game.height);
  drawMoon(0.82, 0.18, 34, `rgba(255, 245, 200, ${0.72 + moonGlow})`);
}

function drawStormBackdrop(time) {
  const gradient = ctx.createLinearGradient(0, 0, 0, game.height);
  gradient.addColorStop(0, "#132827");
  gradient.addColorStop(0.48, "#091312");
  gradient.addColorStop(1, "#010505");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, game.width, game.height);
  for (let i = 0; i < 7; i += 1) {
    ctx.fillStyle = `rgba(73, 126, 112, ${0.08 + i * 0.01})`;
    ctx.beginPath();
    ctx.arc((i * 66 + time * 18) % 470 - 40, 120 + i * 22, 90 + i * 8, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawDawnBackdrop(time) {
  const gradient = ctx.createLinearGradient(0, 0, 0, game.height);
  gradient.addColorStop(0, "#294d64");
  gradient.addColorStop(0.48, "#7ca9c2");
  gradient.addColorStop(1, "#d0bc91");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, game.width, game.height);
  ctx.fillStyle = `rgba(255, 224, 149, ${0.3 + Math.sin(time * 0.5) * 0.04})`;
  ctx.beginPath();
  ctx.arc(300, 146, 38, 0, Math.PI * 2);
  ctx.fill();
}

function drawTortugaBackdrop(time) {
  const gradient = ctx.createLinearGradient(0, 0, 0, game.height);
  gradient.addColorStop(0, "#7ed6df");
  gradient.addColorStop(0.42, "#bce9f0");
  gradient.addColorStop(1, "#f2d18e");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, game.width, game.height);
  ctx.fillStyle = "rgba(255, 251, 215, 0.85)";
  ctx.beginPath();
  ctx.arc(86, 120, 44, 0, Math.PI * 2);
  ctx.fill();
  drawFog("#ffffff", 0.08 + Math.sin(time * 0.35) * 0.01);
}

function drawAlleyBackdrop(time, progress) {
  const gradient = ctx.createLinearGradient(0, 0, 0, game.height);
  gradient.addColorStop(0, "#050913");
  gradient.addColorStop(1, "#151c2e");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, game.width, game.height);
  for (let side = 0; side < 2; side += 1) {
    const dir = side === 0 ? 1 : -1;
    ctx.fillStyle = side === 0 ? "#101520" : "#0a1018";
    ctx.beginPath();
    ctx.moveTo(side === 0 ? 0 : game.width, 0);
    ctx.lineTo(game.width / 2 + dir * 84, 360);
    ctx.lineTo(game.width / 2 + dir * 132, game.height);
    ctx.lineTo(side === 0 ? 0 : game.width, game.height);
    ctx.closePath();
    ctx.fill();
  }
  for (let i = 0; i < 7; i += 1) {
    const y = 140 + i * 92 + (time * 90) % 92;
    const leftX = 48 + i * 3;
    const rightX = game.width - leftX - 12;
    drawCandle(leftX, y, 0.65);
    drawCandle(rightX, y + 22, 0.5);
  }
  if (progress > 0.82) {
    ctx.fillStyle = "rgba(238, 228, 206, 0.22)";
    ctx.fillRect(0, 0, game.width, 130);
  }
}

function drawRunnerLane(progress) {
  ctx.fillStyle = "#2a2d34";
  ctx.beginPath();
  ctx.moveTo(74, game.height);
  ctx.lineTo(game.width / 2 - 44, 280);
  ctx.lineTo(game.width / 2 + 44, 280);
  ctx.lineTo(game.width - 74, game.height);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 220, 165, 0.12)";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(game.width / 2, game.height);
  ctx.lineTo(game.width / 2, 310);
  ctx.stroke();
  if (progress > 0.82) {
    ctx.strokeStyle = "rgba(220, 220, 220, 0.5)";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(80, 258);
    ctx.lineTo(game.width - 80, 258);
    ctx.stroke();
  }
}

function drawRunnerPlayer(player) {
  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.fillStyle = "#1c130f";
  ctx.beginPath();
  ctx.arc(0, -56, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#35231c";
  roundedRect(ctx, -16, -44, 32, 44, 14);
  ctx.fill();
  ctx.strokeStyle = "#1c130f";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(-10, -2);
  ctx.lineTo(-16, 28);
  ctx.moveTo(10, -2);
  ctx.lineTo(16, 28);
  ctx.moveTo(-15, -30);
  ctx.lineTo(-28, -6);
  ctx.moveTo(15, -30);
  ctx.lineTo(28, -10);
  ctx.stroke();
  ctx.restore();
}

function drawAlleyObstacle(obstacle) {
  ctx.save();
  ctx.translate(obstacle.x, obstacle.y);
  if (obstacle.type === "puddle" || obstacle.type === "cobbles") {
    ctx.fillStyle = obstacle.color;
    ctx.beginPath();
    ctx.ellipse(0, 0, obstacle.w / 2, obstacle.h / 2, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (obstacle.type === "balustrade") {
    ctx.fillStyle = "#bcb9b1";
    roundedRect(ctx, -obstacle.w / 2, -obstacle.h / 2, obstacle.w, obstacle.h, 12);
    ctx.fill();
    ctx.fillStyle = "#7f7a73";
    for (let i = -2; i <= 2; i += 1) {
      ctx.fillRect(i * 42 - 6, -obstacle.h / 2, 12, obstacle.h + 24);
    }
  } else {
    ctx.fillStyle = obstacle.color;
    roundedRect(ctx, -obstacle.w / 2, -obstacle.h / 2, obstacle.w, obstacle.h, 12);
    ctx.fill();
    if (obstacle.type === "footpad") {
      ctx.fillStyle = "#d4d6db";
      ctx.fillRect(10, -18, 12, 4);
    }
  }
  ctx.restore();
}

function drawWaterBackdrop(time, top, bottom, fogAlpha) {
  const gradient = ctx.createLinearGradient(0, 0, 0, game.height);
  gradient.addColorStop(0, top);
  gradient.addColorStop(1, bottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, game.width, game.height);
  drawSea(time, "#0b3148", "#216785", 0.52);
  drawFog("#cad6da", fogAlpha);
}

function drawSea(time, dark, light, alpha) {
  for (let i = 0; i < 7; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? `${dark}` : `${light}`;
    ctx.globalAlpha = alpha - i * 0.04;
    ctx.beginPath();
    ctx.moveTo(0, 480 + i * 52);
    for (let x = 0; x <= game.width + 40; x += 40) {
      const y = 500 + i * 44 + Math.sin((x * 0.04) + time * (1.4 + i * 0.2)) * 10;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(game.width, game.height);
    ctx.lineTo(0, game.height);
    ctx.closePath();
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawWharfSilhouette() {
  ctx.fillStyle = "#161d2a";
  ctx.fillRect(0, 0, 60, game.height);
  ctx.fillRect(game.width - 60, 0, 60, game.height);
  ctx.fillRect(48, 178, game.width - 96, 18);
  for (let x = 70; x < game.width; x += 46) {
    ctx.fillRect(x, 196, 14, 118);
  }
}

function drawHarborWalls() {
  ctx.fillStyle = "#172132";
  ctx.beginPath();
  ctx.moveTo(0, 214);
  ctx.lineTo(118, 258);
  ctx.lineTo(106, game.height);
  ctx.lineTo(0, game.height);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(game.width, 214);
  ctx.lineTo(game.width - 118, 258);
  ctx.lineTo(game.width - 106, game.height);
  ctx.lineTo(game.width, game.height);
  ctx.closePath();
  ctx.fill();
}

function drawCloudBank(time) {
  for (let i = 0; i < 4; i += 1) {
    ctx.fillStyle = `rgba(255,255,255,${0.18 - i * 0.03})`;
    ctx.beginPath();
    ctx.arc((i * 100 + time * 10) % 520 - 70, 150 + i * 24, 56 + i * 8, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawMoon(xRatio, yRatio, radius, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(game.width * xRatio, game.height * yRatio, radius, 0, Math.PI * 2);
  ctx.fill();
}

function drawStars(offset) {
  for (let i = 0; i < 30; i += 1) {
    ctx.fillStyle = `rgba(255,255,255,${0.3 + (i % 3) * 0.12})`;
    ctx.fillRect((i * 37 + offset * 240) % game.width, 24 + (i * 61) % 220, 2, 2);
  }
}

function drawFog(color, alpha) {
  ctx.fillStyle = color;
  ctx.globalAlpha = alpha;
  for (let i = 0; i < 5; i += 1) {
    ctx.beginPath();
    ctx.arc((i * 86) % (game.width + 80), 620 + i * 44, 88, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawCandle(x, y, scale) {
  ctx.fillStyle = "#4b3524";
  ctx.fillRect(x, y, 6 * scale, 22 * scale);
  ctx.fillStyle = "rgba(255, 204, 109, 0.78)";
  ctx.beginPath();
  ctx.arc(x + 3 * scale, y - 6 * scale, 10 * scale, 0, Math.PI * 2);
  ctx.fill();
}

function drawSkiff(x, y, sailUp) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = "#4b2c18";
  ctx.beginPath();
  ctx.moveTo(-28, 0);
  ctx.lineTo(0, -64);
  ctx.lineTo(28, 0);
  ctx.lineTo(18, 34);
  ctx.lineTo(-18, 34);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#241510";
  ctx.fillRect(-3, -62, 6, 74);
  if (sailUp) {
    ctx.fillStyle = "#e3dac2";
    ctx.beginPath();
    ctx.moveTo(4, -56);
    ctx.lineTo(52, -16);
    ctx.lineTo(4, 6);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawShip(x, y, reload) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = "#4a2d17";
  ctx.beginPath();
  ctx.moveTo(-42, -10);
  ctx.lineTo(-20, -54);
  ctx.lineTo(20, -54);
  ctx.lineTo(42, -10);
  ctx.lineTo(30, 34);
  ctx.lineTo(-30, 34);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#22140b";
  ctx.fillRect(-4, -78, 8, 86);
  ctx.fillStyle = "#ddd1b7";
  ctx.beginPath();
  ctx.moveTo(6, -72);
  ctx.lineTo(58, -28);
  ctx.lineTo(6, 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = reload > 0 ? "#d16f53" : "#f6d68a";
  ctx.beginPath();
  ctx.arc(0, 2, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawEnemyBoat(boat) {
  ctx.save();
  ctx.translate(boat.x, boat.y);
  ctx.fillStyle = boat.color;
  ctx.beginPath();
  ctx.moveTo(-boat.r, 0);
  ctx.lineTo(0, -boat.r * 1.2);
  ctx.lineTo(boat.r, 0);
  ctx.lineTo(boat.r * 0.7, boat.r * 0.8);
  ctx.lineTo(-boat.r * 0.7, boat.r * 0.8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = boat.sail;
  ctx.beginPath();
  ctx.moveTo(2, -boat.r * 1.16);
  ctx.lineTo(boat.r * 1.2, -boat.r * 0.1);
  ctx.lineTo(2, boat.r * 0.2);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawWaterObstacle(obstacle) {
  ctx.save();
  ctx.translate(obstacle.x, obstacle.y);
  ctx.fillStyle = obstacle.color;
  if (obstacle.type === "volley") {
    ctx.beginPath();
    ctx.arc(0, 0, obstacle.w / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.35)";
    ctx.lineWidth = 2;
    ctx.stroke();
  } else {
    roundedRect(ctx, -obstacle.w / 2, -obstacle.h / 2, obstacle.w, obstacle.h, 12);
    ctx.fill();
  }
  ctx.restore();
}

function drawPickup(pickup) {
  ctx.save();
  ctx.translate(pickup.x, pickup.y);
  ctx.fillStyle = "#f5da85";
  ctx.beginPath();
  ctx.arc(0, 0, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#5c4421";
  ctx.fillRect(-2, -10, 4, 20);
  ctx.restore();
}

function drawTentacleTarget(tentacle) {
  ctx.save();
  ctx.translate(tentacle.x, tentacle.y);
  ctx.strokeStyle = "#35504b";
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.moveTo(0, tentacle.r + 34);
  ctx.bezierCurveTo(18, 12, -24, -16, 0, -tentacle.r - 34);
  ctx.stroke();
  ctx.fillStyle = "#60856f";
  ctx.beginPath();
  ctx.arc(0, 0, tentacle.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#b7d1bf";
  for (let i = 0; i < 5; i += 1) {
    ctx.beginPath();
    ctx.arc(-tentacle.r / 2 + i * 10, tentacle.r * 0.5, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawDeckTentacle(deck) {
  ctx.save();
  ctx.translate(deck.x, deck.y);
  ctx.strokeStyle = "#243f3a";
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(-28, 28);
  ctx.bezierCurveTo(-8, -12, 12, -18, 28, 18);
  ctx.stroke();
  ctx.fillStyle = "rgba(204, 245, 214, 0.82)";
  ctx.beginPath();
  ctx.arc(0, 0, 24 + Math.sin(deck.life * 8) * 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawRepairPickup(pickup) {
  ctx.save();
  ctx.translate(pickup.x, pickup.y);
  ctx.fillStyle = "#d7c48f";
  roundedRect(ctx, -14, -14, 28, 28, 8);
  ctx.fill();
  ctx.strokeStyle = "#58735f";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-6, 0);
  ctx.lineTo(6, 0);
  ctx.moveTo(0, -6);
  ctx.lineTo(0, 6);
  ctx.stroke();
  ctx.restore();
}

function drawFlotsam(item) {
  ctx.save();
  ctx.translate(item.x, item.y);
  ctx.fillStyle = "#8e6d48";
  roundedRect(ctx, -18, -10, 36, 20, 8);
  ctx.fill();
  ctx.restore();
}

function drawMaelstrom(x, y, time) {
  for (let i = 0; i < 8; i += 1) {
    ctx.strokeStyle = `rgba(126, 181, 154, ${0.16 - i * 0.015})`;
    ctx.lineWidth = 14 - i;
    ctx.beginPath();
    ctx.arc(x, y, 36 + i * 22 + Math.sin(time * 2 + i) * 5, i * 0.5 + time, Math.PI * 1.75 + i * 0.4 + time);
    ctx.stroke();
  }
}

function drawLightning(time) {
  if (Math.sin(time * 4.2) > 0.93) {
    game.flash = Math.max(game.flash, 0.9);
    game.shake = Math.max(game.shake, 1);
    ctx.strokeStyle = "rgba(255,255,255,0.92)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(60, 0);
    ctx.lineTo(92, 170);
    ctx.lineTo(74, 198);
    ctx.lineTo(126, 348);
    ctx.stroke();
  }
}

function drawIsland() {
  ctx.fillStyle = "#3a5b35";
  ctx.beginPath();
  ctx.moveTo(232, 468);
  ctx.lineTo(328, 418);
  ctx.lineTo(388, 472);
  ctx.lineTo(390, 526);
  ctx.lineTo(200, 526);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#d7894d";
  ctx.fillRect(314, 392, 18, 42);
  ctx.fillStyle = "#2d562b";
  ctx.beginPath();
  ctx.arc(322, 382, 34, 0, Math.PI * 2);
  ctx.fill();
}

function drawGulls(time) {
  ctx.strokeStyle = "rgba(255,255,255,0.8)";
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 3; i += 1) {
    const x = 90 + i * 90 + Math.sin(time * 0.9 + i) * 16;
    const y = 150 + i * 24;
    ctx.beginPath();
    ctx.moveTo(x - 12, y);
    ctx.quadraticCurveTo(x, y - 10, x + 12, y);
    ctx.moveTo(x + 12, y);
    ctx.quadraticCurveTo(x + 24, y - 10, x + 36, y);
    ctx.stroke();
  }
}

function drawCenterPrompt(title, subtitle) {
  ctx.fillStyle = "rgba(6, 12, 20, 0.58)";
  roundedRect(ctx, 62, 286, game.width - 124, 120, 24);
  ctx.fill();
  ctx.fillStyle = "#f6d88d";
  ctx.font = "700 30px Georgia";
  ctx.textAlign = "center";
  ctx.fillText(title, game.width / 2, 334);
  ctx.fillStyle = "#f7edd4";
  ctx.font = "22px Georgia";
  ctx.fillText(subtitle, game.width / 2, 370);
  ctx.textAlign = "left";
}

function drawProgressBar(progress, color) {
  ctx.fillStyle = "rgba(255,255,255,0.14)";
  roundedRect(ctx, 26, 796, 338, 16, 8);
  ctx.fill();
  ctx.fillStyle = color;
  roundedRect(ctx, 26, 796, 338 * clamp(progress, 0, 1), 16, 8);
  ctx.fill();
}

function drawReloadHud(reload) {
  ctx.fillStyle = "rgba(8, 14, 24, 0.62)";
  roundedRect(ctx, 26, 34, 132, 46, 16);
  ctx.fill();
  ctx.fillStyle = "#f6d88d";
  ctx.font = "700 16px Georgia";
  ctx.fillText("Cannons", 40, 53);
  ctx.fillStyle = "#f7edd4";
  ctx.fillText(reload > 0 ? `Reload ${reload.toFixed(1)}s` : "Ready", 40, 71);
}

function drawTattoo(tattooCtx, tier) {
  tattooCtx.clearRect(0, 0, 320, 320);
  tattooCtx.fillStyle = "#f0dcc0";
  tattooCtx.fillRect(0, 0, 320, 320);
  tattooCtx.strokeStyle = "#153040";
  tattooCtx.lineWidth = 7;
  tattooCtx.beginPath();
  tattooCtx.arc(160, 160, 106, 0, Math.PI * 2);
  tattooCtx.stroke();
  tattooCtx.lineWidth = 5;
  tattooCtx.beginPath();
  tattooCtx.moveTo(160, 68);
  tattooCtx.bezierCurveTo(116, 88, 104, 140, 126, 180);
  tattooCtx.bezierCurveTo(142, 206, 170, 216, 194, 214);
  tattooCtx.bezierCurveTo(214, 212, 236, 222, 246, 250);
  tattooCtx.stroke();
  tattooCtx.beginPath();
  tattooCtx.moveTo(130, 112);
  tattooCtx.quadraticCurveTo(160, 96, 194, 116);
  tattooCtx.quadraticCurveTo(206, 156, 180, 178);
  tattooCtx.quadraticCurveTo(154, 196, 126, 178);
  tattooCtx.quadraticCurveTo(110, 154, 130, 112);
  tattooCtx.stroke();
  tattooCtx.beginPath();
  tattooCtx.moveTo(160, 48);
  tattooCtx.lineTo(160, 90);
  tattooCtx.moveTo(102, 78);
  tattooCtx.lineTo(128, 102);
  tattooCtx.moveTo(218, 78);
  tattooCtx.lineTo(192, 102);
  tattooCtx.stroke();
  tattooCtx.fillStyle = "#153040";
  tattooCtx.font = "700 22px Georgia";
  tattooCtx.textAlign = "center";
  tattooCtx.fillText("THAR BE PIRATES", 160, 282);
  tattooCtx.font = "18px Georgia";
  tattooCtx.fillText(
    tier === "fullWin" ? "Mermaid of Tortuga" : tier === "barelySurvive" ? "Storm-Worn Siren" : "Drowned Moon Maiden",
    160,
    305
  );
  tattooCtx.textAlign = "left";
}

function createSoundManager() {
  return {
    enabled: true,
    context: null,
    unlock() {
      if (!this.enabled || this.context) return;
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      try {
        this.context = new AudioContextClass();
      } catch (error) {
        this.context = null;
      }
    },
    play(name) {
      if (!this.enabled || !this.context) return;
      const presets = {
        chest: [180, 0.28, "triangle"],
        jump: [420, 0.08, "sine"],
        cannon: [90, 0.18, "sawtooth"],
        hit: [120, 0.16, "square"],
        success: [560, 0.12, "triangle"],
        slash: [320, 0.07, "square"]
      };
      const preset = presets[name];
      if (!preset) return;
      const [freq, duration, type] = preset;
      const osc = this.context.createOscillator();
      const gain = this.context.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.value = 0.0001;
      osc.connect(gain);
      gain.connect(this.context.destination);
      const now = this.context.currentTime;
      gain.gain.exponentialRampToValueAtTime(0.05, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.start(now);
      osc.stop(now + duration);
    }
  };
}

function pointInRect(x, y, rect) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

function rectHit(ax, ay, aw, ah, bx, by, bw, bh) {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

function circleHit(px, py, cx, cy, radius) {
  return Math.hypot(px - cx, py - cy) <= radius;
}

function normalizedVector(x, y) {
  const length = Math.hypot(x, y) || 1;
  return { x: x / length, y: y / length };
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function roundedRect(context, x, y, width, height, radius) {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.arcTo(x + width, y, x + width, y + height, radius);
  context.arcTo(x + width, y + height, x, y + height, radius);
  context.arcTo(x, y + height, x, y, radius);
  context.arcTo(x, y, x + width, y, radius);
  context.closePath();
}

function wrapText(text, x, y, maxWidth, lineHeight) {
  const words = text.split(" ");
  let line = "";
  let lineY = y;
  for (let i = 0; i < words.length; i += 1) {
    const testLine = `${line}${words[i]} `;
    if (ctx.measureText(testLine).width > maxWidth && i > 0) {
      ctx.fillText(line.trim(), x, lineY);
      line = `${words[i]} `;
      lineY += lineHeight;
    } else {
      line = testLine;
    }
  }
  ctx.fillText(line.trim(), x, lineY);
}
