const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;

// CORS enable karo — warna dashboard website (Netlify ya kahin aur se)
// fetch() call karte waqt "Failed to fetch" error dega
app.use(cors());

// uploads folder agar nahi hai to bana do
const uploadDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir);
}

// File storage setup — unique naam se save hogi har photo
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        const uniqueName = `capture_${Date.now()}.jpg`;
        cb(null, uniqueName);
    }
});

const upload = multer({ storage: storage });

// Health check route — browser mein khol ke check kar sakte ho server chal raha hai ya nahi
app.get('/', (req, res) => {
    res.send('Anti-theft upload server is running.');
});

// Upload route — app isi pe photo bhejegi
app.post('/upload', upload.single('photo'), (req, res) => {
    if (!req.file) {
        return res.status(400).json({ status: 'error', message: 'No file received' });
    }
    console.log('Photo received:', req.file.filename);
    res.json({ status: 'success', file: req.file.filename });
});

// Saari uploaded photos dekhne ke liye (list) — live.jpg ko list mein mat dikhao
app.get('/photos', (req, res) => {
    fs.readdir(uploadDir, (err, files) => {
        if (err) return res.status(500).json({ error: 'Could not list files' });
        const filtered = files.filter((f) => f !== 'live.jpg');
        res.json({ files: filtered });
    });
});

// ─── Live preview ──────────────────────────────────────────
// Phone har 1.5 second mein frame yahan bhejta hai — hamesha
// "live.jpg" naam se overwrite hoti hai (alag file nahi banti)
const liveUpload = multer({ storage: multer.memoryStorage() });

app.post('/live-preview', liveUpload.single('photo'), (req, res) => {
    if (!req.file) {
        return res.status(400).json({ status: 'error', message: 'No file received' });
    }
    fs.writeFile(path.join(uploadDir, 'live.jpg'), req.file.buffer, (err) => {
        if (err) return res.status(500).json({ status: 'error' });
        res.json({ status: 'success' });
    });
});

// Dashboard yahan se baar-baar fetch karega live frame dekhne ke liye
app.get('/live-preview', (req, res) => {
    const filePath = path.join(uploadDir, 'live.jpg');
    if (!fs.existsSync(filePath)) {
        return res.status(404).send('No live preview yet');
    }
    res.sendFile(filePath);
});

// Ek specific photo view karne ke liye
app.use('/uploads', express.static(uploadDir));

// Ek photo delete karne ke liye
app.delete('/photos/:filename', (req, res) => {
    // path.basename() se filename sanitize karo — folder traversal (../) se bachne ke liye
    const safeName = path.basename(req.params.filename);
    const filePath = path.join(uploadDir, safeName);

    fs.unlink(filePath, (err) => {
        if (err) {
            return res.status(404).json({ status: 'error', message: 'File not found' });
        }
        console.log('Photo deleted:', safeName);
        res.json({ status: 'success', file: safeName });
    });
});

// Saari photos ek saath delete karne ke liye
app.delete('/photos', (req, res) => {
    fs.readdir(uploadDir, (err, files) => {
        if (err) return res.status(500).json({ status: 'error', message: 'Could not list files' });

        let deleted = 0;
        if (files.length === 0) {
            return res.json({ status: 'success', deleted: 0 });
        }

        files.forEach((file) => {
            fs.unlink(path.join(uploadDir, file), () => {
                deleted++;
                if (deleted === files.length) {
                    console.log(`${deleted} photos deleted`);
                    res.json({ status: 'success', deleted });
                }
            });
        });
    });
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
