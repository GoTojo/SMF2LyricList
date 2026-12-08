// src/utils/musicXmlParser.ts
export type LyricEvent = {
  startTimeMs: number;
  endTimeMs: number;
  text: string;
};

type TempoEvent = {
  tick: number;   // MusicXML duration 累積
  bpm: number;
};

export function parseMusicXML(xmlText: string): LyricEvent[] {
  const parser = new DOMParser();
  const xml = parser.parseFromString(xmlText, "application/xml");

  const part = xml.querySelector("part");
  if (!part) throw new Error("MusicXML: <part> が見つからない");

  // divisions（1拍の分割数）
  const divisionsNode = xml.querySelector("divisions");
  const divisions = divisionsNode ? Number(divisionsNode.textContent) : 1;

  // 初期テンポ（なければ120）
  let initialTempo = 120;
  const soundNode = xml.querySelector("sound[tempo]");
  if (soundNode) {
    initialTempo = Number(soundNode.getAttribute("tempo"));
  }

  const tempoEvents: TempoEvent[] = [
    { tick: 0, bpm: initialTempo }
  ];

  // テンポ変更を収集
  const directions = Array.from(xml.querySelectorAll("direction"));
  for (const dir of directions) {
    const sound = dir.querySelector("sound[tempo]");
    const metro = dir.querySelector("metronome > per-minute");

    let bpm: number | null = null;

    if (sound) {
      bpm = Number(sound.getAttribute("tempo"));
    } else if (metro) {
      bpm = Number(metro.textContent);
    }

    if (bpm != null) {
      // direction が属する measure の位置を取得
      const measure = dir.closest("measure");
      if (!measure) continue;

      const measureIndex = Number(measure.getAttribute("number")) - 1;

      // measure の先頭 tick を計算
      // const tick = calcMeasureStartTick(part, measureIndex, divisions);
      const tick = calcMeasureStartTick(part, measureIndex);

      tempoEvents.push({ tick, bpm });
    }
  }

  // tick 順にソート
  tempoEvents.sort((a, b) => a.tick - b.tick);

  // 歌詞抽出
  let currentTick = 0;
  const lyrics: LyricEvent[] = [];

  const measures = Array.from(part.querySelectorAll("measure"));

  for (const measure of measures) {
    const notes = Array.from(measure.querySelectorAll("note"));

    for (const note of notes) {
      const durationNode = note.querySelector("duration");
      const lyricNode = note.querySelector("lyric > text");

      const duration = durationNode ? Number(durationNode.textContent) : 0;

      // 歌詞がある場合 → 現在の時間を計算
      if (lyricNode) {
        const startTimeMs = tickToMs(currentTick, tempoEvents, divisions);
        const endTimeMs = tickToMs(currentTick + duration, tempoEvents, divisions);
        lyrics.push({
          startTimeMs: startTimeMs,
          endTimeMs: endTimeMs,
          text: lyricNode.textContent ?? "",
        });
      }

      // tick を進める
      currentTick += duration;
    }
  }

  return lyrics;
}

// measure の先頭 tick を計算
// function calcMeasureStartTick(part: Element, measureIndex: number, divisions: number): number {
function calcMeasureStartTick(part: Element, measureIndex: number): number {
  let tick = 0;
  const measures = Array.from(part.querySelectorAll("measure"));

  for (let i = 0; i < measureIndex; i++) {
    const notes = Array.from(measures[i].querySelectorAll("note"));
    for (const note of notes) {
      const durationNode = note.querySelector("duration");
      const duration = durationNode ? Number(durationNode.textContent) : 0;
      tick += duration;
    }
  }

  return tick;
}

// tick → ms 変換（テンポマップ対応）
function tickToMs(tick: number, tempoEvents: TempoEvent[], divisions: number): number {
  let ms = 0;

  for (let i = 0; i < tempoEvents.length; i++) {
    const current = tempoEvents[i];
    const next = tempoEvents[i + 1];

    const startTick = current.tick;
    const endTick = next ? next.tick : tick;
    const segmentEndTick = Math.min(endTick, tick);

    if (segmentEndTick <= startTick) continue;

    const deltaTicks = segmentEndTick - startTick;
    const beats = deltaTicks / divisions;
    const msPerBeat = 60000 / current.bpm;

    ms += beats * msPerBeat;

    if (!next || tick < next.tick) break;
  }

  return ms;
}
