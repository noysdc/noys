import test from "node:test";
import assert from "node:assert/strict";
import { parseDescriptionChapters, parseMarkdownChapters, markdownToPlainText, transformRabtFeed } from "../rabt-feed.js";

test("RSS description chapters are extracted", () => {
  assert.deepEqual(parseDescriptionChapters("00:00 مقدمه\n03:25 شروع ماجرا"), [
    { startTime: 0, title: "مقدمه" }, { startTime: 205, title: "شروع ماجرا" }
  ]);
});
test("Markdown chapters require a zero start and increasing timestamps", () => {
  assert.deepEqual(parseMarkdownChapters("# Chapters\n- 00:00 | آغاز\n- 02:15 | ادامه"), {
    version: "1.2.0", chapters: [{ startTime: 0, title: "آغاز" }, { startTime: 135, title: "ادامه" }]
  });
  assert.equal(parseMarkdownChapters("- 00:30 | شروع"), null);
});
test("Markdown transcript is converted to plain text", () => {
  assert.match(markdownToPlainText("# عنوان\n\n**متن روایت**"), /عنوان\n\nمتن روایت/);
});
test("enhanced feed preserves audio and adds transcript, chapter and SRT caption tags", () => {
  const xml = '<rss version="2.0"><channel><title>NOYS</title><item><title>Episode</title><enclosure url="https://cdn.example.com/audio/episode-1.mp3" length="12" type="audio/mpeg"/><description><![CDATA[00:00 Intro\n01:10 Story]]></description><guid>stable-guid</guid></item></channel></rss>';
  const output = transformRabtFeed(xml, {
    transcripts: [{ key: "episode-1", content: "# متن\nروایت" }],
    chapters: [],
    subtitles: [{ key: "episode-1", content: "1\n00:00:00,000 --> 00:00:02,000\nمتن\n" }]
  }, "https://podcast.example");
  assert.match(output, /enclosure url="https:\/\/cdn\.example\.com\/audio\/episode-1\.mp3"/);
  assert.match(output, /<podcast:transcript[^>]+type="text\/plain"/);
  assert.match(output, /<podcast:chapters/);
  assert.match(output, /type="application\/srt" language="fa" rel="captions"/);
  assert.match(output, /<guid>stable-guid<\/guid>/);
});

test("generic Rabt play.mp3 enclosure uses the stable episode UUID for companion URLs", () => {
  const episodeId = "a4d6d79e-63f1-45c0-bce6-a8d383c86319";
  const xml = `<rss version="2.0"><channel><title>NOYS</title><item><title>Episode 03</title><enclosure url="https://play.rabt.host/podcast/show/episode/${episodeId}/play.mp3"/><guid>${episodeId}</guid></item></channel></rss>`;
  const output = transformRabtFeed(xml, {
    transcripts: [],
    chapters: [],
    subtitles: [{ key: episodeId, content: "1\\n00:00:00,000 --> 00:00:02,000\\nمتن\\n" }]
  }, "https://podcast.example");
  assert.match(output, new RegExp(`/noys/subtitles/${episodeId}\\.srt`));
});
