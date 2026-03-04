const features = [
  ["WebGPU", !!navigator.gpu],
  ["WebGL2", !!document.createElement("canvas").getContext("webgl2")],
  ["WebXR", "xr" in navigator],
  ["WebAudio", "AudioContext" in window || "webkitAudioContext" in window],
  ["Web Speech", "speechSynthesis" in window || "webkitSpeechRecognition" in window],
  ["Web Share", "share" in navigator],
  ["WebRTC", "RTCPeerConnection" in window],
  ["getUserMedia", !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)],
  ["Vibration", "vibrate" in navigator],
  ["Wake Lock", "wakeLock" in navigator],
  ["IndexedDB", "indexedDB" in window],
  ["Service Worker", "serviceWorker" in navigator],
  ["File System Access", "showOpenFilePicker" in window],
  ["BroadcastChannel", "BroadcastChannel" in window],
  ["URLPattern", "URLPattern" in window],
  ["Web Locks", "locks" in navigator],
  ["OffscreenCanvas", "OffscreenCanvas" in window],
  ["EyeDropper", "EyeDropper" in window],
  ["WebSocket", "WebSocket" in window],
  ["WebTransport", "WebTransport" in window]
];

const apiGrid = document.querySelector("#api-grid");
for (const [name, supported] of features) {
  const card = document.createElement("article");
  card.className = "api-card";
  card.innerHTML = `<h3>${name}</h3><p class="${supported ? "status-ok" : "status-no"}">${
    supported ? "Available" : "Not available"
  }</p>`;
  apiGrid.append(card);
}

const output = document.querySelector("#voice-output");
output.value =
  "ARIA: Welcome to Patricia Woods Realtor command center. Ask for Bay Area homes, pricing trends, or immersive tour setup.";

const recognition =
  window.SpeechRecognition ? new SpeechRecognition() : window.webkitSpeechRecognition ? new webkitSpeechRecognition() : null;
if (recognition) {
  recognition.continuous = false;
  recognition.interimResults = false;
  recognition.onresult = (event) => {
    const query = event.results[0][0].transcript;
    output.value = `ARIA received: \"${query}\"\nSimulated Oracle 26AI vector query generated for SF Bay Area inventory.`;
  };
}

document.querySelector("#speak-btn").addEventListener("click", () => {
  if (!recognition) {
    output.value = "Speech recognition not supported in this browser.";
    return;
  }
  recognition.start();
  output.value = "Listening... say the type of home you want.";
});

document.querySelector("#read-summary").addEventListener("click", () => {
  const utterance = new SpeechSynthesisUtterance(
    "San Francisco Bay Area snapshot. High demand for walkable neighborhoods, strong buyer interest in energy efficient homes, and competitive pricing near transit hubs."
  );
  speechSynthesis.speak(utterance);
});

document.querySelector("#share-btn").addEventListener("click", async () => {
  if (!navigator.share) {
    output.value = "Web Share API unavailable; copy the URL manually.";
    return;
  }
  await navigator.share({
    title: "Patricia Woods Realtor AI Experience",
    text: "Check out this immersive real estate platform.",
    url: location.href
  });
});

document.querySelector("#vibrate").addEventListener("click", () => {
  navigator.vibrate?.([100, 50, 100]);
});

document.querySelector("#tour-btn").addEventListener("click", async () => {
  try {
    await document.documentElement.requestFullscreen();
    output.value = "Immersive tour mode enabled in fullscreen.";
  } catch {
    output.value = "Fullscreen request was denied.";
  }
});

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("./sw.js").catch(() => {});
}

const canvas = document.querySelector("#bg-canvas");
const gl = canvas.getContext("webgl2");
if (gl) {
  const resize = () => {
    canvas.width = innerWidth * devicePixelRatio;
    canvas.height = innerHeight * devicePixelRatio;
    gl.viewport(0, 0, canvas.width, canvas.height);
  };
  addEventListener("resize", resize);
  resize();

  const vertexShader = gl.createShader(gl.VERTEX_SHADER);
  gl.shaderSource(
    vertexShader,
    `#version 300 es
    in vec4 position;
    void main() { gl_Position = position; }`
  );
  gl.compileShader(vertexShader);

  const fragmentShader = gl.createShader(gl.FRAGMENT_SHADER);
  gl.shaderSource(
    fragmentShader,
    `#version 300 es
    precision highp float;
    out vec4 outColor;
    uniform vec2 uRes;
    uniform float uTime;
    void main() {
      vec2 uv = (gl_FragCoord.xy / uRes) * 2.0 - 1.0;
      float pulse = 0.35 + 0.35 * sin(uTime + length(uv) * 8.0);
      vec3 color = mix(vec3(0.03, 0.08, 0.2), vec3(0.1, 0.55, 0.8), pulse);
      outColor = vec4(color, 0.9);
    }`
  );
  gl.compileShader(fragmentShader);

  const program = gl.createProgram();
  gl.attachShader(program, vertexShader);
  gl.attachShader(program, fragmentShader);
  gl.linkProgram(program);
  gl.useProgram(program);

  const verts = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW);

  const position = gl.getAttribLocation(program, "position");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

  const uRes = gl.getUniformLocation(program, "uRes");
  const uTime = gl.getUniformLocation(program, "uTime");

  const draw = (t) => {
    gl.uniform2f(uRes, canvas.width, canvas.height);
    gl.uniform1f(uTime, t * 0.001);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    requestAnimationFrame(draw);
  };
  requestAnimationFrame(draw);
}
