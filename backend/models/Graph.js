const mongoose = require('mongoose');

// ── Sub-schemas ──────────────────────────────────────────────────────────────

const nodeSchema = new mongoose.Schema({
    id: {
        type: String,
        required: [true, 'Node id is required'],
        trim: true
    },
    /** Logical npm package name (resolver sets this; lockfile graphs may omit) */
    name: {
        type: String,
        trim: true,
    },
    label: {
        type: String,
        trim: true,
        maxlength: [200, 'Label cannot exceed 200 characters']
    },
    status: {
        type: String,
        enum: {
            values: ['safe', 'vulnerable', 'unknown'],
            message: '{VALUE} is not a valid node status'
        },
        default: 'unknown'
    },
    color: {
        type: String,
        trim: true
    },
    size: {
        type: Number,
        min: [0, 'Size cannot be negative']
    },
    font: {
        type: mongoose.Schema.Types.Mixed,
        default: {}
    },
    type: {
        type: String,
        trim: true
    },
    version: {
        type: String,
        trim: true,
        maxlength: [200, 'Version string too long'],
    },
    metadata: {
        type: mongoose.Schema.Types.Mixed,
        default: {}
    },
    /** OSV/GHSA-shaped records from vulnerabilityScanner (persisted) */
    vulns: {
        type: [mongoose.Schema.Types.Mixed],
        default: undefined,
    },
    analysis_meta: {
        type: mongoose.Schema.Types.Mixed,
        default: undefined,
    },
    anomalyScore: { type: Number, default: undefined },
    riskScore: { type: Number, min: 0, max: 100, default: undefined },
    riskLevel: { type: String, trim: true, default: undefined },
    explanation: {
        type: mongoose.Schema.Types.Mixed,
        default: undefined,
    },
}, { _id: false }); // avoid generating _id for every node


const edgeSchema = new mongoose.Schema({
    from: {
        type: String,
        required: [true, 'Edge "from" is required'],
        trim: true
    },
    to: {
        type: String,
        required: [true, 'Edge "to" is required'],
        trim: true
    },
    label: {
        type: String,
        trim: true
    },
    arrows: {
        type: String,
        trim: true
    },
    color: {
        type: mongoose.Schema.Types.Mixed
    },
    width: {
        type: Number,
        min: [0, 'Width cannot be negative']
    },
    type: {
        type: String,
        enum: {
            values: ['direct', 'direct-root', 'transitive'],
            message: '{VALUE} is not a valid edge type'
        }
    }
}, { _id: false });


// ── Root schema ──────────────────────────────────────────────────────────────

const graphSchema = new mongoose.Schema({

    ownerId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        index: true,
        default: null,
    },

    projectId: {
        type: String,
        trim: true,
        maxlength: [100, 'Project ID cannot exceed 100 characters'],
        index: true  // fast lookups by project
    },
    projectName: {
        type: String,
        default: 'Untitled Project',
        trim: true,
        minlength: [1, 'Project name cannot be empty'],
        maxlength: [200, 'Project name cannot exceed 200 characters']
    },
    fileType: {
        type: String,
        enum: {
            values: ['package.json', 'package-lock.json', 'yarn.lock', 'pnpm-lock.yaml', 'package.json-resolved'],
            message: '{VALUE} is not a supported file type'
        },
        default: 'package-lock.json'
    },
    version: {
        type: String,
        default: '0.0.0',
        trim: true,
        validate: {
            validator: (v) => !v || v === 'unknown' || /^\d+\.\d+\.\d+([-.].*)?$/.test(v),
            message: (p) => `${p.value} is not a valid semver version (e.g. 1.0.0)`
        }
    },

    nodes: {
        type: [nodeSchema],
        default: []
    },
    edges: {
        type: [edgeSchema],
        default: []
    },

    summary: {
        nodes: {
            total: { type: Number, default: 0, min: 0 },
            vulnerable: { type: Number, default: 0, min: 0 },
            safe: { type: Number, default: 0, min: 0 },
            unknown: { type: Number, default: 0, min: 0 }
        },
        edges: {
            total: { type: Number, default: 0, min: 0 },
            direct: { type: Number, default: 0, min: 0 },
            transitive: { type: Number, default: 0, min: 0 }
        },
        fileType: { type: String, trim: true },
        directDependencies: { type: Number, default: 0, min: 0 },
        totalPackages: { type: Number, default: 0, min: 0 }
    },

    metadata: {
        type: mongoose.Schema.Types.Mixed,
        default: {}
    }

}, {
    timestamps: true,   // auto-manages createdAt + updatedAt — no need to define them manually
    versionKey: false
});


// Validation errors are handled centrally by the error handler middleware.



module.exports = mongoose.models.Graph || mongoose.model('Graph', graphSchema);