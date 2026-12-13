# YouTube Research Library

A local application that turns educational YouTube videos (podcasts, tutorials, lectures) into concise, editable speaking notes. Every note links back to the moment in the video it came from.

## Planned stack

- **Interface:** Vue 3 and Vite
- **Local server:** Node.js and Express
- **Storage:** SQLite, in a file on your own computer
- **Transcripts:** YouTube captions, with Whisper as a fallback when a video has none
- **Speaking notes:** a local model running in LM Studio, so no paid API is needed

## Running it

You need Node.js 24 or newer.

```sh
npm install
npm run setup   # downloads yt-dlp, which reads video details and captions
npm run dev
```

Then open http://localhost:5180.

Your library is saved in `.youtube-research-library` in your home folder. To use another folder, set the `LIBRARY_DIR` environment variable.

Run the tests with `npm test`.

## Roadmap

- [x] App skeleton
- [x] Library storage
- [ ] Import videos and playlists, with a review step
- [ ] Transcripts
- [ ] Speaking notes with timestamps
- [ ] Progress and status of ongoing work
- [ ] Editor with video playback
- [ ] Copy and export
- [ ] Settings and service connections
- [ ] Protection against accidental deletion and overwriting
