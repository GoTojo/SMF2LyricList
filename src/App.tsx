// src/App.tsx
import React, { useState } from "react";
import { parseSMFWithLyrics } from "./utils/smfParser";
import { parseMusicXML } from "./utils/musicXmlParser";
import { lyricsToSrt } from "./utils/srtFormatter";

const App: React.FC = () => {
  const [srtText, setSrtText] = useState<string>("");
  const [fileName, setFileName] = useState<string>("lyrics.srt");
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError(null);

    const outputName =
      file.name.replace(/\.[^.]+$/, "") + ".srt";

    setFileName(outputName);

    try {
      let lyrics;

      const name = file.name.toLowerCase();

      if (name.endsWith(".mid") || name.endsWith(".smf")) {
        const buffer = await file.arrayBuffer();
        const parsed = parseSMFWithLyrics(buffer);
        lyrics = parsed.lyrics;
      } else if (name.endsWith(".xml") || name.endsWith(".musicxml")) {
        const text = await file.text();
        lyrics = parseMusicXML(text);
      } else {
        throw new Error("SMF または MusicXML を選択してください");
      }

      const srt = lyricsToSrt(lyrics);
      setSrtText(srt);
    } catch (err: any) {
      setError(err.message ?? "変換に失敗しました");
      setSrtText("");
    }
  };

  const handleDownload = () => {
    if (!srtText) return;
    const blob = new Blob([srtText], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center">
      <div className="max-w-3xl w-full p-6">

        <div className="mb-4 flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-semibold mb-2">
              SMF with Lyrics → SubRip Converter
            </h1>

            <p className="text-sm text-slate-400">
              SMF・MusicXMLファイルを読み込んで
              歌詞をSubRip形式に変換します。
            </p>
          </div>

          <a
            href="./usage.html"
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-lg bg-slate-800 px-4 py-2 text-sm hover:bg-slate-700"
          >
            使い方
          </a>
        </div>

        <div className="space-y-4">
          <div className="bg-slate-900 rounded-xl border border-slate-800 p-4">
            <label className="block text-sm font-medium mb-2">
              ファイルを選択
            </label>
            <input
              type="file"
              accept=".mid,.smf,.xml,.musicxml"
              onChange={handleFileChange}
              className="block w-full text-sm file:mr-4 file:py-2 file:px-4
                         file:rounded-full file:border-0
                         file:text-sm file:font-semibold
                         file:bg-indigo-600 file:text-white
                         hover:file:bg-indigo-500
                         cursor-pointer"
            />
            {error && (
              <p className="mt-2 text-sm text-red-400">
                {error}
              </p>
            )}
          </div>

          <div className="bg-slate-900 rounded-xl border border-slate-800 p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium">SubRip結果</span>
              <button
                type="button"
                onClick={handleDownload}
                disabled={!srtText}
                className="inline-flex items-center px-3 py-1.5 rounded-lg
                           text-sm font-medium
                           bg-indigo-600 text-white
                           hover:bg-indigo-500
                           disabled:bg-slate-700 disabled:text-slate-400"
              >
                ダウンロード
              </button>
            </div>
            <textarea
              className="w-full h-64 bg-slate-950 border border-slate-800 rounded-lg
                         text-xs p-2 font-mono resize-y"
              value={srtText}
              readOnly
              placeholder="ここにSubRip形式のテキストが表示されます"
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default App;
