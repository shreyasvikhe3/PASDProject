(() => {
  const $ = (id) => document.getElementById(id);
  const ui = {
    data: $('dataCaptured'), packets: $('packetCount'), rate: $('transferRate'), cpu: $('cpuAvailable'), saved: $('cpuSaved'),
    usage: $('bufferUsage'), bar: $('bufferBar'), bufferLabel: $('bufferLabel'), bufferState: $('bufferState'),
    temp: $('temperature'), vibration: $('vibration'), pressure: $('pressure'), block: $('dmaBlock'), memCaption: $('memCaption'),
    cpuWork: $('cpuWork'), memoryState: $('memoryState'), estimate: $('estimate'), start: $('startButton'), mode: $('modeSelect'),
    log: $('logList'), logCount: $('logCount'), clock: $('clock'), rateStatus: $('rateStatus')
  };
  let running = false, timer = null, seconds = 0, captured = 0, packets = 0, bufferSize = 256, mode = 'dma', bufferFill = 0;
  let dmaHistory = Array(25).fill(8), pioHistory = Array(25).fill(72);
  const blockKb = 64;
  const pad = (n) => String(n).padStart(2, '0');
  const timeStamp = () => `${pad(Math.floor(seconds / 60))}:${pad(seconds % 60)}`;
  const setText = (element, value) => { element.textContent = value; };

  function logEvent(message, badge = 'DMA', warning = false) {
    const empty = ui.log.querySelector('.empty-log'); if (empty) empty.remove();
    const row = document.createElement('div'); row.className = 'log-entry';
    const time = document.createElement('span'); time.className = 'log-time'; time.textContent = timeStamp();
    const body = document.createElement('p');
    const tag = document.createElement('span'); tag.className = `log-badge${warning ? ' warning' : ''}`; tag.textContent = badge;
    body.append(tag, document.createTextNode(message)); row.append(time, body); ui.log.prepend(row);
    while (ui.log.children.length > 20) ui.log.lastElementChild.remove();
    setText(ui.logCount, ui.log.querySelectorAll('.log-entry').length);
  }

  function setBufferFill(next) {
    bufferFill = Math.max(0, Math.min(100, next));
    setText(ui.usage, Math.round(bufferFill)); ui.bar.style.width = `${bufferFill}%`;
    setText(ui.bufferLabel, `${Math.round(bufferSize * bufferFill / 100)} / ${bufferSize} KB`);
    setText(ui.bufferState, bufferFill >= 100 ? 'Full · draining' : bufferFill > 0 ? 'Receiving' : 'Empty');
    setText(ui.memoryState, bufferFill >= 100 ? 'BLOCK READY' : bufferFill > 0 ? 'WRITING' : 'READY');
    document.querySelectorAll('.memory-cells i').forEach((cell, index) => {
      const threshold = (index + 1) / 12 * 100; cell.classList.toggle('filled', bufferFill >= threshold);
      cell.classList.toggle('done', bufferFill >= threshold && bufferFill < 100);
    });
  }

  function updateChart() {
    const x = (i) => i / (dmaHistory.length - 1) * 660;
    const y = (n) => 148 - Math.max(0, Math.min(100, n)) / 100 * 140;
    const path = (values) => values.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
    const d = path(dmaHistory);
    $('dmaPath').setAttribute('d', d); $('pioPath').setAttribute('d', path(pioHistory));
    $('dmaArea').setAttribute('d', `${d} L660,148 L0,148 Z`);
    setText($('dmaAvg'), `${mode === 'dma' ? 8 : 72}`); setText($('pioAvg'), `${mode === 'dma' ? 72 : 8}`);
    setText($('insightValue'), mode === 'dma' ? 'to your control loop' : 'is used for every copy');
  }

  function updateEstimate() {
    setText(ui.estimate, `${blockKb} KB · ~${mode === 'dma' ? '0.2' : '1.4'} sec`);
    setText(ui.block, `${blockKb} KB`);
    setText(ui.cpuWork, mode === 'dma' ? 'Free for machine monitoring and safety checks' : 'Copying each sensor value into memory');
    setText(ui.cpu, running && mode === 'pio' ? 28 : mode === 'dma' ? 92 : 28);
    setText(ui.saved, mode === 'dma' ? '64' : '0');
    ui.bar.style.background = bufferSize * bufferFill / 100 > bufferSize * .8 ? '#e1a44b' : '#d5a84e';
    updateChart();
  }

  function tick() {
    seconds += 1;
    const load = mode === 'dma' ? 7 + Math.round(Math.random() * 3) : 68 + Math.round(Math.random() * 9);
    const transfer = mode === 'dma' ? 0.24 + Math.random() * .12 : 0.04 + Math.random() * .03;
    captured += blockKb; packets += 1;
    const incoming = blockKb / bufferSize * 100;
    const before = bufferFill; setBufferFill(bufferFill + incoming);
    if (bufferFill >= 100) {
      logEvent(`${blockKb} KB block committed to ring buffer. Completion interrupt sent to CPU.`, 'COMPLETE');
      setBufferFill(0);
    } else {
      logEvent(`${blockKb} KB sensor block transferred to memory at ${transfer.toFixed(2)} MB/s.`, mode === 'dma' ? 'DMA' : 'CPU', mode !== 'dma');
    }
    if (before === 0 && packets === 1) logEvent('Sensor array initialized: temperature, vibration and pressure channels online.', 'SENSORS');
    setText(ui.data, captured.toLocaleString());
    setText(ui.packets, packets); setText(ui.rate, transfer.toFixed(2)); setText(ui.clock, `00:${pad(Math.floor(seconds / 60))}:${pad(seconds % 60)}`);
    setText(ui.rateStatus, 'Streaming steadily'); ui.rateStatus.className = 'trend-up';
    setText(ui.cpu, 100 - load); setText(ui.saved, mode === 'dma' ? '64' : '0');
    setText(ui.temp, `${(24.8 + Math.sin(seconds / 5) * .8 + Math.random() * .15).toFixed(1)}°`);
    setText(ui.vibration, `${(0.42 + Math.random() * .12).toFixed(2)} mm/s`);
    setText(ui.pressure, `${(2.4 + Math.sin(seconds / 8) * .08).toFixed(2)} bar`);
    dmaHistory.push(mode === 'dma' ? load : 8 + Math.round(Math.random() * 4));
    pioHistory.push(mode === 'pio' ? load : 68 + Math.round(Math.random() * 8));
    dmaHistory.shift(); pioHistory.shift(); updateChart();
  }

  function start() {
    if (running) { running = false; clearInterval(timer); timer = null; ui.start.classList.remove('running'); ui.start.innerHTML = '<span>▶</span> Resume simulation'; logEvent('Simulation paused. Buffer contents retained.', 'PAUSED', true); return; }
    running = true; ui.start.classList.add('running'); ui.start.innerHTML = '<span>Ⅱ</span> Pause simulation';
    logEvent(`${mode === 'dma' ? 'DMA' : 'Programmed I/O'} transfer started. ${bufferSize} KB ring buffer allocated.`, 'START');
    timer = setInterval(tick, 1300);
  }

  ui.start.addEventListener('click', start);
  $('resetButton').addEventListener('click', () => {
    clearInterval(timer); timer = null; running = false; seconds = 0; captured = 0; packets = 0; dmaHistory = Array(25).fill(8); pioHistory = Array(25).fill(72);
    ui.start.classList.remove('running'); ui.start.innerHTML = '<span>▶</span> Start simulation';
    setText(ui.data, '0'); setText(ui.packets, '0'); setText(ui.rate, '0.0'); setText(ui.cpu, '100'); setText(ui.saved, '0'); setText(ui.clock, '00:00:00');
    setText(ui.rateStatus, 'Waiting for data'); ui.rateStatus.className = 'neutral'; setBufferFill(0); updateEstimate();
    ui.log.replaceChildren(); setText(ui.logCount, '0'); logEvent('Simulation reset. Registers and buffer counters cleared.', 'RESET');
  });
  ui.mode.addEventListener('change', () => {
    mode = ui.mode.value; updateEstimate();
    logEvent(`Transfer mode changed to ${mode === 'dma' ? 'DMA' : 'programmed I/O'}.`, 'CONFIG');
  });
  $('bufferSelect').addEventListener('click', (event) => {
    const button = event.target.closest('button[data-buffer]'); if (!button) return;
    bufferSize = Number(button.dataset.buffer); $('bufferSelect').querySelectorAll('button').forEach((b) => b.classList.toggle('selected', b === button));
    setText(ui.memCaption, `${bufferSize} KB`); setBufferFill(0); updateEstimate(); logEvent(`${bufferSize} KB ring buffer allocated.`, 'CONFIG');
  });
  $('clearLog').addEventListener('click', () => { ui.log.replaceChildren(); setText(ui.logCount, '0'); });
  document.querySelectorAll('.nav-item').forEach((link) => link.addEventListener('click', (event) => {
    const target = document.querySelector(link.getAttribute('href')); if (target) { event.preventDefault(); target.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  }));
  updateEstimate(); setBufferFill(0);
})();
