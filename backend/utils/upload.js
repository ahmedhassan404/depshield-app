const fs = require('fs');
const multer = require('multer');
const path = require('path');

const uploadsDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
    destination(req, file, cb) {
        cb(null, path.join(__dirname, '../uploads/'));
    },
    filename(req, file, cb) {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
        cb(null, uniqueSuffix + '-' + file.originalname);
    },
});

const allowedExt = /\.(json|lock|ya?ml)$/i;

function fileFilter(req, file, cb) {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const extOk = allowedExt.test(file.originalname || '');
    const mime = file.mimetype || '';
    const mimeOk =
        /(application\/json|text\/json|application\/.*\+json|text\/plain|application\/octet-stream|application\/x-yaml|text\/yaml|text\/x-yaml)/i.test(
            mime
        ) || mime === '';

    if (extOk && mimeOk) {
        return cb(null, true);
    }
    return cb(new Error('Unsupported file type. Use package.json, lockfiles (.lock), or yaml.'));
}

const upload = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter,
});

module.exports = upload;
