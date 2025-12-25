import React, { useState, useEffect, useRef } from 'react';
import { Trophy, Zap, RotateCcw, Shield, Flame, Anchor } from 'lucide-react';

const WaterRacer = () => {
  const canvasRef = useRef(null);
  const [gameState, setGameState] = useState('menu');
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [speed, setSpeed] = useState(4);
  const [nitroActive, setNitroActive] = useState(false);
  const [shieldActive, setShieldActive] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  
  const touchControls = useRef({
    left: false,
    right: false,
    up: false,
    down: false
  });
  
  const gameRef = useRef({
    boat: {
      x: 250,
      y: 550,
      width: 45,
      height: 70,
      velocityX: 0,
      velocityY: 0,
      speed: 0,
      rotation: 0,
      drift: 0
    },
    keys: {},
    obstacles: [],
    bonuses: [],
    particles: [],
    waveOffset: 0,
    baseSpeed: 0,
    distance: 0,
    lastObstacleTime: 0,
    lastBonusTime: 0,
    nitroTime: 0,
    shieldTime: 0
  });

  const colors = {
    water: '#0a1628',
    waterDark: '#050d16',
    foam: '#4a90a4',
    boat: '#ff6b35',
    boatAccent: '#ffa500',
    rock: '#4a4a4a',
    buoy: '#ff1744',
    ship: '#8b4513',
    nitro: '#ff4500',
    shield: '#00ff88',
    star: '#ffd700'
  };

  useEffect(() => {
    const saved = localStorage.getItem('waterRacerHighScore');
    if (saved) setHighScore(parseInt(saved));
    
    // Détecter si mobile
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768 || 'ontouchstart' in window);
    };
    
    checkMobile();
    window.addEventListener('resize', checkMobile);
    
    return () => {
      window.removeEventListener('resize', checkMobile);
    };
  }, []);

  useEffect(() => {
    if (gameState !== 'playing') return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    let animationId;

    const handleKeyDown = (e) => {
      gameRef.current.keys[e.key] = true;
    };

    const handleKeyUp = (e) => {
      gameRef.current.keys[e.key] = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    const createObstacle = () => {
      const types = ['rock', 'rock', 'buoy', 'ship', 'rock'];
      const type = types[Math.floor(Math.random() * types.length)];
      const x = 120 + Math.random() * 260;
      
      return {
        x: x,
        y: -100,
        width: type === 'ship' ? 60 : type === 'rock' ? 50 : 35,
        height: type === 'ship' ? 90 : type === 'rock' ? 50 : 35,
        type: type,
        rotation: Math.random() * 360,
        passed: false
      };
    };

    const createBonus = () => {
      const types = ['nitro', 'shield', 'star'];
      const type = types[Math.floor(Math.random() * types.length)];
      const x = 140 + Math.random() * 220;
      
      return {
        x: x,
        y: -50,
        type: type,
        collected: false,
        pulse: 0,
        bob: 0
      };
    };

    const createParticle = (x, y, color = '#ffffff') => {
      return {
        x,
        y,
        vx: (Math.random() - 0.5) * 4,
        vy: (Math.random() - 0.5) * 4 - 2,
        life: 1,
        size: Math.random() * 3 + 1,
        color
      };
    };

    const createWake = (x, y) => {
      return {
        x,
        y,
        size: 5,
        life: 1,
        vx: (Math.random() - 0.5) * 2
      };
    };

    const drawBoat = (ctx, x, y, rotation, color) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rotation * Math.PI / 180);
      
      ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
      ctx.beginPath();
      ctx.ellipse(0, 5, 25, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      
      ctx.fillStyle = color;
      ctx.shadowBlur = 20;
      ctx.shadowColor = color;
      
      ctx.beginPath();
      ctx.moveTo(0, -35);
      ctx.lineTo(-20, 25);
      ctx.lineTo(-15, 35);
      ctx.lineTo(15, 35);
      ctx.lineTo(20, 25);
      ctx.closePath();
      ctx.fill();
      
      ctx.fillStyle = colors.boatAccent;
      ctx.fillRect(-12, -10, 24, 30);
      
      ctx.fillStyle = 'rgba(100, 150, 200, 0.7)';
      ctx.fillRect(-10, -5, 8, 8);
      ctx.fillRect(2, -5, 8, 8);
      
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-18, 30);
      ctx.lineTo(18, 30);
      ctx.stroke();
      
      ctx.restore();
      ctx.shadowBlur = 0;
    };

    const drawRock = (ctx, x, y, size, rotation) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rotation * Math.PI / 180);
      
      ctx.fillStyle = colors.rock;
      ctx.shadowBlur = 10;
      ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
      
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const angle = (i / 6) * Math.PI * 2;
        const radius = size / 2 + (Math.random() - 0.5) * 10;
        const px = Math.cos(angle) * radius;
        const py = Math.sin(angle) * radius;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      
      ctx.fillStyle = '#3a3a3a';
      ctx.fillRect(-size/4, -size/4, size/3, size/3);
      
      ctx.restore();
      ctx.shadowBlur = 0;
    };

    const drawBuoy = (ctx, x, y) => {
      ctx.save();
      ctx.translate(x, y);
      
      ctx.fillStyle = colors.buoy;
      ctx.shadowBlur = 15;
      ctx.shadowColor = colors.buoy;
      
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, Math.PI * 2);
      ctx.fill();
      
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-18, -3, 36, 6);
      
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.beginPath();
      ctx.arc(-6, -6, 6, 0, Math.PI * 2);
      ctx.fill();
      
      ctx.restore();
      ctx.shadowBlur = 0;
    };

    const drawShip = (ctx, x, y, rotation) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rotation * Math.PI / 180);
      
      ctx.fillStyle = colors.ship;
      ctx.shadowBlur = 15;
      ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
      
      ctx.fillRect(-30, -40, 60, 80);
      
      ctx.fillStyle = '#654321';
      ctx.fillRect(-20, -30, 40, 40);
      
      ctx.fillStyle = 'rgba(255, 255, 100, 0.6)';
      ctx.fillRect(-15, -25, 10, 10);
      ctx.fillRect(5, -25, 10, 10);
      
      ctx.restore();
      ctx.shadowBlur = 0;
    };

    const checkCollision = (obj1, obj2, margin = 0) => {
      const dx = obj1.x - obj2.x;
      const dy = obj1.y - obj2.y;
      const distance = Math.sqrt(dx * dx + dy * dy);
      return distance < (obj1.width + obj2.width) / 2 - margin;
    };

    const gameLoop = () => {
      const game = gameRef.current;
      const boat = game.boat;
      
      ctx.fillStyle = colors.water;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      game.waveOffset += game.baseSpeed * 0.3;
      if (game.waveOffset > 40) game.waveOffset = 0;
      
      for (let y = -1; y < 20; y++) {
        for (let x = 0; x < 10; x++) {
          const waveY = y * 40 + game.waveOffset;
          const waveX = x * 50 + (y % 2) * 25;
          const alpha = 0.15 + Math.sin(waveY * 0.1 + x) * 0.1;
          
          ctx.fillStyle = `rgba(74, 144, 164, ${alpha})`;
          ctx.beginPath();
          ctx.ellipse(waveX, waveY, 15, 8, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.fillStyle = 'rgba(10, 22, 40, 0.3)';
      ctx.fillRect(100, 0, 300, canvas.height);

      ctx.strokeStyle = colors.foam;
      ctx.lineWidth = 8;
      ctx.shadowBlur = 20;
      ctx.shadowColor = colors.foam;
      ctx.strokeRect(100, 0, 300, canvas.height);
      ctx.shadowBlur = 0;

      const acceleration = 0.3;
      const maxSpeed = game.nitroTime > 0 ? 12 : 8;
      const minSpeed = -4;
      const turnSpeed = 0.35;
      const driftFactor = 0.15;
      const friction = 0.98;
      const waterFriction = 0.96;

      const controls = {
        up: game.keys['ArrowUp'] || game.keys['z'] || game.keys['w'] || touchControls.current.up,
        down: game.keys['ArrowDown'] || game.keys['s'] || touchControls.current.down,
        left: game.keys['ArrowLeft'] || game.keys['q'] || game.keys['a'] || touchControls.current.left,
        right: game.keys['ArrowRight'] || game.keys['d'] || touchControls.current.right
      };

      if (controls.up) {
        boat.speed = Math.min(boat.speed + acceleration, maxSpeed);
      } else if (controls.down) {
        boat.speed = Math.max(boat.speed - acceleration * 1.5, minSpeed);
      } else {
        boat.speed *= waterFriction;
        if (Math.abs(boat.speed) < 0.1) boat.speed = 0;
      }

      game.baseSpeed = Math.max(boat.speed, 2);

      if (controls.left) {
        boat.drift -= turnSpeed;
        boat.velocityX -= driftFactor * Math.abs(boat.speed) * 0.3;
        boat.rotation = Math.max(boat.rotation - 1.5, -30);
      } else if (boat.rotation < 0) {
        boat.rotation = Math.min(boat.rotation + 2, 0);
      }

      if (controls.right) {
        boat.drift += turnSpeed;
        boat.velocityX += driftFactor * Math.abs(boat.speed) * 0.3;
        boat.rotation = Math.min(boat.rotation + 1.5, 30);
      } else if (boat.rotation > 0) {
        boat.rotation = Math.max(boat.rotation - 2, 0);
      }

      boat.drift *= 0.88;
      boat.velocityX *= friction;
      boat.x += boat.velocityX;
      
      boat.velocityY = -boat.speed;
      boat.y += boat.velocityY;
      
      if (boat.y < 450) boat.y = 450;
      if (boat.y > 600) boat.y = 600;

      if (boat.x < 120) {
        boat.x = 120;
        boat.velocityX = Math.abs(boat.velocityX) * 0.3;
        for (let i = 0; i < 5; i++) {
          game.particles.push(createParticle(boat.x - 20, boat.y, colors.foam));
        }
      }
      if (boat.x > 380) {
        boat.x = 380;
        boat.velocityX = -Math.abs(boat.velocityX) * 0.3;
        for (let i = 0; i < 5; i++) {
          game.particles.push(createParticle(boat.x + 20, boat.y, colors.foam));
        }
      }

      setSpeed(Math.floor(Math.abs(boat.speed) * 10) / 10);
      game.distance += Math.max(boat.speed, 0);
      
      if (game.nitroTime > 0) {
        game.nitroTime--;
        boat.speed = Math.min(boat.speed + 0.2, 12);
        if (game.nitroTime === 0) setNitroActive(false);
        
        if (Math.random() < 0.5) {
          game.particles.push(createParticle(boat.x, boat.y + 40, colors.nitro));
        }
      }

      if (game.shieldTime > 0) {
        game.shieldTime--;
        if (game.shieldTime === 0) setShieldActive(false);
      }

      const now = Date.now();
      const spawnInterval = Math.max(2000 - game.baseSpeed * 150, 800);
      if (now - game.lastObstacleTime > spawnInterval) {
        game.obstacles.push(createObstacle());
        game.lastObstacleTime = now;
      }

      if (now - game.lastBonusTime > 5000) {
        game.bonuses.push(createBonus());
        game.lastBonusTime = now;
      }

      if (Math.random() < 0.3) {
        game.particles.push(createWake(boat.x - 15, boat.y + 30));
        game.particles.push(createWake(boat.x + 15, boat.y + 30));
      }

      game.obstacles = game.obstacles.filter(obs => {
        obs.y += game.baseSpeed;

        if (!obs.passed && obs.y > boat.y + 50) {
          obs.passed = true;
          setScore(s => s + 15);
          
          for (let i = 0; i < 8; i++) {
            game.particles.push(createParticle(obs.x, obs.y, '#00ff88'));
          }
        }

        if (obs.type === 'rock') {
          drawRock(ctx, obs.x, obs.y, obs.width, obs.rotation);
        } else if (obs.type === 'buoy') {
          drawBuoy(ctx, obs.x, obs.y);
        } else if (obs.type === 'ship') {
          drawShip(ctx, obs.x, obs.y, obs.rotation);
        }

        if (checkCollision(
          {x: boat.x, y: boat.y, width: boat.width},
          {x: obs.x, y: obs.y, width: obs.width},
          5
        )) {
          if (game.shieldTime > 0) {
            game.shieldTime = 0;
            setShieldActive(false);
            for (let i = 0; i < 30; i++) {
              game.particles.push(createParticle(obs.x, obs.y, colors.shield));
            }
            return false;
          } else {
            setGameState('gameOver');
            if (score > highScore) {
              setHighScore(score);
              localStorage.setItem('waterRacerHighScore', score.toString());
            }
          }
        }

        return obs.y < 750;
      });

      game.bonuses = game.bonuses.filter(bonus => {
        bonus.y += game.baseSpeed;
        bonus.pulse += 0.1;
        bonus.bob += 0.15;

        const bobY = bonus.y + Math.sin(bonus.bob) * 5;

        ctx.save();
        ctx.translate(bonus.x, bobY);
        
        const pulseScale = 1 + Math.sin(bonus.pulse) * 0.15;
        ctx.scale(pulseScale, pulseScale);
        
        const bonusColor = bonus.type === 'nitro' ? colors.nitro :
                           bonus.type === 'shield' ? colors.shield : colors.star;
        
        ctx.shadowBlur = 30;
        ctx.shadowColor = bonusColor;
        ctx.fillStyle = bonusColor;
        
        ctx.beginPath();
        ctx.arc(0, 0, 20, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 22px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        
        if (bonus.type === 'nitro') ctx.fillText('🔥', 0, 0);
        else if (bonus.type === 'shield') ctx.fillText('🛡️', 0, 0);
        else ctx.fillText('⭐', 0, 0);
        
        ctx.restore();

        if (!bonus.collected && checkCollision(
          {x: boat.x, y: boat.y, width: boat.width},
          {x: bonus.x, y: bonus.y, width: 40}
        )) {
          bonus.collected = true;
          
          if (bonus.type === 'nitro') {
            game.nitroTime = 150;
            setNitroActive(true);
          } else if (bonus.type === 'shield') {
            game.shieldTime = 200;
            setShieldActive(true);
          } else {
            setScore(s => s + 100);
          }
          
          for (let i = 0; i < 20; i++) {
            game.particles.push(createParticle(bonus.x, bonus.y, bonusColor));
          }
          
          return false;
        }

        return bonus.y < 750;
      });

      game.particles = game.particles.filter(p => {
        p.x += p.vx;
        p.y += p.vy;
        p.life -= 0.02;
        
        if (p.size < 10) {
          ctx.globalAlpha = p.life * 0.6;
          ctx.fillStyle = colors.foam;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.globalAlpha = p.life;
          ctx.fillStyle = p.color;
          ctx.fillRect(p.x, p.y, p.size, p.size);
        }
        
        ctx.globalAlpha = 1;
        
        return p.life > 0;
      });

      if (game.shieldTime > 0) {
        ctx.save();
        ctx.translate(boat.x, boat.y);
        ctx.strokeStyle = colors.shield;
        ctx.lineWidth = 4;
        ctx.shadowBlur = 25;
        ctx.shadowColor = colors.shield;
        
        const shieldPulse = Math.sin(Date.now() / 100) * 4;
        ctx.beginPath();
        ctx.arc(0, 0, 40 + shieldPulse, 0, Math.PI * 2);
        ctx.stroke();
        
        ctx.restore();
        ctx.shadowBlur = 0;
      }

      const boatColor = game.nitroTime > 0 ? '#ff3300' : colors.boat;
      drawBoat(ctx, boat.x, boat.y, boat.rotation, boatColor);

      animationId = requestAnimationFrame(gameLoop);
    };

    gameLoop();

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      cancelAnimationFrame(animationId);
    };
  }, [gameState, score, highScore]);

  const startGame = () => {
    setGameState('playing');
    setScore(0);
    setSpeed(0);
    setNitroActive(false);
    setShieldActive(false);
    gameRef.current = {
      boat: {
        x: 250,
        y: 550,
        width: 45,
        height: 70,
        velocityX: 0,
        velocityY: 0,
        speed: 0,
        rotation: 0,
        drift: 0
      },
      keys: {},
      obstacles: [],
      bonuses: [],
      particles: [],
      waveOffset: 0,
      baseSpeed: 0,
      distance: 0,
      lastObstacleTime: Date.now(),
      lastBonusTime: Date.now(),
      nitroTime: 0,
      shieldTime: 0
    };
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-2 sm:p-4" style={{
      background: 'linear-gradient(135deg, #001a33 0%, #003d5c 50%, #006994 100%)',
      fontFamily: "'Orbitron', monospace"
    }}>
      <link href="https://fonts.googleapis.com/css2?family=Orbitron:wght:400;700;900&display=swap" rel="stylesheet" />
      
      <div className="relative w-full max-w-[500px]">
        <div className="absolute inset-0 bg-blue-500/20 blur-3xl rounded-lg"></div>
        
        <canvas
          ref={canvasRef}
          width={500}
          height={700}
          className="relative border-4 border-cyan-400 rounded-lg shadow-2xl w-full"
          style={{
            boxShadow: '0 0 60px rgba(0, 200, 255, 0.5), 0 0 100px rgba(0, 150, 200, 0.3)',
            maxHeight: '85vh',
            objectFit: 'contain',
            touchAction: 'none'
          }}
        />

        {gameState === 'playing' && (
          <>
            <div className="absolute top-4 sm:top-8 left-0 right-0 flex justify-around px-4 sm:px-12 text-white">
              <div className="text-center">
                <div className="text-cyan-300 text-xs sm:text-sm uppercase tracking-widest mb-1">Score</div>
                <div className="text-2xl sm:text-4xl font-bold" style={{
                  textShadow: '0 0 20px rgba(0, 255, 255, 0.8)'
                }}>{score}</div>
              </div>
              <div className="text-center">
                <div className="text-yellow-300 text-xs sm:text-sm uppercase tracking-widest mb-1">Vitesse</div>
                <div className="text-2xl sm:text-4xl font-bold" style={{
                  textShadow: '0 0 20px rgba(255, 215, 0, 0.8)'
                }}>{speed}</div>
              </div>
              <div className="text-center">
                <div className="text-blue-300 text-xs sm:text-sm uppercase tracking-widest mb-1">Record</div>
                <div className="text-2xl sm:text-4xl font-bold" style={{
                  textShadow: '0 0 20px rgba(100, 200, 255, 0.8)'
                }}>{highScore}</div>
              </div>
            </div>

            <div className="absolute top-20 sm:top-32 left-2 sm:left-8 space-y-2">
              {nitroActive && (
                <div className="flex items-center gap-1 sm:gap-2 bg-orange-500/30 px-2 sm:px-3 py-1 sm:py-2 rounded-lg backdrop-blur-sm border-2 border-orange-500">
                  <Flame className="text-orange-400" size={16} />
                  <span className="text-white font-bold uppercase text-xs sm:text-sm">Turbo</span>
                </div>
              )}
              {shieldActive && (
                <div className="flex items-center gap-1 sm:gap-2 bg-green-500/30 px-2 sm:px-3 py-1 sm:py-2 rounded-lg backdrop-blur-sm border-2 border-green-500">
                  <Shield className="text-green-400" size={16} />
                  <span className="text-white font-bold uppercase text-xs sm:text-sm">Bouclier</span>
                </div>
              )}
            </div>

            {isMobile && (
              <div className="absolute bottom-8 left-0 right-0 flex justify-between px-8">
                <div className="relative w-32 h-32">
                  <button
                    onTouchStart={() => touchControls.current.left = true}
                    onTouchEnd={() => touchControls.current.left = false}
                    className="absolute left-0 top-1/2 -translate-y-1/2 w-12 h-12 bg-cyan-500/40 backdrop-blur-sm border-2 border-cyan-400 rounded-lg active:bg-cyan-500/60 flex items-center justify-center"
                  >
                    <span className="text-white text-2xl">←</span>
                  </button>
                  
                  <button
                    onTouchStart={() => touchControls.current.right = true}
                    onTouchEnd={() => touchControls.current.right = false}
                    className="absolute right-0 top-1/2 -translate-y-1/2 w-12 h-12 bg-cyan-500/40 backdrop-blur-sm border-2 border-cyan-400 rounded-lg active:bg-cyan-500/60 flex items-center justify-center"
                  >
                    <span className="text-white text-2xl">→</span>
                  </button>
                </div>

                <div className="flex flex-col gap-3">
                  <button
                    onTouchStart={() => touchControls.current.up = true}
                    onTouchEnd={() => touchControls.current.up = false}
                    className="w-16 h-16 bg-green-500/40 backdrop-blur-sm border-2 border-green-400 rounded-full active:bg-green-500/60 flex items-center justify-center"
                  >
                    <span className="text-white text-3xl">↑</span>
                  </button>
                  
                  <button
                    onTouchStart={() => touchControls.current.down = true}
                    onTouchEnd={() => touchControls.current.down = false}
                    className="w-16 h-16 bg-red-500/40 backdrop-blur-sm border-2 border-red-400 rounded-full active:bg-red-500/60 flex items-center justify-center"
                  >
                    <span className="text-white text-3xl">↓</span>
                  </button>
                </div>
              </div>
            )}
          </>
        )}

        {gameState === 'menu' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 backdrop-blur-sm rounded-lg">
            <div className="text-center space-y-4 sm:space-y-8 px-4 sm:px-8">
              <div>
                <h1 className="text-5xl sm:text-7xl font-black mb-4 tracking-wider" style={{
                  background: 'linear-gradient(135deg, #00d4ff 0%, #0088ff 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  filter: 'drop-shadow(0 0 30px rgba(0, 200, 255, 0.7))'
                }}>
                  WATER<br/>RACER
                </h1>
                <div className="flex items-center justify-center gap-2 text-cyan-400">
                  <Anchor size={16} className="sm:w-5 sm:h-5" />
                  <span className="text-base sm:text-xl uppercase tracking-widest">Ocean Drift</span>
                  <Anchor size={16} className="sm:w-5 sm:h-5" />
                </div>
              </div>

              <div className="text-white/90 text-sm sm:text-lg space-y-2 sm:space-y-3">
                <div className="text-cyan-300 font-bold mb-2 sm:mb-4">
                  {isMobile ? 'Utilise les boutons tactiles !' : 'Contrôles complets !'}
                </div>
                {!isMobile && (
                  <>
                    <div className="flex items-center justify-center gap-3">
                      <kbd className="px-2 sm:px-3 py-1 bg-cyan-500/20 border-2 border-cyan-400 rounded text-cyan-300 text-xs sm:text-base">↑</kbd>
                      <span>Accélérer</span>
                    </div>
                    <div className="flex items-center justify-center gap-3">
                      <kbd className="px-2 sm:px-3 py-1 bg-cyan-500/20 border-2 border-cyan-400 rounded text-cyan-300 text-xs sm:text-base">↓</kbd>
                      <span>Freiner / Reculer</span>
                    </div>
                    <div className="flex items-center justify-center gap-3">
                      <kbd className="px-2 sm:px-3 py-1 bg-cyan-500/20 border-2 border-cyan-400 rounded text-cyan-300 text-xs sm:text-base">← →</kbd>
                      <span>Tourner et drifter</span>
                    </div>
                  </>
                )}
              </div>

              <div className="text-center space-y-2">
                <div className="text-yellow-400 uppercase tracking-wider text-xs sm:text-sm font-bold">Obstacles</div>
                <div className="flex justify-center gap-2 sm:gap-4 text-xs sm:text-sm text-white/80">
                  <div>🪨 Rochers</div>
                  <div>🔴 Bouées</div>
                  <div>🚢 Navires</div>
                </div>
              </div>

              <div className="text-center space-y-2">
                <div className="text-yellow-400 uppercase tracking-wider text-xs sm:text-sm font-bold">Bonus</div>
                <div className="flex justify-center gap-3 sm:gap-4 text-xl sm:text-2xl">
                  <div title="Turbo">🔥</div>
                  <div title="Bouclier">🛡️</div>
                  <div title="Étoile">⭐</div>
                </div>
              </div>

              {highScore > 0 && (
                <div className="flex items-center justify-center gap-2 text-cyan-400">
                  <Trophy size={20} className="sm:w-6 sm:h-6" />
                  <span className="text-xl sm:text-2xl font-bold">Meilleur: {highScore}</span>
                </div>
              )}

              <button
                onClick={startGame}
                className="px-8 sm:px-12 py-3 sm:py-4 text-xl sm:text-2xl font-bold uppercase tracking-wider bg-gradient-to-r from-cyan-500 to-blue-500 text-white rounded-lg transition-all duration-300 hover:scale-110 hover:shadow-2xl active:scale-95"
                style={{
                  boxShadow: '0 0 30px rgba(0, 200, 255, 0.5), 0 0 60px rgba(0, 150, 255, 0.3)'
                }}
              >
                Naviguer
              </button>
            </div>
          </div>
        )}

        {gameState === 'gameOver' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/90 backdrop-blur-sm rounded-lg">
            <div className="text-center space-y-4 sm:space-y-8 px-4 sm:px-8">
              <h2 className="text-4xl sm:text-6xl font-black text-red-500 mb-4" style={{
                textShadow: '0 0 40px rgba(255, 0, 0, 0.8)',
                animation: 'pulse 2s ease-in-out infinite'
              }}>
                NAUFRAGE!
              </h2>

              <div className="space-y-4">
                <div className="text-white">
                  <div className="text-cyan-300 text-base sm:text-xl uppercase tracking-widest mb-2">Score final</div>
                  <div className="text-4xl sm:text-6xl font-bold" style={{
                    textShadow: '0 0 20px rgba(0, 255, 255, 0.8)'
                  }}>{score}</div>
                </div>

                {score >= highScore && score > 0 && (
                  <div className="text-yellow-400 text-xl sm:text-2xl font-bold animate-bounce">
                    🏆 NOUVEAU RECORD ! 🏆
                  </div>
                )}
              </div>

              <button
                onClick={startGame}
                className="flex items-center gap-3 px-8 sm:px-10 py-3 sm:py-4 text-lg sm:text-xl font-bold uppercase tracking-wider bg-gradient-to-r from-cyan-500 to-blue-500 text-white rounded-lg transition-all duration-300 hover:scale-110 hover:shadow-2xl mx-auto active:scale-95"
                style={{
                  boxShadow: '0 0 30px rgba(0, 200, 255, 0.5), 0 0 60px rgba(0, 150, 255, 0.3)'
                }}
              >
                <RotateCcw size={20} className="sm:w-6 sm:h-6" />
                Rejouer
              </button>
            </div>
          </div>
        )}
      </div>

      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.7; }
        }
      `}</style>
    </div>
  );
};

export default WaterRacer;
