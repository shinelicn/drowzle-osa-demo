const sampleBlueprints = {
  balanced: {
    key: "balanced",
    name: "平稳夜晚",
    sourceLabel: "内置样本 / 平稳夜晚",
    durationMinutes: 440,
    longestPauseSeconds: 9,
    hourlyInterruptions: [1, 2, 3, 4, 2, 2, 1, 1],
    segmentIntensities: [
      [0.34, 0.44, 0.38, 0.28],
      [0.48, 0.58, 0.5, 0.44],
      [0.54, 0.61, 0.58, 0.46],
      [0.64, 0.72, 0.61, 0.5],
      [0.52, 0.56, 0.49, 0.4],
      [0.46, 0.49, 0.42, 0.36],
      [0.38, 0.35, 0.28, 0.24],
      [0.22, 0.2, 0.18, 0.14]
    ],
    segmentPauses: [
      [0, 0, 0, 0],
      [0, 1, 0, 0],
      [1, 0, 1, 0],
      [1, 1, 1, 1],
      [0, 1, 0, 0],
      [0, 1, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0]
    ]
  },
  elevated: {
    key: "elevated",
    name: "高风险夜晚",
    sourceLabel: "内置样本 / 高风险夜晚",
    durationMinutes: 455,
    longestPauseSeconds: 22,
    hourlyInterruptions: [4, 7, 10, 13, 15, 11, 8, 6],
    segmentIntensities: [
      [0.56, 0.64, 0.6, 0.54],
      [0.68, 0.76, 0.72, 0.66],
      [0.8, 0.86, 0.82, 0.72],
      [0.88, 0.94, 0.9, 0.82],
      [0.92, 1, 0.94, 0.86],
      [0.78, 0.86, 0.8, 0.72],
      [0.68, 0.74, 0.7, 0.6],
      [0.52, 0.6, 0.54, 0.48]
    ],
    segmentPauses: [
      [1, 1, 0, 1],
      [1, 2, 1, 1],
      [2, 2, 2, 2],
      [3, 2, 3, 2],
      [3, 3, 3, 2],
      [2, 2, 1, 2],
      [2, 1, 1, 1],
      [1, 1, 1, 1]
    ]
  },
  fragmented: {
    key: "fragmented",
    name: "碎片化夜晚",
    sourceLabel: "内置样本 / 碎片化夜晚",
    durationMinutes: 390,
    longestPauseSeconds: 16,
    hourlyInterruptions: [2, 6, 4, 8, 5, 9, 3],
    segmentIntensities: [
      [0.28, 0.46, 0.25, 0.52],
      [0.58, 0.7, 0.34, 0.62],
      [0.42, 0.58, 0.3, 0.54],
      [0.72, 0.8, 0.42, 0.76],
      [0.48, 0.62, 0.38, 0.58],
      [0.78, 0.86, 0.44, 0.72],
      [0.32, 0.4, 0.22, 0.28]
    ],
    segmentPauses: [
      [0, 0, 1, 0],
      [1, 1, 0, 1],
      [0, 1, 0, 1],
      [2, 1, 1, 2],
      [1, 0, 1, 1],
      [2, 1, 2, 2],
      [0, 0, 1, 0]
    ]
  }
};

const dom = {
  sampleButtons: Array.from(document.querySelectorAll(".sample-button")),
  audioFile: document.getElementById("audio-file"),
  selectedFile: document.getElementById("selected-file"),
  analyzeButton: document.getElementById("analyze-button"),
  sleepStart: document.getElementById("sleep-start"),
  sleepEnd: document.getElementById("sleep-end"),
  status: document.getElementById("analysis-status"),
  progressFill: document.getElementById("progress-fill"),
  summaryGrid: document.getElementById("summary-grid"),
  hourlyChart: document.getElementById("hourly-chart"),
  rhythmGrid: document.getElementById("rhythm-grid"),
  briefList: document.getElementById("brief-list")
};

const state = {
  selectedSampleKey: "balanced",
  selectedFile: null,
  report: null
};

dom.sampleButtons.forEach((button) => {
  button.addEventListener("click", () => {
    state.selectedSampleKey = button.dataset.sample;
    state.selectedFile = null;
    dom.audioFile.value = "";
    syncSampleButtons();
    dom.selectedFile.textContent = "当前未选择文件，将使用内置样本展示报告。";
    updateStatus("状态：已切换样本", 22);
    renderReport(buildSampleReport(sampleBlueprints[state.selectedSampleKey], getSleepWindow()));
  });
});

dom.audioFile.addEventListener("change", (event) => {
  const [file] = event.target.files ?? [];
  state.selectedFile = file || null;

  if (state.selectedFile) {
    dom.selectedFile.textContent = `已选择文件：${state.selectedFile.name}`;
    updateStatus("状态：等待分析上传音频", 28);
  } else {
    dom.selectedFile.textContent = "当前未选择文件，将使用内置样本展示报告。";
    updateStatus("状态：已载入样本", 22);
  }
});

dom.analyzeButton.addEventListener("click", async () => {
  const sleepWindow = getSleepWindow();

  if (state.selectedFile) {
    await analyzeUploadedFile(state.selectedFile, sleepWindow);
    return;
  }

  updateStatus("状态：正在生成样本报告", 44);
  window.setTimeout(() => {
    renderReport(buildSampleReport(sampleBlueprints[state.selectedSampleKey], sleepWindow));
    updateStatus("状态：样本报告已更新", 100);
  }, 260);
});

function syncSampleButtons() {
  dom.sampleButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.sample === state.selectedSampleKey);
  });
}

function getSleepWindow() {
  return {
    start: dom.sleepStart.value || "22:40",
    end: dom.sleepEnd.value || "06:30"
  };
}

function buildSampleReport(blueprint, sleepWindow) {
  const hours = blueprint.hourlyInterruptions.length;
  const totalInterruptions = blueprint.hourlyInterruptions.reduce((sum, value) => sum + value, 0);
  const avgPerHour = totalInterruptions / (blueprint.durationMinutes / 60);
  const risk = classifyRisk(avgPerHour);
  const hourlyLabels = createClockLabels(sleepWindow.start, hours, 60);
  const sleepWindowMinutes = getClockDiffMinutes(sleepWindow.start, sleepWindow.end);
  const sleepWindowLabel = `${formatHourLabel(sleepWindow.start)} -> ${formatHourLabel(sleepWindow.end)}`;

  const rhythmRows = blueprint.segmentIntensities.map((segments, index) => {
    const startLabel = formatHourLabel(addMinutesToClock(sleepWindow.start, index * 60));
    const segmentLabels = createClockLabels(addMinutesToClock(sleepWindow.start, index * 60), 4, 15);

    return {
      hourLabel: startLabel,
      segments: segments.map((intensity, segmentIndex) => ({
        label: segmentLabels[segmentIndex],
        intensity,
        pauses: blueprint.segmentPauses[index][segmentIndex]
      }))
    };
  });

  const peakHour = getPeakHour(hourlyLabels, blueprint.hourlyInterruptions);
  const durationHours = blueprint.durationMinutes / 60;

  return {
    sourceLabel: blueprint.sourceLabel,
    durationMinutes: blueprint.durationMinutes,
    totalInterruptions,
    avgPerHour,
    longestPauseSeconds: blueprint.longestPauseSeconds,
    risk,
    sleepWindowMinutes,
    sleepWindowLabel,
    hourlyBuckets: hourlyLabels.map((label, index) => ({
      label,
      value: blueprint.hourlyInterruptions[index]
    })),
    rhythmRows,
    briefs: [
      {
        title: `${risk.label}，建议继续验证`,
        text: risk.description
      },
      {
        title: `中断最密集时段：${peakHour.label}`,
        text: `这一小时内出现 ${peakHour.value} 次疑似中断，说明风险高峰集中在夜间后半段。`
      },
      {
        title: `睡眠窗口 ${sleepWindowLabel}`,
        text: `当前样本内容约 ${durationHours.toFixed(1)} 小时，可和设定窗口 ${formatDuration(sleepWindowMinutes)} 一起展示“整夜覆盖率”。`
      }
    ]
  };
}

async function analyzeUploadedFile(file, sleepWindow) {
  setAnalyzingState(true);
  updateStatus("状态：解析音频中", 18);
  let audioContext;

  try {
    const arrayBuffer = await file.arrayBuffer();
    updateStatus("状态：提取能量包络", 44);

    audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const audioBuffer = await audioContext.decodeAudioData(arrayBuffer.slice(0));
    const report = buildAudioReport(audioBuffer, file.name, sleepWindow);

    updateStatus("状态：整理晨间报告", 78);
    renderReport(report);
    updateStatus("状态：音频分析完成", 100);
  } catch (error) {
    console.error(error);
    updateStatus("状态：分析失败，请换一个音频文件", 100);
    renderErrorState("当前文件无法在浏览器里解码。建议试试 wav、mp3 或 m4a，并确保录音时长不是 0 秒。");
  } finally {
    if (audioContext && audioContext.state !== "closed") {
      await audioContext.close();
    }
    setAnalyzingState(false);
  }
}

function buildAudioReport(audioBuffer, fileName, sleepWindow) {
  const frameDurationSec = 0.5;
  const envelope = extractEnvelope(audioBuffer, frameDurationSec);
  const threshold = deriveSnoreThreshold(envelope);
  const snoreMask = smoothMask(envelope.map((value) => value >= threshold.active), 2, 1);
  const clusters = buildClusters(snoreMask, envelope, frameDurationSec, threshold);
  const pauses = detectPauses(clusters, threshold.pauseSeconds);
  const totalHours = Math.max(1, Math.ceil(audioBuffer.duration / 3600));
  const durationMinutes = Math.max(1, Math.round(audioBuffer.duration / 60));
  const hourlyLabels = createClockLabels(sleepWindow.start, totalHours, 60);
  const hourlyCounts = Array.from({ length: totalHours }, () => 0);

  pauses.forEach((pause) => {
    const hourIndex = Math.min(totalHours - 1, Math.floor(pause.midpointSec / 3600));
    hourlyCounts[hourIndex] += 1;
  });

  const quarterBuckets = buildQuarterBuckets(envelope, pauses, frameDurationSec, sleepWindow.start);
  const hourlyBuckets = hourlyLabels.map((label, index) => ({
    label,
    value: hourlyCounts[index] ?? 0
  }));

  const totalInterruptions = pauses.length;
  const avgPerHour = totalInterruptions / (audioBuffer.duration / 3600);
  const risk = classifyRisk(avgPerHour);
  const longestPauseSeconds = pauses.length
    ? Math.round(Math.max(...pauses.map((pause) => pause.durationSec)))
    : 0;
  const peakHour = getPeakHour(hourlyLabels, hourlyCounts);
  const sleepWindowMinutes = getClockDiffMinutes(sleepWindow.start, sleepWindow.end);
  const sleepWindowLabel = `${formatHourLabel(sleepWindow.start)} -> ${formatHourLabel(sleepWindow.end)}`;

  return {
    sourceLabel: `上传音频 / ${truncateText(fileName, 36)}`,
    durationMinutes,
    totalInterruptions,
    avgPerHour,
    longestPauseSeconds,
    risk,
    sleepWindowMinutes,
    sleepWindowLabel,
    hourlyBuckets,
    rhythmRows: groupQuarterBuckets(quarterBuckets),
    briefs: [
      {
        title: `${risk.label}，仅作为鼾声筛查结果`,
        text: risk.description
      },
      {
        title: `最密集时段：${peakHour.label}`,
        text: `这一小时内检测到 ${peakHour.value} 次疑似静默中断。若整夜持续重复，建议进一步做 PSG 或居家睡眠监测。`
      },
      {
        title: `睡眠窗口 ${sleepWindowLabel}`,
        text: durationMinutes < 240
          ? `当前录音只有 ${formatDuration(durationMinutes)}，短于设定窗口 ${formatDuration(sleepWindowMinutes)}，更适合作为算法预览。`
          : `当前录音长度约 ${formatDuration(durationMinutes)}，可对照设定窗口 ${formatDuration(sleepWindowMinutes)} 一起展示夜间覆盖率。`
      }
    ]
  };
}

function extractEnvelope(audioBuffer, frameDurationSec) {
  const frameSize = Math.max(1, Math.floor(audioBuffer.sampleRate * frameDurationSec));
  const totalFrames = Math.ceil(audioBuffer.length / frameSize);
  const envelope = [];

  for (let frameIndex = 0; frameIndex < totalFrames; frameIndex += 1) {
    const start = frameIndex * frameSize;
    const end = Math.min(audioBuffer.length, start + frameSize);
    let energy = 0;

    for (let channelIndex = 0; channelIndex < audioBuffer.numberOfChannels; channelIndex += 1) {
      const channel = audioBuffer.getChannelData(channelIndex);
      let sumSquares = 0;

      for (let sampleIndex = start; sampleIndex < end; sampleIndex += 1) {
        const sample = channel[sampleIndex];
        sumSquares += sample * sample;
      }

      const rms = Math.sqrt(sumSquares / Math.max(1, end - start));
      energy += rms;
    }

    envelope.push(energy / audioBuffer.numberOfChannels);
  }

  return envelope;
}

function deriveSnoreThreshold(envelope) {
  const sorted = [...envelope].sort((a, b) => a - b);
  const p35 = percentile(sorted, 0.35);
  const p65 = percentile(sorted, 0.65);
  const p85 = percentile(sorted, 0.85);
  const active = Math.max(0.005, p35 + (p65 - p35) * 0.8, p85 * 0.38);

  return {
    active,
    clusterMinSec: 0.8,
    clusterMaxSec: 4.5,
    pauseSeconds: 8
  };
}

function smoothMask(mask, minGapFrames, minRunFrames) {
  const filled = [...mask];

  for (let index = 1; index < filled.length - 1; index += 1) {
    if (filled[index]) {
      continue;
    }

    let left = index - 1;
    while (left >= 0 && !filled[left]) {
      left -= 1;
    }

    let right = index + 1;
    while (right < filled.length && !filled[right]) {
      right += 1;
    }

    if (left >= 0 && right < filled.length && (right - left - 1) <= minGapFrames) {
      for (let cursor = left + 1; cursor < right; cursor += 1) {
        filled[cursor] = true;
      }
      index = right;
    }
  }

  const cleaned = [...filled];
  let runStart = -1;

  for (let index = 0; index <= cleaned.length; index += 1) {
    const active = cleaned[index];

    if (active && runStart === -1) {
      runStart = index;
    } else if (!active && runStart !== -1) {
      if ((index - runStart) < minRunFrames) {
        for (let cursor = runStart; cursor < index; cursor += 1) {
          cleaned[cursor] = false;
        }
      }
      runStart = -1;
    }
  }

  return cleaned;
}

function buildClusters(mask, envelope, frameDurationSec, threshold) {
  const clusters = [];
  let start = -1;

  for (let index = 0; index <= mask.length; index += 1) {
    const active = mask[index];

    if (active && start === -1) {
      start = index;
      continue;
    }

    if (!active && start !== -1) {
      const end = index - 1;
      const durationSec = (end - start + 1) * frameDurationSec;

      if (durationSec >= threshold.clusterMinSec && durationSec <= threshold.clusterMaxSec) {
        const clusterEnvelope = envelope.slice(start, end + 1);
        clusters.push({
          startFrame: start,
          endFrame: end,
          startSec: start * frameDurationSec,
          endSec: (end + 1) * frameDurationSec,
          durationSec,
          peak: Math.max(...clusterEnvelope),
          mean: clusterEnvelope.reduce((sum, value) => sum + value, 0) / clusterEnvelope.length
        });
      }

      start = -1;
    }
  }

  return clusters;
}

function detectPauses(clusters, pauseThresholdSec) {
  const pauses = [];

  for (let index = 0; index < clusters.length - 1; index += 1) {
    const current = clusters[index];
    const next = clusters[index + 1];
    const gapSec = next.startSec - current.endSec;

    if (gapSec < pauseThresholdSec || gapSec > 35) {
      continue;
    }

    if (current.peak < next.mean * 0.55 && next.peak < current.mean * 0.55) {
      continue;
    }

    pauses.push({
      durationSec: gapSec,
      midpointSec: current.endSec + gapSec / 2
    });
  }

  return pauses;
}

function buildQuarterBuckets(envelope, pauses, frameDurationSec, sleepStart) {
  const quarterFrames = Math.max(1, Math.round(900 / frameDurationSec));
  const totalBuckets = Math.max(1, Math.ceil(envelope.length / quarterFrames));
  const maxValue = Math.max(...envelope, 0.01);
  const buckets = [];

  for (let bucketIndex = 0; bucketIndex < totalBuckets; bucketIndex += 1) {
    const start = bucketIndex * quarterFrames;
    const end = Math.min(envelope.length, start + quarterFrames);
    const slice = envelope.slice(start, end);
    const avg = slice.reduce((sum, value) => sum + value, 0) / Math.max(1, slice.length);
    const activeFrames = slice.filter((value) => value >= maxValue * 0.35).length;
    const bucketStartSec = bucketIndex * 900;
    const bucketEndSec = bucketStartSec + 900;
    const pauseCount = pauses.filter(
      (pause) => pause.midpointSec >= bucketStartSec && pause.midpointSec < bucketEndSec
    ).length;

    buckets.push({
      hourLabel: formatHourLabel(addMinutesToClock(sleepStart, bucketIndex * 15)),
      intensity: clamp(avg / (maxValue * 0.95), 0.12, 1),
      activityRate: Math.round((activeFrames / Math.max(1, slice.length)) * 100),
      pauses: pauseCount
    });
  }

  return buckets;
}

function groupQuarterBuckets(quarterBuckets) {
  const rows = [];

  for (let index = 0; index < quarterBuckets.length; index += 4) {
    rows.push({
      hourLabel: quarterBuckets[index].hourLabel,
      segments: quarterBuckets.slice(index, index + 4).map((bucket) => ({
        label: bucket.hourLabel,
        intensity: bucket.intensity,
        pauses: bucket.pauses
      }))
    });
  }

  return rows;
}

function classifyRisk(avgPerHour) {
  if (avgPerHour >= 15) {
    return {
      label: "疑似高风险",
      tone: "high",
      description: "每小时中断代理值已经很高，适合在产品中触发明确的就医建议和进一步检查提示。"
    };
  }

  if (avgPerHour >= 5) {
    return {
      label: "疑似中风险",
      tone: "mid",
      description: "夜间存在较连续的静默中断段，适合提示用户继续观察，并结合体重、白天嗜睡等信息做二次分层。"
    };
  }

  return {
    label: "疑似低风险",
    tone: "low",
    description: "目前以轻度鼾声活动为主，静默中断并不密集，但仍不能替代正式睡眠监测。"
  };
}

function renderReport(report) {
  state.report = report;
  renderSummary(report);
  renderHourlyChart(report.hourlyBuckets);
  renderRhythm(report.rhythmRows);
  renderBriefs(report.briefs);
}

function renderSummary(report) {
  const riskClass = report.risk.tone === "high"
    ? "risk-high"
    : report.risk.tone === "mid"
      ? "risk-mid"
      : "risk-low";

  dom.summaryGrid.innerHTML = `
    <article class="summary-card">
      <div class="risk-badge ${riskClass}">${report.risk.label}</div>
      <h3>${report.avgPerHour.toFixed(1)} / h</h3>
      <p class="summary-label">平均每小时疑似中断次数</p>
    </article>
    <article class="summary-card">
      <div class="risk-badge risk-low">${formatDuration(report.durationMinutes)}</div>
      <h3>${report.totalInterruptions}</h3>
      <p class="summary-label">整夜累计疑似中断</p>
    </article>
    <article class="summary-card">
      <div class="risk-badge risk-mid">Longest Pause</div>
      <h3>${report.longestPauseSeconds}s</h3>
      <p class="summary-label">${report.sourceLabel}</p>
    </article>
    <article class="summary-card">
      <div class="risk-badge risk-low">Sleep Window</div>
      <h3>${formatDuration(report.sleepWindowMinutes)}</h3>
      <p class="summary-label">${report.sleepWindowLabel}</p>
    </article>
  `;
}

function renderHourlyChart(hourlyBuckets) {
  const maxValue = Math.max(...hourlyBuckets.map((item) => item.value), 1);

  dom.hourlyChart.innerHTML = hourlyBuckets.map((bucket) => {
    const height = `${Math.max(16, (bucket.value / maxValue) * 100)}%`;

    return `
      <div class="hour-bar">
        <div class="bar-shell">
          <span class="hour-value">${bucket.value}</span>
          <div class="bar" style="height: ${height};"></div>
        </div>
        <div class="hour-label">${bucket.label}</div>
      </div>
    `;
  }).join("");
}

function renderRhythm(rhythmRows) {
  dom.rhythmGrid.innerHTML = rhythmRows.map((row) => `
    <div class="rhythm-row">
      <div class="timeline-caption">${row.hourLabel}</div>
      <div class="segment-strip">
        ${row.segments.map((segment) => `
          <div class="segment ${segment.pauses >= 2 ? "pause-heavy" : ""}" style="--intensity: ${segment.intensity};">
            <div class="segment-time">${segment.label}</div>
            <div class="segment-meta">
              <span class="timeline-note">${Math.round(segment.intensity * 100)}%</span>
              <span>${segment.pauses > 0 ? `${segment.pauses} 次中断` : "平稳"}</span>
            </div>
          </div>
        `).join("")}
      </div>
    </div>
  `).join("");
}

function renderBriefs(briefs) {
  dom.briefList.innerHTML = briefs.map((brief) => `
    <article class="brief-item">
      <strong>${brief.title}</strong>
      <p>${brief.text}</p>
    </article>
  `).join("");
}

function updateStatus(text, progress) {
  dom.status.textContent = text;
  dom.progressFill.style.width = `${progress}%`;
}

function renderErrorState(message) {
  dom.summaryGrid.innerHTML = `<div class="empty-state">${message}</div>`;
  dom.hourlyChart.innerHTML = `<div class="empty-state">${message}</div>`;
  dom.rhythmGrid.innerHTML = `<div class="empty-state">${message}</div>`;
  dom.briefList.innerHTML = `<div class="empty-state">${message}</div>`;
}

function setAnalyzingState(active) {
  dom.analyzeButton.disabled = active;
  dom.analyzeButton.textContent = active ? "分析中..." : "生成晨间报告";
}

function percentile(sortedValues, ratio) {
  if (!sortedValues.length) {
    return 0;
  }

  const index = Math.min(sortedValues.length - 1, Math.max(0, Math.floor(sortedValues.length * ratio)));
  return sortedValues[index];
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function createClockLabels(startTime, count, stepMinutes) {
  return Array.from({ length: count }, (_, index) => formatHourLabel(addMinutesToClock(startTime, index * stepMinutes)));
}

function getClockDiffMinutes(startTime, endTime) {
  const [startHour, startMinute] = startTime.split(":").map(Number);
  const [endHour, endMinute] = endTime.split(":").map(Number);
  const startTotal = startHour * 60 + startMinute;
  const endTotal = endHour * 60 + endMinute;
  const diff = endTotal - startTotal;

  return diff <= 0 ? diff + 1440 : diff;
}

function addMinutesToClock(timeString, minutesToAdd) {
  const [hourText, minuteText] = timeString.split(":");
  const hours = Number(hourText);
  const minutes = Number(minuteText);
  const total = ((hours * 60) + minutes + minutesToAdd + 1440 * 4) % 1440;
  const nextHours = Math.floor(total / 60);
  const nextMinutes = total % 60;
  return `${String(nextHours).padStart(2, "0")}:${String(nextMinutes).padStart(2, "0")}`;
}

function formatHourLabel(timeString) {
  const [hours, minutes] = timeString.split(":");
  return `${hours}:${minutes}`;
}

function getPeakHour(labels, values) {
  let index = 0;

  values.forEach((value, current) => {
    if (value > values[index]) {
      index = current;
    }
  });

  return {
    label: labels[index],
    value: values[index]
  };
}

function formatDuration(minutes) {
  const hours = Math.floor(minutes / 60);
  const restMinutes = minutes % 60;

  if (!hours) {
    return `${restMinutes} 分钟`;
  }

  if (!restMinutes) {
    return `${hours} 小时`;
  }

  return `${hours} 小时 ${restMinutes} 分`;
}

function truncateText(value, maxLength) {
  if (value.length <= maxLength) {
    return value;
  }

  return `${value.slice(0, maxLength - 1)}…`;
}

syncSampleButtons();
renderReport(buildSampleReport(sampleBlueprints[state.selectedSampleKey], getSleepWindow()));
updateStatus("状态：已载入样本", 100);
