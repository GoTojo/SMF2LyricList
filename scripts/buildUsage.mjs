import fs from "fs";
import { marked } from "marked";

const markdown = fs.readFileSync(
  "./docs/usage.md",
  "utf-8"
);

const body = marked.parse(markdown);

const html = `
<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>使い方</title>

<style>
body{
  max-width:900px;
  margin:40px auto;
  padding:0 20px;
  font-family:sans-serif;
  line-height:1.8;
}
pre{
  background:#111827;
  color:#fff;
  padding:1rem;
  overflow:auto;
}
code{
  background:#f3f4f6;
  padding:2px 4px;
}
</style>

</head>
<body>
${body}
</body>
</html>
`;

fs.writeFileSync(
  "./public/usage.html",
  html,
  "utf-8"
);

console.log("usage.html generated");