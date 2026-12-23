import * as Phaser from 'phaser';
import { Multiplayer } from './Multiplayer.js';


export default class OfficeScene extends Phaser.Scene {
  constructor() {
    super('OfficeScene');

    this.zonaActual = null;
    this.monitorActual = null;
    this.direccionActual = 'down';
    this.frameQuieto = 0;
    this.framesQuietes = { down: 0, left: 4, right: 8, up: 12 };
  }

  preload() {
    this.load.tilemapTiledJSON('mapa', '/assets/maps/oficina.json');

    this.load.image(
      'pixel_office',
      '/assets/tilesets/pixel_office.png'
    );

    this.load.spritesheet(
      'george',
      '/assets/sprites/george.png',
      {
        frameWidth: 48,
        frameHeight: 48
      }
    );
  }

  create() {
    const mapa = this.make.tilemap({ key: 'mapa' });

    const tileset = mapa.addTilesetImage(
      'pixel_office_tiles',
      'pixel_office'
    );

    const terra = mapa.createLayer('Terra', tileset, 0, 0);
    const parets = mapa.createLayer('Parets', tileset, 0, 0);

    if (parets) {
      parets.setCollisionByProperty({ collides: true });
    }

    const objectes = mapa.getObjectLayer('Objectes');

    const obtenirPropietat = (obj, nom) => {
      return obj.properties?.find(p => p.name === nom)?.value;
    };

    const spawn = objectes.objects.find(obj => {
      return obtenirPropietat(obj, 'tipus') === 'spawn';
    });

    const xInicial = spawn ? spawn.x : 80;
    const yInicial = spawn ? spawn.y : 80;

    this.jugador = this.physics.add.sprite(
      xInicial,
      yInicial,
      'george',
      0
    );

    this.jugador.setCollideWorldBounds(true);
    this.jugador.setDepth(10);

    this.jugador.body.setSize(16, 12);
    this.jugador.body.setOffset(16, 32);

    if (parets) {
      this.physics.add.collider(this.jugador, parets);
    }

    this.cursors = this.input.keyboard.createCursorKeys();

    this.teclas = this.input.keyboard.addKeys({
      W: 'W',
      A: 'A',
      S: 'S',
      D: 'D',
      SHIFT: 'SHIFT'
    });

    this.crearAnimaciones();

    this.etiqueta = this.add.text(this.jugador.x, this.jugador.y - 30, 'Alumne · tu', {
      fontSize: '11px',
      color: '#ffffff',
      backgroundColor: '#334155'
    }).setOrigin(0.5).setDepth(22);

    this.multijugador = new Multiplayer(this);
    this.events.once('shutdown', () => this.multijugador.destroy());

    this.zones = [];
    this.monitors = [];


    objectes.objects.forEach(obj => {
      const tipus = obtenirPropietat(obj, 'tipus');

      const nomSala =
        obtenirPropietat(obj, 'nomSala') || 'Sala';

     const titol =
        obtenirPropietat(obj, 'nomMonitor') ||
        obj.name ||
        'Monitor';

      if (tipus === 'zona') {
        const rect = new Phaser.Geom.Rectangle(
          obj.x,
          obj.y,
          obj.width,
          obj.height
        );

        this.zones.push({
          nom: nomSala,
          streamUrl: obtenirPropietat(obj, 'streamUrl') || null,
          rect: rect
        });

        this.add.rectangle(
          obj.x + obj.width / 2,
          obj.y + obj.height / 2,
          obj.width,
          obj.height,
          0x10b981,
          0.18
        ).setStrokeStyle(1.5, 0x10b981);

        this.add.text(
          obj.x + obj.width / 2,
          obj.y + 12,
          nomSala,
          {
            fontSize: '11px',
            color: '#a7f3d0'
          }
        ).setOrigin(0.5);
      }

      if (tipus === 'monitor') {
        this.monitors.push({
          titol: titol,
          x: obj.x + (obj.width || 0) / 2,
          y: obj.y + (obj.height || 0) / 2
        });
      }
    });

    this.zonaActual = null;
    this.monitorActual = null;

    if (this.onCanviZona) {
      this.onCanviZona(null);
    }

    if (this.onAPropMonitor) {
      this.onAPropMonitor(null);
    }

    this.cameras.main.setBounds(
      0,
      0,
      mapa.widthInPixels,
      mapa.heightInPixels
    );

    this.game.events.emit('preparat', {
      x: this.jugador.x,
      y: this.jugador.y,
      direccio: this.direccionActual,
      movent: false
    });

    this.cameras.main.startFollow(
      this.jugador,
      true,
      0.08,
      0.08
    );
  }

  crearAnimaciones() {
    this.anims.create({
      key: 'down',
      frames: this.anims.generateFrameNumbers(
        'george',
        { start: 0, end: 3 }
      ),
      frameRate: 8,
      repeat: -1
    });

    this.anims.create({
      key: 'left',
      frames: this.anims.generateFrameNumbers(
        'george',
        { start: 4, end: 7 }
      ),
      frameRate: 8,
      repeat: -1
    });

    this.anims.create({
      key: 'right',
      frames: this.anims.generateFrameNumbers(
        'george',
        { start: 8, end: 11 }
      ),
      frameRate: 8,
      repeat: -1
    });

    this.anims.create({
      key: 'up',
      frames: this.anims.generateFrameNumbers(
        'george',
        { start: 12, end: 15 }
      ),
      frameRate: 8,
      repeat: -1
    });
  }

  update() {
    if (this.multijugador) this.multijugador.actualitzar();
    const sprint = this.teclas.SHIFT.isDown;

    const velocidad = sprint ? 260 : 160;

    this.jugador.anims.timeScale = sprint ? 1.6 : 1;

    let vx = 0;
    let vy = 0;

    if (this.cursors.left.isDown || this.teclas.A.isDown) {
      vx = -velocidad;
    } else if (this.cursors.right.isDown || this.teclas.D.isDown) {
      vx = velocidad;
    }

    if (this.cursors.up.isDown || this.teclas.W.isDown) {
      vy = -velocidad;
    } else if (this.cursors.down.isDown || this.teclas.S.isDown) {
      vy = velocidad;
    }

    this.jugador.setVelocity(vx, vy);

    if (vx !== 0 && vy !== 0) {
      this.jugador.body.velocity.normalize().scale(velocidad);
    }

    if (vx < 0) {
      this.direccionActual = 'left';
      this.frameQuieto = 4;
      this.jugador.anims.play('left', true);
    } else if (vx > 0) {
      this.direccionActual = 'right';
      this.frameQuieto = 8;
      this.jugador.anims.play('right', true);
    } else if (vy < 0) {
      this.direccionActual = 'up';
      this.frameQuieto = 12;
      this.jugador.anims.play('up', true);
    } else if (vy > 0) {
      this.direccionActual = 'down';
      this.frameQuieto = 0;
    this.framesQuietes = { down: 0, left: 4, right: 8, up: 12 };
      this.jugador.anims.play('down', true);
    } else {
      this.jugador.anims.stop();
      this.jugador.setFrame(this.frameQuieto);
    }

    this.etiqueta.setPosition(this.jugador.x, this.jugador.y - 30);
    this.comprovarZones();
    this.comprovarProximitatMonitor();
  }

  bloquejarControls(bloquejat) {
    this.input.keyboard.enabled = !bloquejat;
    if (bloquejat && this.jugador) {
      this.jugador.setVelocity(0, 0);
      this.jugador.anims.stop();
    }
  }

  comprovarZones() {
    const peuY = this.jugador.y + 14;

    const trobada = this.zones.find(zona => {
      return Phaser.Geom.Rectangle.Contains(
        zona.rect,
        this.jugador.x,
        peuY
      );
    }) || null;

    const nomActual = trobada ? trobada.nom : null;
    const nomAnterior = this.zonaActual
      ? this.zonaActual.nom
      : null;

    if (nomActual !== nomAnterior) {
      this.zonaActual = trobada;

      if (this.onCanviZona) {
        this.onCanviZona(
          trobada ? { nom: trobada.nom, streamUrl: trobada.streamUrl, rect: trobada.rect } : null
        );
      }
    }
  }

  comprovarProximitatMonitor() {
    let monitorProper = null;
    let distanciaMinima = 40;

    this.monitors.forEach(mon => {
        const distancia = Phaser.Math.Distance.Between(
        this.jugador.x,
        this.jugador.y + 14,
        mon.x,
        mon.y
        );

        if (distancia < distanciaMinima) {
        distanciaMinima = distancia;
        monitorProper = mon;
        }
    });

    const titolActual = monitorProper
        ? monitorProper.titol
        : null;

    const titolAnterior = this.monitorActual
        ? this.monitorActual.titol
        : null;

    if (titolActual !== titolAnterior) {
        this.monitorActual = monitorProper;

        console.log('Monitor detectat:', monitorProper);

        if (this.onAPropMonitor) {
        this.onAPropMonitor(
            monitorProper ? { titol: monitorProper.titol } : null
        );
        }
    }
    }
}
