export type LyricEvent = {
  timeMs: number;
  text: string;
};

type TempoEvent = {
  tick: number;
  microsecondsPerQuarter: number;
};

export type ParsedSMF = {
  ticksPerQuarter: number;
  lyrics: LyricEvent[];
};

export function parseSMFWithLyrics(buffer: ArrayBuffer): ParsedSMF {
  const data = new DataView(buffer);
  let offset = 0;

  const readStr = (len: number) => {
    let s = "";
    for (let i = 0; i < len; i++) {
      s += String.fromCharCode(data.getUint8(offset++));
    }
    return s;
  };

  const readUint32 = () => {
    const v = data.getUint32(offset);
    offset += 4;
    return v;
  };

  const readUint16 = () => {
    const v = data.getUint16(offset);
    offset += 2;
    return v;
  };

  const readVarLen = () => {
    let value = 0;
    while (true) {
      const b = data.getUint8(offset++);
      value = (value << 7) | (b & 0x7f);
      if ((b & 0x80) === 0) break;
    }
    return value;
  };

  const decodeLyric = (bytes: Uint8Array): string => {
    const utf8Decoder = new TextDecoder("utf-8");
    const sjisDecoder = new TextDecoder("shift-jis");

    const utf8 = utf8Decoder.decode(bytes);

    // UTF-8 が正常ならそれを採用
    // 「�」が含まれる＝デコード失敗のサイン
    if (!utf8.includes("�")) {
      return utf8;
    }

    // UTF-8 が化けていたら Shift-JIS を試す
    const sjis = sjisDecoder.decode(bytes);

    return sjis;
  }

  // Header
  const headerId = readStr(4);
  if (headerId !== "MThd") throw new Error("Invalid SMF header");

  const headerLen = readUint32();
  // const formatType = readUint16();
  const numTracks = readUint16();
  const division = readUint16();
  const ticksPerQuarter = division & 0x7fff;

  offset += headerLen - 6;

  const lyrics: LyricEvent[] = [];
  const tempoEvents: TempoEvent[] = [
    { tick: 0, microsecondsPerQuarter: 500000 },
  ];

  for (let t = 0; t < numTracks; t++) {
    const chunkId = readStr(4);
    if (chunkId !== "MTrk") throw new Error("Invalid track chunk");

    const chunkLen = readUint32();
    const trackEnd = offset + chunkLen;

    let currentTick = 0;
    let runningStatus = 0;

    while (offset < trackEnd) {
      const delta = readVarLen();
      currentTick += delta;

      let statusByte = data.getUint8(offset++);
      if (statusByte < 0x80) {
        offset--;
        statusByte = runningStatus;
      } else {
        runningStatus = statusByte;
      }

      if (statusByte === 0xff) {
        const type = data.getUint8(offset++);
        const length = readVarLen();

        if (type === 0x51 && length === 3) {
          const usPerQuarter =
            (data.getUint8(offset) << 16) |
            (data.getUint8(offset + 1) << 8) |
            data.getUint8(offset + 2);
          tempoEvents.push({
            tick: currentTick,
            microsecondsPerQuarter: usPerQuarter,
          });
        } else if (type === 0x05) {
          const bytes = new Uint8Array(buffer.slice(offset, offset + length));
          const text = decodeLyric(bytes);
          const timeMs = tickToMs(currentTick, tempoEvents, ticksPerQuarter);
          lyrics.push({ timeMs, text });
        }

        offset += length;
      } else if ((statusByte & 0xf0) === 0x80 || (statusByte & 0xf0) === 0x90) {
        offset += 2;
      } else if ((statusByte & 0xf0) === 0xb0 || (statusByte & 0xf0) === 0xe0) {
        offset += 2;
      } else if ((statusByte & 0xf0) === 0xc0 || (statusByte & 0xf0) === 0xd0) {
        offset += 1;
      } else if (statusByte === 0xf0 || statusByte === 0xf7) {
        const length = readVarLen();
        offset += length;
      } else {
        throw new Error(`Unhandled status byte: ${statusByte.toString(16)}`);
      }
    }
  }

  return { ticksPerQuarter, lyrics };
}

function tickToMs(
  tick: number,
  tempoEvents: TempoEvent[],
  ticksPerQuarter: number
): number {
  let ms = 0;

  for (let i = 0; i < tempoEvents.length; i++) {
    const current = tempoEvents[i];
    const next = tempoEvents[i + 1];

    const startTick = current.tick;
    const endTick = next ? next.tick : tick;
    const segmentEndTick = Math.min(endTick, tick);

    if (segmentEndTick <= startTick) continue;

    const deltaTicks = segmentEndTick - startTick;
    const usPerTick = current.microsecondsPerQuarter / ticksPerQuarter;

    ms += (deltaTicks * usPerTick) / 1000;

    if (!next || tick < next.tick) break;
  }

  return ms;
}
