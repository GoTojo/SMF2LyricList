// src/pages/Usage.tsx
import { Link } from "react-router-dom";

function Usage() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6">
      <div className="mb-6">
        <Link
          to="/"
          className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-sm"
        >
          ← 戻る
        </Link>
      </div>

      <h1 className="text-2xl font-bold mb-4">使い方</h1>

      <div className="space-y-4 text-slate-300 leading-relaxed">
        <p>このツールは SMF（Standard MIDI File）または MusicXML から歌詞とタイムスタンプを抽出し、SubRip（.srt）形式に変換します。</p>

        <h2 className="text-xl font-semibold mt-6">1. ファイルを選択</h2>
        <p>画面中央のファイル選択ボタンから .mid / .smf / .xml / .musicxml を選択します。</p>

        <h2 className="text-xl font-semibold mt-6">2. 自動解析</h2>
        <p>SMF の場合は歌詞イベントとテンポを解析し、MusicXML の場合は note と lyric、テンポ変更を解析します。</p>

        <h2 className="text-xl font-semibold mt-6">3. SubRip の確認</h2>
        <p>画面下部に生成された SRT が表示されます。</p>

        <h2 className="text-xl font-semibold mt-6">4. ダウンロード</h2>
        <p>「ダウンロード」ボタンを押すと .srt ファイルとして保存できます。</p>
      </div>
    </div>
  );
}

export default Usage;
