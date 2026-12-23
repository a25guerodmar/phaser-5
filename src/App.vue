<script setup>
import { ref, onBeforeUnmount, watch } from 'vue';
import PhaserCanvas from './components/PhaserCanvas.vue';
import { useRealtime } from './composables/useRealtime.js';

const zonaActiva = ref(null);
const monitorProper = ref(null);
const segonsSala = ref(0);
const modalObert = ref(false);
const refCanvas = ref(null);
const videoRef = ref(null);
const audioActivat = ref(false);

const elMeuNom = ref('Alumne');
const elMeuColor = ref('#10b981');
const idsPropers = ref([]);
const volumSala = ref(0);

const {
  estatXarxa,
  usuarisRemots,
  connectar,
  enviarMoviment,
  enviarPerfil,
  desconnectar
} = useRealtime();

let intervalSala = null;

watch(usuarisRemots, (tots) => {
  refCanvas.value?.enviarJugadors(tots);
});

watch([volumSala, modalObert], ([volum]) => {
  if (videoRef.value) videoRef.value.volume = volum / 100;
}, { flush: 'post' });

function aplicarPerfil() {
  const perfil = {
    nom: elMeuNom.value.trim() || 'Convidat',
    color: elMeuColor.value
  };
  refCanvas.value?.actualitzarPerfil(perfil);
  enviarPerfil(perfil);
}

function iniciarConnexio(posicio) {
  aplicarPerfil();
  connectar({
    nom: elMeuNom.value.trim() || 'Convidat',
    color: elMeuColor.value
  }, posicio);
}

function canviZona(zona) {
  zonaActiva.value = zona;

  if (intervalSala) {
    clearInterval(intervalSala);
    intervalSala = null;
  }

  segonsSala.value = 0;

  if (zona) {
    intervalSala = setInterval(() => {
      segonsSala.value++;
    }, 1000);
  }

  if (!zona) {
    modalObert.value = false;
    audioActivat.value = false;
    refCanvas.value?.bloquejarControls(false);
  }
}

function canviMonitor(monitor) {
  monitorProper.value = monitor;
}

function formatTemps(segons) {
  const minuts = Math.floor(segons / 60);
  const restants = segons % 60;
  return `${minuts}:${restants.toString().padStart(2, '0')}`;
}

function assignarVideo(element) {
  videoRef.value = element;
  if (element) {
    element.volume = volumSala.value / 100;
    element.muted = !audioActivat.value;
  }
}

function activarSo() {
  audioActivat.value = !audioActivat.value;
  if (videoRef.value) {
    videoRef.value.muted = !audioActivat.value;
    videoRef.value.volume = volumSala.value / 100;
    if (audioActivat.value) {
      videoRef.value.play().catch(() => {});
    }
  }
}

function gestionarClickMonitor(event) {
  if (event.target !== event.currentTarget) return;
  if (modalObert.value) {
    tancarModalGran();
  } else {
    obrirModalGran();
  }
}

function obrirModalGran() {
  modalObert.value = true;
  refCanvas.value?.bloquejarControls(true);
}

function tancarModalGran() {
  modalObert.value = false;
  refCanvas.value?.bloquejarControls(false);
}

onBeforeUnmount(() => {
  if (intervalSala) clearInterval(intervalSala);
  desconnectar();
});
</script>

<template>
  <main class="app">
    <PhaserCanvas
      ref="refCanvas"
      @canvi-zona="canviZona"
      @a-prop-monitor="canviMonitor"
      @preparat="iniciarConnexio"
      @moviment-local="enviarMoviment"
      @proximitat-canviada="idsPropers = $event"
      @volum-sala="volumSala = $event"
    />

    <aside class="panell">
      <section class="multijugador">
        <h3>El meu perfil</h3>
        <p role="status">Xarxa: {{ estatXarxa }}</p>
        <fieldset
          @focusin="refCanvas?.bloquejarControls(true)"
          @focusout="refCanvas?.bloquejarControls(false)"
        >
          <label>Nom
            <input v-model="elMeuNom" maxlength="24" @change="aplicarPerfil" />
          </label>
          <label>Color
            <input v-model="elMeuColor" type="color" @input="aplicarPerfil" />
          </label>
        </fieldset>
      </section>

      <section class="multijugador radar">
        <h3>Companys ({{ Object.keys(usuarisRemots).length }})</h3>
        <p v-if="!Object.keys(usuarisRemots).length">Encara no hi ha companys.</p>
        <ul>
          <li v-for="u in usuarisRemots" :key="u.id">
            <span class="led" :class="{ proper: idsPropers.includes(u.id) }"></span>
            <span class="tint" :style="{ backgroundColor: u.color }"></span>
            {{ u.nom }}:
            {{ idsPropers.includes(u.id) ? 'A prop' : 'Lluny' }}
          </li>
        </ul>
      </section>

      <h3>Estat de Proximitat</h3>

      <div v-if="zonaActiva" class="zona-activa">
        <strong>Dins de: {{ zonaActiva.nom }}</strong>
        <p>Temps dins de la sala: {{ formatTemps(segonsSala) }}</p>
        <div
          class="monitor-mini"
          :class="{ 'monitor-ampliat': modalObert }"
          @click="gestionarClickMonitor"
        >
          <div class="monitor-contenidor">
            <div class="monitor-capcalera">
              <p>📡 {{ zonaActiva.nom }} · {{ modalObert ? 'Vista ampliada' : 'Clica per ampliar' }}</p>
              <button v-if="modalObert" class="boto-tancar" @click.stop="tancarModalGran">Tancar [X]</button>
            </div>
            <video
              :ref="assignarVideo"
              :src="zonaActiva.streamUrl"
              :muted="!audioActivat"
              autoplay
              loop
              playsinline
              controls
            ></video>
            <div class="controls-video">
              <button @click.stop="activarSo">
                {{ audioActivat ? 'Silenciar' : 'Activar so' }}
              </button>
              <span>Volum de sala: {{ volumSala }}%</span>
            </div>
          </div>
        </div>
      </div>

      <div v-else class="zona-inactiva">
        <strong>Passadís / Zona comuna</strong>
        <p>Sense conversa activa</p>
      </div>

      <div v-if="monitorProper" class="monitor-proper">
        <strong>A prop de: {{ monitorProper.titol }}</strong>
      </div>

      <p class="controls">
        Controls: WASD o Fletxes per moure George.<br>
        Shift: Sprint.
      </p>
    </aside>

  </main>
</template>
