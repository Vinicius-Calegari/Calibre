// O tique-taque é sintetizado na hora, sem arquivo de áudio.
export function criarSom() {
  let audio: AudioContext | null = null;
  let ruido: AudioBuffer;
  return {
    get ligado() {
      return audio?.state === 'running';
    },
    async alternar() {
      if (!audio) {
        audio = new AudioContext();
        ruido = audio.createBuffer(1, Math.floor(audio.sampleRate * 0.03), audio.sampleRate);
        const dados = ruido.getChannelData(0);
        for (let i = 0; i < dados.length; i++) dados[i] = (Math.random() * 2 - 1) * Math.exp(-i / (audio.sampleRate * 0.003));
        return true;
      }
      if (audio.state === 'running') {
        await audio.suspend();
        return false;
      }
      await audio.resume();
      return true;
    },
    bater(par: boolean) {
      if (audio?.state !== 'running') return;
      const fonte = audio.createBufferSource();
      fonte.buffer = ruido;
      const filtro = audio.createBiquadFilter();
      filtro.type = 'bandpass';
      filtro.frequency.value = par ? 4200 : 3100;
      filtro.Q.value = 6;
      const volume = audio.createGain();
      volume.gain.value = 0.55;
      fonte.connect(filtro).connect(volume).connect(audio.destination);
      fonte.start();
    },
    fechar() {
      void audio?.close();
      audio = null;
    },
  };
}
