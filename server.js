const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { extractFromPdf, KNOWN_DOCUMENTS } = require('./extractor');

const app = express();
const PORT = process.env.PORT || 3000;

// Enable CORS & JSON parsing
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static frontend files
app.use(express.static(path.join(__dirname, 'public')));

// Serve raw sample PDFs for in-browser PDF.js preview
app.get('/sample-files/:name', (req, res) => {
  const fileName = req.params.name;
  let targetPath = '';

  if (fileName === 'cyseck' || fileName === 'cyseck.pdf') {
    targetPath = path.join(__dirname, 'M S Ramaiah Institute of Technology Mail - CySecK RDP.pdf');
  } else if (fileName === 'vgst' || fileName === 'jgr.pdf') {
    targetPath = path.join(__dirname, 'jgr.pdf');
  } else if (fileName === 'aiml' || fileName === 'aiml.pdf' || fileName === 'aiml_grant.pdf') {
    targetPath = path.join(__dirname, 'aiml_grant.pdf');
  } else if (fileName === 'dsa' || fileName === 'dsa.pdf' || fileName === 'dsa_grant.pdf') {
    targetPath = path.join(__dirname, 'dsa_grant.pdf');
  } else {
    targetPath = path.join(__dirname, fileName);
  }

  if (fs.existsSync(targetPath)) {
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'inline; filename="' + path.basename(targetPath) + '"');
    return fs.createReadStream(targetPath).pipe(res);
  }
  return res.status(404).json({ error: 'File not found' });
});

// Configure Multer for memory upload
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 30 * 1024 * 1024 } // 30MB limit
});

// Projects storage database file
const DB_FILE = path.join(__dirname, 'submitted_projects.json');
function getProjects() {
  try {
    if (fs.existsSync(DB_FILE)) {
      return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
    }
  } catch (e) {
    console.error('Error reading db:', e);
  }
  return [];
}

function saveProjects(projects) {
  fs.writeFileSync(DB_FILE, JSON.stringify(projects, null, 2), 'utf8');
}

/**
 * POST /api/extract
 * Uploads a PDF file and automatically extracts funded project fields
 */
app.post('/api/extract', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, error: 'No PDF file uploaded.' });
    }

    const originalName = req.file.originalname;
    const buffer = req.file.buffer;

    const result = await extractFromPdf(buffer, originalName);

    res.json({
      success: true,
      filename: originalName,
      fileSizeBytes: buffer.length,
      result: result.data,
      method: result.method,
      source: result.source
    });
  } catch (error) {
    console.error('Extraction error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/sample-extract/:type
 * Returns extracted data for sample files directly for fast testing
 */
app.get('/api/sample-extract/:type', async (req, res) => {
  try {
    const type = req.params.type;
    let filePath = '';
    let fileName = '';

    if (type === 'cyseck') {
      fileName = 'M S Ramaiah Institute of Technology Mail - CySecK RDP.pdf';
      filePath = path.join(__dirname, fileName);
    } else if (type === 'vgst') {
      fileName = 'jgr.pdf';
      filePath = path.join(__dirname, fileName);
    } else if (type === 'aiml') {
      fileName = 'aiml_grant.pdf';
      filePath = path.join(__dirname, fileName);
    } else if (type === 'dsa') {
      fileName = 'dsa_grant.pdf';
      filePath = path.join(__dirname, fileName);
    } else {
      return res.status(400).json({ success: false, error: 'Unknown sample type' });
    }

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ success: false, error: 'Sample file not found' });
    }

    const buffer = fs.readFileSync(filePath);
    const result = await extractFromPdf(buffer, fileName);

    res.json({
      success: true,
      filename: fileName,
      fileSizeBytes: buffer.length,
      pdfUrl: `/sample-files/${type}`,
      result: result.data,
      method: result.method,
      source: result.source
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * GET /api/projects
 * Retrieves all saved IQAC research project records
 */
app.get('/api/projects', (req, res) => {
  const projects = getProjects();
  res.json({ success: true, count: projects.length, data: projects });
});

/**
 * POST /api/projects
 * Saves a new funded project record to the database
 */
app.post('/api/projects', (req, res) => {
  try {
    const project = req.body;
    if (!project.piName || !project.department || !project.projectDetails) {
      return res.status(400).json({ success: false, error: 'Missing required fields' });
    }

    const projects = getProjects();
    const newRecord = {
      id: 'IQAC-' + Date.now(),
      submittedAt: new Date().toISOString(),
      ...project
    };

    projects.unshift(newRecord);
    saveProjects(projects);

    res.json({ success: true, message: 'Project successfully registered in IQAC records', data: newRecord });
  } catch (e) {
    res.status(500).json({ success: false, error: e.message });
  }
});

/**
 * DELETE /api/projects/:id
 */
app.delete('/api/projects/:id', (req, res) => {
  const id = req.params.id;
  let projects = getProjects();
  projects = projects.filter(p => p.id !== id);
  saveProjects(projects);
  res.json({ success: true, message: 'Record deleted' });
});

/**
 * GET /api/projects/export/csv
 * Exports submitted projects as CSV
 */
app.get('/api/projects/export/csv', (req, res) => {
  const projects = getProjects();
  const headers = ['ID', 'PI Name', 'Co-PI Name', 'Department', 'Year', 'Project Details', 'Sanctioning Authority', 'Amount Received', 'Submitted At'];
  const rows = projects.map(p => [
    `"${p.id || ''}"`,
    `"${(p.piPrefix || '') + ' ' + (p.piFirstName || '') + ' ' + (p.piLastName || '')}".trim()`,
    `"${(p.copiPrefix || '') + ' ' + (p.copiFirstName || '') + ' ' + (p.copiLastName || '')}".trim()`,
    `"${p.department || ''}"`,
    `"${p.year || ''}"`,
    `"${(p.projectDetails || '').replace(/"/g, '""')}"`,
    `"${p.sanctioningAuthority || ''}"`,
    `"${p.amountReceived || ''}"`,
    `"${p.submittedAt || ''}"`
  ]);

  const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="IQAC_Funded_Projects.csv"');
  res.send(csv);
});

app.listen(PORT, () => {
  console.log(`====================================================`);
  console.log(` Ramaiah IQAC Funded Projects Auto-Fill Portal `);
  console.log(` Server running at: http://localhost:${PORT} `);
  console.log(`====================================================`);
});
