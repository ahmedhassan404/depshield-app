'use strict';

const mongoose = require('mongoose');
const Graph = require('../../models/Graph');
const Scan = require('../../models/Scan');
const { appendHistoryLog } = require('../scanning/history');

function graphKeyFromScan(s) {
    const m = (s.reportLinks?.graphJson || '').match(/\/api\/graphs\/([^/?#]+)/);
    return m ? m[1] : null;
}

function formatScan(s) {
    const graphKey = graphKeyFromScan(s);
    const proj = s.projectId && typeof s.projectId === 'object' ? s.projectId : null;
    const highRiskPackages = s.highRiskCount || 0;
    const suspicious = s.mediumRiskCount || 0;
    const safe = Math.max(0, (s.dependencyCount || 0) - highRiskPackages - suspicious - (s.lowRiskCount || 0));
    return {
        scanId: s._id.toString(),
        userId: s.userId.toString(),
        projectId: graphKey || (proj?._id ? String(proj._id) : String(s.projectId)),
        mongoProjectId: proj?._id ? String(proj._id) : String(s.projectId),
        timestamp: s.createdAt,
        dependencyCount: s.dependencyCount,
        highRiskCount: s.highRiskCount,
        mediumRiskCount: s.mediumRiskCount,
        lowRiskCount: s.lowRiskCount,
        overallScore: s.overallScore,
        status: s.status,
        reportLinks: s.reportLinks || {},
        riskSummary: {
            highRiskPackages,
            suspicious,
            safe,
        },
        projectName: proj?.name || null,
        sourceFilename: null,
        fileType: s.fileType || null,
        scanType: s.scanType || null,
        errorMessage: null,
    };
}

async function getUserHistory(userId) {
    const [graphs, scans] = await Promise.all([
        Graph.find({ ownerId: userId }).sort({ createdAt: -1 }).lean(),
        Scan.find({ userId })
            .sort({ createdAt: -1 })
            .populate('projectId', 'name description')
            .lean(),
    ]);

    const projectMap = new Map();

    for (const g of graphs) {
        const groupKey = g.metadata && g.metadata.mongoProjectId ? String(g.metadata.mongoProjectId) : g.projectId;
        if (!projectMap.has(groupKey)) {
            projectMap.set(groupKey, {
                projectId: g.projectId,
                projectName: g.projectName,
                fileType: g.fileType,
                createdAt: g.createdAt,
                uploadedFiles: g.fileType ? [g.fileType] : [],
                scans: [],
            });
        }
    }

    for (const s of scans) {
        const mongoId = s.projectId && s.projectId._id ? String(s.projectId._id) : (typeof s.projectId === 'string' ? s.projectId : null);
        const gKey = graphKeyFromScan(s);
        
        const groupKey = mongoId || gKey || String(s._id);
        
        let p = projectMap.get(groupKey);
        
        // Discovered legacy graph fallback
        if (!p && gKey) {
            p = projectMap.get(gKey);
        }

        if (!p) {
            const projName = (typeof s.projectId === 'object' && s.projectId?.name) || 'Untitled Project';
            p = {
                projectId: gKey || groupKey,
                projectName: projName,
                fileType: s.fileType || null,
                createdAt: s.createdAt,
                uploadedFiles: [],
                scans: [],
            };
            projectMap.set(groupKey, p);
        }

        p.scans.push(formatScan(s));
        
        const projName = typeof s.projectId === 'object' ? s.projectId?.name : null;
        if (projName && p.projectName === 'Untitled Project') {
            p.projectName = projName;
        }
    }

    for (const p of projectMap.values()) {
        p.scans.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
        // Ensure bucket's primary projectId points to the most recent scan's graph so "Open in dashboard" works directly
        if (p.scans.length > 0) {
            p.projectId = p.scans[0].projectId || p.projectId;
        }
    }

    const projects = Array.from(projectMap.values()).sort(
        (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
    );

    return { projects };
}

async function getProjectHistory(userId, projectId) {
    const isMongoId = mongoose.Types.ObjectId.isValid(projectId);
    
    // Find the graph either by UUID or mongo project ID
    const graphQuery = isMongoId 
        ? { 'metadata.mongoProjectId': projectId, ownerId: userId }
        : { projectId, ownerId: userId };
        
    const graph = await Graph.findOne(graphQuery).sort({ createdAt: -1 }).lean();
    
    // Find the scans either by Mongo project ID or graphJson UUID
    const scanQuery = isMongoId
        ? { userId, projectId }
        : { userId, 'reportLinks.graphJson': `/api/graphs/${projectId}` };

    const scans = await Scan.find(scanQuery)
        .sort({ createdAt: -1 })
        .populate('projectId', 'name description')
        .lean();

    if (!graph && scans.length === 0) {
        return { ok: false, code: 'NOT_FOUND' };
    }

    return {
        ok: true,
        project: graph
            ? {
                projectId: graph.projectId,
                projectName: graph.projectName,
                fileType: graph.fileType,
                createdAt: graph.createdAt,
                uploadedFiles: graph.fileType ? [graph.fileType] : [],
                metadata: graph.metadata || {},
            }
            : {
                projectId,
                projectName: scans[0]?.projectId?.name || 'Untitled Project',
                fileType: null,
                createdAt: scans[0]?.createdAt || null,
                uploadedFiles: [],
                metadata: {},
            },
        scans: scans.map(formatScan),
    };
}

async function appendClientHistoryLog(userId, { actionType, projectId, scanId, metadata }) {
    let scanRef = null;
    if (scanId) {
        if (!mongoose.Types.ObjectId.isValid(scanId)) {
            return { ok: false, code: 'INVALID_SCAN_ID' };
        }
        scanRef = new mongoose.Types.ObjectId(scanId);
    }
    const log = await appendHistoryLog({
        userId,
        actionType,
        projectId: projectId || null,
        scanId: scanRef,
        metadata,
    });
    return {
        ok: true,
        log: {
            id: log._id.toString(),
            actionType: log.actionType,
            createdAt: log.createdAt,
        },
    };
}

module.exports = {
    getUserHistory,
    getProjectHistory,
    appendClientHistoryLog,
};
