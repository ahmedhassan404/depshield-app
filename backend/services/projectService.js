const Project = require('../models/Project');

async function createProject(userId, { name, description }) {
  if (!name || String(name).trim() === '') {
    return { ok: false, code: 'NAME_REQUIRED' };
  }
  const doc = await Project.create({
    userId,
    name: String(name).trim(),
    description: description != null ? String(description) : '',
  });
  return {
    ok: true,
    project: {
      id: doc._id.toString(),
      name: doc.name,
      description: doc.description,
      lastScanId: doc.lastScanId?.toString() || null,
      createdAt: doc.createdAt,
    },
  };
}

async function listProjectsForUser(userId) {
  const projects = await Project.find({ userId }).sort({ updatedAt: -1 }).lean();
  return {
    projects: projects.map((p) => ({
      id: p._id.toString(),
      name: p.name,
      description: p.description,
      lastScanId: p.lastScanId ? String(p.lastScanId) : null,
      createdAt: p.createdAt,
      updatedAt: p.updatedAt,
    })),
  };
}

module.exports = {
  createProject,
  listProjectsForUser,
};
