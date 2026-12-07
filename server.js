const express = require('express');
const multer  = require('multer');
const path    = require('path');
const fs      = require('fs');
const cors    = require('cors');

const app  = express();
const PORT = process.env.PORT || 3000;

app.use(cors());

const uploadDir = path.join(__dirname, 'uploads');
const mediaDir  = path.join(__dirname, 'media');
[uploadDir, mediaDir].forEach(d => { if (!fs.existsSync(d)) fs.mkdirSync(d); });

// ─── Photo storage ────────────────────────────────────────────────────────
const photoStorage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadDir),
    filename:    (req, file, cb) => cb(null, file.originalname || `capture_${Date.now()}.jpg`)
});
const upload = multer({ storage: photoStorage });

// ─── Media storage (video/audio) ──────────────────────────────────────────
const mediaStorage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, mediaDir),
    filename:    (req, file, cb) => cb(null, file.originalname || `media_${Date.now()}`)
});
const uploadMedia = multer({ storage: mediaStorage, limits: { fileSize: 100 * 1024 * 1024 } }); // 100MB max

// ─── Live preview (memory) ────────────────────────────────────────────────
const liveUpload = multer({ storage: multer.memoryStorage() });

// Health check
app.get('/', (req, res) => res.send('Anti-theft server is running.'));

// ─── Photos ───────────────────────────────────────────────────────────────
app.post('/upload', upload.single('photo'), (req, res) => {
    if (!req.file) return res.status(400).json({ status: 'error', message: 'No file' });
    console.log('Photo:', req.file.filename);
    res.json({ status: 'success', file: req.file.filename });
});

app.get('/photos', (req, res) => {
    fs.readdir(uploadDir, (err, files) => {
        if (err) return res.status(500).json({ error: 'Could not list' });
        res.json({ files: files.filter(f => f !== 'live.jpg') });
    });
});

app.use('/uploads', express.static(uploadDir));

app.delete('/photos/:filename', (req, res) => {
    const name = path.basename(req.params.filename);
    fs.unlink(path.join(uploadDir, name), err => {
        if (err) return res.status(404).json({ status: 'error' });
        res.json({ status: 'success' });
    });
});

app.delete('/photos', (req, res) => {
    fs.readdir(uploadDir, (err, files) => {
        if (err) return res.status(500).json({ status: 'error' });
        const toDelete = files.filter(f => f !== 'live.jpg');
        if (!toDelete.length) return res.json({ status: 'success', deleted: 0 });
        let done = 0;
        toDelete.forEach(f => fs.unlink(path.join(uploadDir, f), () => {
            if (++done === toDelete.length) res.json({ status: 'success', deleted: done });
        }));
    });
});

// ─── Media (video + audio) ────────────────────────────────────────────────
app.post('/upload-media', uploadMedia.single('file'), (req, res) => {
    if (!req.file) return res.status(400).json({ status: 'error', message: 'No file' });
    console.log('Media received:', req.file.filename, `(${Math.round(req.file.size/1024)}KB)`);
    res.json({ status: 'success', file: req.file.filename });
});

app.get('/media', (req, res) => {
    fs.readdir(mediaDir, (err, files) => {
        if (err) return res.status(500).json({ error: 'Could not list' });
        const result = files.map(f => ({
            name: f,
            type: f.endsWith('.mp4') && f.startsWith('video') ? 'video'
                : f.endsWith('.m4a') || f.startsWith('audio') ? 'audio' : 'unknown',
            url: `/media-files/${f}`
        }));
        res.json({ files: result.reverse() });
    });
});

app.use('/media-files', express.static(mediaDir));

app.delete('/media/:filename', (req, res) => {
    const name = path.basename(req.params.filename);
    fs.unlink(path.join(mediaDir, name), err => {
        if (err) return res.status(404).json({ status: 'error' });
        res.json({ status: 'success' });
    });
});

// ─── Live preview ─────────────────────────────────────────────────────────
app.post('/live-preview', liveUpload.single('photo'), (req, res) => {
    if (!req.file) return res.status(400).json({ status: 'error' });
    fs.writeFile(path.join(uploadDir, 'live.jpg'), req.file.buffer, err => {
        if (err) return res.status(500).json({ status: 'error' });
        res.json({ status: 'success' });
    });
});

app.get('/live-preview', (req, res) => {
    const f = path.join(uploadDir, 'live.jpg');
    if (!fs.existsSync(f)) return res.status(404).send('No live preview yet');
    res.sendFile(f);
});

app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
