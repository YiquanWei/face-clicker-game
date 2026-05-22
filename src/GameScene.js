class GameScene extends Phaser.Scene {
    constructor() {
        super('GameScene');
    }

    preload() {
        const colors = ['red', 'blue', 'green', 'yellow', 'purple', 'pink'];
        const shapes = ['circle', 'rhombus', 'square'];
        for (const color of colors) {
            for (const shape of shapes) {
                this.load.image(`${color}_body_${shape}`, `assets/${color}_body_${shape}.png`);
            }
        }
        this.load.image('smile_face', 'assets/face_smile_open_eye.png');
        this.load.image('frown_face', 'assets/face_frown_open_eye.png');
        this.load.image('grimace_face', 'assets/face_grimace_open_eye.png');
    }

    create() {
        this.GAME_DURATION = 60;
        this.SPAWN_INTERVAL_INITIAL = 1200;
        this.SPAWN_INTERVAL_MIN = 400;
        this.SPEED_INITIAL = 80;
        this.SPEED_MAX = 260;
        this.MAX_FACES = 18;
        this.SCORE_CORRECT = 10;
        this.SCORE_WRONG = -5;

        this.score = 0;
        this.timeLeft = this.GAME_DURATION;
        this.gameOver = false;
        this.faces = [];
        this.elapsed = 0;
        this.spawnTimer = 0;
        this.currentSpawnInterval = this.SPAWN_INTERVAL_INITIAL;
        this.currentSpeed = this.SPEED_INITIAL;

        this.scoreText = this.add.text(16, 16, 'Score: 0', {
            fontSize: '24px',
            fontFamily: 'Arial',
            color: '#222222'
        });

        this.timerText = this.add.text(784, 16, 'Time: 60', {
            fontSize: '24px',
            fontFamily: 'Arial',
            color: '#222222'
        }).setOrigin(1, 0);

        this.timerEvent = this.time.addEvent({
            delay: 1000,
            callback: this.tickTimer,
            callbackScope: this,
            loop: true
        });

        this.spawnFace();
    }

    update(_time, delta) {
        if (this.gameOver) return;

        const progress = 1 - (this.timeLeft / this.GAME_DURATION);
        this.currentSpawnInterval = this.SPAWN_INTERVAL_INITIAL -
            (this.SPAWN_INTERVAL_INITIAL - this.SPAWN_INTERVAL_MIN) * progress;
        this.currentSpeed = this.SPEED_INITIAL +
            (this.SPEED_MAX - this.SPEED_INITIAL) * progress;

        this.spawnTimer += delta;
        if (this.spawnTimer >= this.currentSpawnInterval && this.faces.length < this.MAX_FACES) {
            this.spawnFace();
            this.spawnTimer = 0;
        }

        const bounds = 40;
        for (const f of this.faces) {
            f.container.x += f.vx * (delta / 1000);
            f.container.y += f.vy * (delta / 1000);

            if (f.container.x < bounds || f.container.x > 800 - bounds) {
                f.vx *= -1;
                f.container.x = Phaser.Math.Clamp(f.container.x, bounds, 800 - bounds);
            }
            if (f.container.y < bounds + 30 || f.container.y > 600 - bounds) {
                f.vy *= -1;
                f.container.y = Phaser.Math.Clamp(f.container.y, bounds + 30, 600 - bounds);
            }
        }
    }

    spawnFace() {
        const colors = ['red', 'blue', 'green', 'yellow', 'purple', 'pink'];
        const shapes = ['circle', 'rhombus', 'square'];
        const expressions = ['smile', 'frown', 'grimace'];

        const color = Phaser.Utils.Array.GetRandom(colors);
        const shape = Phaser.Utils.Array.GetRandom(shapes);
        const expression = Phaser.Utils.Array.GetRandom(expressions);

        const x = Phaser.Math.Between(80, 720);
        const y = Phaser.Math.Between(80, 540);
        const speed = this.currentSpeed;
        const angle = Phaser.Math.FloatBetween(0, Math.PI * 2);
        const vx = Math.cos(angle) * speed;
        const vy = Math.sin(angle) * speed;

        const container = this.add.container(x, y);

        const body = this.add.image(0, 0, `${color}_body_${shape}`);
        body.setScale(0.45);
        container.add(body);

        const faceKey = expression === 'smile' ? 'smile_face'
            : expression === 'frown' ? 'frown_face' : 'grimace_face';
        const face = this.add.image(0, 0, faceKey);
        face.setScale(0.45);
        container.add(face);

        container.setSize(body.displayWidth, body.displayHeight);
        container.setInteractive();

        const faceObj = {
            container,
            body,
            face,
            vx,
            vy,
            color,
            expression
        };
        this.faces.push(faceObj);

        container.on('pointerdown', () => this.onFaceClicked(faceObj));
    }

    onFaceClicked(faceObj) {
        if (this.gameOver) return;

        const isCorrect = faceObj.color === 'pink' && faceObj.expression === 'smile';
        const delta = isCorrect ? this.SCORE_CORRECT : this.SCORE_WRONG;
        this.score += delta;
        if (this.score < 0) this.score = 0;
        this.scoreText.setText('Score: ' + this.score);

        const popColor = isCorrect ? 0x00cc44 : 0xff2222;
        const popText = isCorrect ? '+' + this.SCORE_CORRECT : this.SCORE_WRONG;
        this.showPop(faceObj.container.x, faceObj.container.y, popText, popColor);

        this.removeFace(faceObj);
    }

    showPop(x, y, text, color) {
        const pop = this.add.text(x, y, text, {
            fontSize: '28px',
            fontFamily: 'Arial',
            fontStyle: 'bold',
            color: Phaser.Display.Color.IntegerToColor(color).rgba
        }).setOrigin(0.5);

        this.tweens.add({
            targets: pop,
            y: y - 60,
            alpha: 0,
            duration: 700,
            ease: 'Power2',
            onComplete: () => pop.destroy()
        });
    }

    removeFace(faceObj) {
        Phaser.Utils.Array.Remove(this.faces, faceObj);
        faceObj.container.destroy();
    }

    tickTimer() {
        if (this.gameOver) return;
        this.timeLeft--;
        this.timerText.setText('Time: ' + this.timeLeft);
        if (this.timeLeft <= 10) {
            this.timerText.setColor('#cc0000');
        }
        if (this.timeLeft <= 0) {
            this.endGame();
        }
    }

    endGame() {
        this.gameOver = true;
        this.timerEvent.remove(false);

        for (const f of this.faces) {
            f.container.destroy();
        }
        this.faces = [];

        this.scoreText.destroy();
        this.timerText.destroy();

        const overlay = this.add.rectangle(400, 300, 800, 600, 0x000000, 0.6);

        this.add.text(400, 220, 'GAME OVER', {
            fontSize: '52px',
            fontFamily: 'Arial',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5);

        this.add.text(400, 290, 'Final Score: ' + this.score, {
            fontSize: '32px',
            fontFamily: 'Arial',
            color: '#ffdd44'
        }).setOrigin(0.5);

        const restartBtn = this.add.text(400, 370, '[ Play Again ]', {
            fontSize: '28px',
            fontFamily: 'Arial',
            color: '#ffffff',
            backgroundColor: '#338833',
            padding: { x: 20, y: 10 }
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });

        restartBtn.on('pointerover', () => restartBtn.setBackgroundColor('#55bb55'));
        restartBtn.on('pointerout', () => restartBtn.setBackgroundColor('#338833'));
        restartBtn.on('pointerdown', () => this.scene.restart());
    }
}
