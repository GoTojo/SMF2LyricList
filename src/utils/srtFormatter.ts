// src/utils/srt.ts
import type { LyricEvent } from "./smfParser.ts";

function formatTime(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const milli = Math.floor(ms % 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const pad = (n: number, len: number = 2) => n.toString().padStart(len, "0");

  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)},${pad(milli, 3)}`;
}

export function lyricsToSrt(lyrics: LyricEvent[], lineDurationMs = 2000): string {
  return lyrics
    .map((lyric, index) => {
      const start = formatTime(lyric.timeMs);
      const end = formatTime(lyric.timeMs + lineDurationMs);
      return `${index + 1}\n${start} --> ${end}\n${lyric.text}\n`;
    })
    .join("\n");
}
