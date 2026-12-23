<script setup>
import { onMounted, onBeforeUnmount, ref } from 'vue';
import Phaser from 'phaser';
import OfficeScene from '../game/OfficeScene.js';

const emit = defineEmits([
  'canvi-zona',
  'a-prop-monitor',
  'preparat',
  'moviment-local',
  'proximitat-canviada',
  'volum-sala'
]);
const contenedor = ref(null);
let juego;

onMounted(() => {
  const escena = new OfficeScene();

  escena.onCanviZona = zona => emit('canvi-zona', zona);
  escena.onAPropMonitor = monitor => emit('a-prop-monitor', monitor);

  juego = new Phaser.Game({
    type: Phaser.AUTO,
    width: 640,
    height: 480,
    parent: contenedor.value,
    backgroundColor: '#1e293b',
    physics: {
      default: 'arcade',
      arcade: {
        debug: false,
        gravity: { y: 0 }
      }
    },
    callbacks: {
      preBoot(g) {
        g.events.on('preparat', pos => emit('preparat', pos));
        g.events.on('jugador-mogut-local', pos => emit('moviment-local', pos));
        g.events.on('proximitat-canviada', ids => emit('proximitat-canviada', ids));
        g.events.on('volum-sala', volum => emit('volum-sala', volum));
      }
    },
    scene: [escena]
  });
});

function enviarJugadors(tots) {
  juego?.events.emit('xarxa:jugadors', tots);
}

function actualitzarPerfil(perfil) {
  juego?.events.emit('perfil:local', perfil);
}

function bloquejarControls(estat) {
  const escena = juego?.scene.getScene('OfficeScene');
  if (escena) escena.bloquejarControls(estat);
}

defineExpose({ bloquejarControls, enviarJugadors, actualitzarPerfil });

onBeforeUnmount(() => {
  if (juego) juego.destroy(true);
});
</script>

<template>
  <div ref="contenedor"></div>
</template>
