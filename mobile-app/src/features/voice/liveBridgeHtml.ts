/** Bundled transport only: no remote scripts, app data or credentials embedded in this HTML. */
export const LIVE_BRIDGE_HTML = `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src https://api.openai.com; media-src blob: mediastream:;">
<style>html,body{margin:0;background:transparent;font-family:system-ui}button{box-sizing:border-box;width:100%;min-height:54px;border:0;border-radius:18px;background:#365a43;color:white;font:600 17px system-ui;padding:12px}button:disabled{background:#dfe7d6;color:#34513f}</style></head><body>
<button id="start" type="button">Start voice chat</button><audio id="speaker" autoplay playsinline></audio>
<script>
(() => {
  const button = document.getElementById('start'), audio = document.getElementById('speaker');
  let generation = 0, stream, pc, dc, request, deadline, lost, muted = false;
  const post = (type, payload, callId = generation) => {
    const value = JSON.stringify({ channel: 'benchmark-voice', type, payload, callId });
    if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(value);
    else window.parent.postMessage(value, '*');
  };
  function close() {
    generation++; clearTimeout(deadline); clearTimeout(lost);
    if (request) request.abort(); request = null;
    if (stream) stream.getTracks().forEach(t => t.stop()); stream = null;
    if (dc) dc.close(); dc = null;
    if (pc) { pc.onconnectionstatechange = null; pc.close(); } pc = null;
    audio.pause(); audio.srcObject = null;
    button.disabled = false; button.textContent = 'Start voice chat'; muted = false;
  }
  function error(message) { const id = generation; close(); post('error', message, id); }
  async function start() {
    if (button.disabled) return;
    close(); const id = generation;
    button.disabled = true; button.textContent = 'Connecting microphone…'; post('starting');
    deadline = setTimeout(() => { if (id === generation) error('Microphone or connection timed out. Tap Start when ready.'); }, 30000);
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.RTCPeerConnection) throw Error('unavailable');
      const media = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false });
      if (id !== generation) { media.getTracks().forEach(t => t.stop()); return; }
      stream = media;
      media.getAudioTracks().forEach(t => {
        t.enabled = false;
        t.onended = () => { if (id === generation) error('Microphone disconnected. Reconnect when ready.'); };
      });
      button.textContent = 'Connecting voice…'; post('microphoneReady');
    } catch { if (id === generation) error('Microphone unavailable. Allow access in device settings, then try again.'); }
  }
  async function connect(secret) {
    if (!stream || pc) return;
    const id = generation;
    request = new AbortController();
    try {
      const connection = new RTCPeerConnection(); pc = connection;
      connection.ontrack = e => {
        if (id !== generation) return;
        audio.srcObject = e.streams[0];
        audio.play().catch(() => { if (id === generation) error('Audio could not play. Check device audio settings and reconnect.'); });
      };
      connection.onconnectionstatechange = () => {
        if (id !== generation || !pc) return;
        if (pc.connectionState === 'failed') error('Voice disconnected. Your transcript is still here; reconnect when ready.');
        else if (pc.connectionState === 'disconnected') { clearTimeout(lost); lost = setTimeout(() => { if (id === generation) error('Voice disconnected. Reconnect when ready.'); }, 5000); }
        else if (pc.connectionState === 'connected') clearTimeout(lost);
      };
      stream.getTracks().forEach(t => connection.addTrack(t, stream));
      dc = connection.createDataChannel('oai-events');
      dc.onopen = () => {
        if (id !== generation) return;
        clearTimeout(deadline); button.textContent = 'Voice chat connected'; post('open');
      };
      dc.onmessage = e => { if (id === generation) { try { post('event', JSON.parse(e.data)); } catch {} } };
      dc.onclose = () => { if (id === generation) error('Voice disconnected. Reconnect when ready.'); };
      const offer = await connection.createOffer();
      if (id !== generation) return;
      await connection.setLocalDescription(offer);
      if (id !== generation) return;
      const response = await fetch('https://api.openai.com/v1/realtime/calls', {
        method: 'POST', headers: { Authorization: 'Bearer ' + secret, 'Content-Type': 'application/sdp' }, body: offer.sdp, signal: request.signal
      });
      if (id !== generation) return;
      if (!response.ok) throw Error('connection');
      const sdp = await response.text();
      if (id !== generation) return;
      await connection.setRemoteDescription({ type: 'answer', sdp });
    } catch { if (id === generation) error('Voice could not connect. Check your connection and try again.'); }
  }
  function command(value) {
    if (!value || typeof value.type !== 'string') return;
    if (value.callId !== undefined && value.callId !== generation) return;
    if (value.type === 'close') close();
    else if (value.type === 'start') void start();
    else if (value.type === 'connect') void connect(value.secret);
    else if (value.type === 'send' && dc && dc.readyState === 'open') dc.send(JSON.stringify(value.event));
    else if (value.type === 'ready' && stream) { stream.getAudioTracks().forEach(t => t.enabled = true); post('ready'); }
    else if (value.type === 'mute' && stream) {
      muted = !!value.muted; stream.getAudioTracks().forEach(t => t.enabled = !muted);
      button.textContent = muted ? 'Microphone muted' : 'Voice chat connected';
    }
  }
  window.benchmarkVoiceCommand = command;
  window.addEventListener('message', e => {
    if (e.source !== window.parent) return;
    try { const data = typeof e.data === 'string' ? JSON.parse(e.data) : e.data;
      if (data.channel === 'benchmark-command') command(data.command);
    } catch {}
  });
  button.onclick = start;
  window.addEventListener('pagehide', close);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { const id = generation; close(); post('ended', undefined, id); } });
})();
</script></body></html>`;
