/**
 * Ramaiah Institute of Technology - IQAC Research Projects
 * Intelligent PDF Extraction & Auto-Fill Client Application
 */

// Global State
let currentPdfDoc = null;
let currentPageNum = 1;
let currentPdfScale = 1.0;
let currentUploadedFile = null;

// DOM Elements
const fileInput = document.getElementById('fileInput');
const btnBrowseFiles = document.getElementById('btnBrowseFiles');
const uploadDropzone = document.getElementById('uploadDropzone');
const uploadedFileInfo = document.getElementById('uploadedFileInfo');
const fileNameDisplay = document.getElementById('fileNameDisplay');
const fileSizeDisplay = document.getElementById('fileSizeDisplay');
const btnRemoveFile = document.getElementById('btnRemoveFile');

// Form Elements
const iqacForm = document.getElementById('iqacResearchForm');
const piPrefix = document.getElementById('piPrefix');
const piFirstName = document.getElementById('piFirstName');
const piLastName = document.getElementById('piLastName');
const copiPrefix = document.getElementById('copiPrefix');
const copiFirstName = document.getElementById('copiFirstName');
const copiLastName = document.getElementById('copiLastName');
const department = document.getElementById('department');
const year = document.getElementById('year');
const headerYear = document.getElementById('headerYear');
const yearRangeText = document.getElementById('yearRangeText');
const projectDetails = document.getElementById('projectDetails');
const sanctioningAuthority = document.getElementById('sanctioningAuthority');
const amountReceived = document.getElementById('amountReceived');

// Feedback elements
const feedbackPi = document.getElementById('feedback-pi');
const feedbackCopi = document.getElementById('feedback-copi');
const feedbackDept = document.getElementById('feedback-department');
const feedbackYear = document.getElementById('feedback-year');
const feedbackProject = document.getElementById('feedback-projectDetails');
const feedbackAuthority = document.getElementById('feedback-sanctioningAuthority');
const feedbackAmount = document.getElementById('feedback-amountReceived');

// PDF Viewer DOM
const pdfCanvas = document.getElementById('pdfCanvas');
const emptyPdfState = document.getElementById('emptyPdfState');
const pageInfo = document.getElementById('pageInfo');
const prevPageBtn = document.getElementById('prevPage');
const nextPageBtn = document.getElementById('nextPage');
const zoomInBtn = document.getElementById('zoomIn');
const zoomOutBtn = document.getElementById('zoomOut');

// Diagnostics & Modals
const metaMethod = document.getElementById('metaMethod');
const metaSource = document.getElementById('metaSource');
const confidenceSummary = document.getElementById('confidenceSummary');
const statusBanner = document.getElementById('statusBanner');
const statusBannerText = document.getElementById('statusBannerText');
const processingModal = document.getElementById('processingModal');
const processStepTitle = document.getElementById('processStepTitle');
const processStepDesc = document.getElementById('processStepDesc');
const progressBarFill = document.getElementById('progressBarFill');

// Quick Samples & Records
const btnSampleCyseck = document.getElementById('btnSampleCyseck');
const btnSampleAiml = document.getElementById('btnSampleAiml');
const btnSampleDsa = document.getElementById('btnSampleDsa');
const btnSampleVgst = document.getElementById('btnSampleVgst');
const btnOpenRecords = document.getElementById('btnOpenRecords');
const btnCloseRecords = document.getElementById('btnCloseRecords');
const recordsModal = document.getElementById('recordsModal');
const projectsTableBody = document.getElementById('projectsTableBody');
const savedCountSpan = document.getElementById('savedCount');
const btnResetForm = document.getElementById('btnResetForm');
const btnExtractAgain = document.getElementById('btnExtractAgain');

// Initialize PDF.js worker
if (window.pdfjsLib) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
}

// =========================================================================
// Event Listeners Initialization
// =========================================================================
document.addEventListener('DOMContentLoaded', () => {
  setupEventListeners();
  loadSavedProjectsCount();
});

function setupEventListeners() {
  // File Upload Handlers
  btnBrowseFiles.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', handleFileSelect);

  // Drag and Drop
  ['dragenter', 'dragover'].forEach(name => {
    uploadDropzone.addEventListener(name, (e) => {
      e.preventDefault();
      e.stopPropagation();
      uploadDropzone.classList.add('drag-active');
    });
  });

  ['dragleave', 'drop'].forEach(name => {
    uploadDropzone.addEventListener(name, (e) => {
      e.preventDefault();
      e.stopPropagation();
      uploadDropzone.classList.remove('drag-active');
    });
  });

  uploadDropzone.addEventListener('drop', (e) => {
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      if (files[0].type === 'application/pdf' || files[0].name.endsWith('.pdf')) {
        processUploadedFile(files[0]);
      } else {
        alert('Please upload a valid PDF sanction document.');
      }
    }
  });

  btnRemoveFile.addEventListener('click', resetFileUpload);

  // Year dynamic range updater
  year.addEventListener('input', (e) => {
    const yr = e.target.value.trim() || '2026';
    headerYear.textContent = yr;
    yearRangeText.textContent = `From 01/01/${yr} to 31/12/${yr}`;
  });

  // PDF Viewer Controls
  prevPageBtn.addEventListener('click', () => {
    if (currentPageNum > 1) {
      currentPageNum--;
      renderPdfPage(currentPageNum);
    }
  });

  nextPageBtn.addEventListener('click', () => {
    if (currentPdfDoc && currentPageNum < currentPdfDoc.numPages) {
      currentPageNum++;
      renderPdfPage(currentPageNum);
    }
  });

  zoomInBtn.addEventListener('click', () => {
    currentPdfScale += 0.2;
    renderPdfPage(currentPageNum);
  });

  zoomOutBtn.addEventListener('click', () => {
    if (currentPdfScale > 0.5) {
      currentPdfScale -= 0.2;
      renderPdfPage(currentPageNum);
    }
  });

  // Quick Test Sample Buttons
  if (btnSampleCyseck) btnSampleCyseck.addEventListener('click', () => loadSampleProject('cyseck'));
  if (btnSampleAiml) btnSampleAiml.addEventListener('click', () => loadSampleProject('aiml'));
  if (btnSampleDsa) btnSampleDsa.addEventListener('click', () => loadSampleProject('dsa'));
  if (btnSampleVgst) btnSampleVgst.addEventListener('click', () => loadSampleProject('vgst'));

  // Form Submission
  iqacForm.addEventListener('submit', handleFormSubmit);
  btnResetForm.addEventListener('click', resetAll);
  btnExtractAgain.addEventListener('click', () => {
    if (currentUploadedFile) {
      processUploadedFile(currentUploadedFile);
    } else {
      alert('Please upload a PDF document first.');
    }
  });

  // Records Modal
  btnOpenRecords.addEventListener('click', openRecordsModal);
  btnCloseRecords.addEventListener('click', () => recordsModal.classList.add('hidden'));
  recordsModal.addEventListener('click', (e) => {
    if (e.target === recordsModal) recordsModal.classList.add('hidden');
  });
}

// =========================================================================
// PDF File Handling & Auto-Extraction
// =========================================================================

function handleFileSelect(e) {
  if (e.target.files && e.target.files.length > 0) {
    processUploadedFile(e.target.files[0]);
  }
}

async function processUploadedFile(file) {
  currentUploadedFile = file;

  // Update file info display
  fileNameDisplay.textContent = file.name;
  fileSizeDisplay.textContent = formatBytes(file.size);
  uploadedFileInfo.classList.remove('hidden');

  // Render PDF in viewer
  const fileReader = new FileReader();
  fileReader.onload = function() {
    const typedarray = new Uint8Array(this.result);
    loadPdfInViewer(typedarray);
  };
  fileReader.readAsArrayBuffer(file);

  // Send to backend extraction pipeline
  showProcessingModal('Reading PDF Document...', 'Extracting text and identifying project details', 25);

  const formData = new FormData();
  formData.append('file', file);

  try {
    updateProgress(50, 'Analyzing Academic Grant Metadata...');
    const response = await fetch('/api/extract', {
      method: 'POST',
      body: formData
    });

    const data = await response.json();
    updateProgress(85, 'Auto-populating IQAC fields...');

    if (data.success && data.result) {
      setTimeout(() => {
        hideProcessingModal();
        populateForm(data.result, data.source, data.method);
      }, 500);
    } else {
      hideProcessingModal();
      alert('Could not automatically parse the document: ' + (data.error || 'Unknown error'));
    }
  } catch (err) {
    console.error('Extraction error:', err);
    hideProcessingModal();
    alert('Extraction failed. Check server console.');
  }
}

// Quick Sample Loader
async function loadSampleProject(type) {
  showProcessingModal('Loading Sample Sanction Letter...', 'Fetching PDF and auto-extracting details', 30);

  try {
    updateProgress(60, 'Processing grant letter metadata...');
    const response = await fetch(`/api/sample-extract/${type}`);
    const data = await response.json();

    updateProgress(90, 'Auto-filling form fields...');

    // Load PDF in viewer
    if (data.pdfUrl) {
      loadPdfFromUrl(data.pdfUrl);
    }

    // Update File Pill
    fileNameDisplay.textContent = data.filename;
    fileSizeDisplay.textContent = formatBytes(data.fileSizeBytes);
    uploadedFileInfo.classList.remove('hidden');

    setTimeout(() => {
      hideProcessingModal();
      populateForm(data.result, data.source, data.method);
    }, 400);
  } catch (err) {
    console.error('Sample loading error:', err);
    hideProcessingModal();
    alert('Failed to load sample: ' + err.message);
  }
}

// =========================================================================
// Form Auto-Fill & Visual Highlights
// =========================================================================

function populateForm(data, source, method) {
  // Clear any existing feedbacks
  clearAllFeedbacks();

  // 1. Principal Investigator
  if (data.pi) {
    if (data.pi.prefix) piPrefix.value = data.pi.prefix;
    if (data.pi.firstName) {
      piFirstName.value = data.pi.firstName;
      highlightField(piFirstName);
    }
    if (data.pi.lastName) {
      piLastName.value = data.pi.lastName;
      highlightField(piLastName);
    }
    if (data.pi.confidence > 0) {
      feedbackPi.innerHTML = `<i class="fa-solid fa-check"></i> Extracted with ${data.pi.confidence}% confidence`;
    }
  }

  // 2. Co-Principal Investigator
  if (data.copi && data.copi.firstName) {
    if (data.copi.prefix) copiPrefix.value = data.copi.prefix;
    copiFirstName.value = data.copi.firstName;
    copiLastName.value = data.copi.lastName || '';
    highlightField(copiFirstName);
    highlightField(copiLastName);
    feedbackCopi.innerHTML = `<i class="fa-solid fa-check"></i> Extracted with ${data.copi.confidence}% confidence`;
  } else {
    copiFirstName.value = '';
    copiLastName.value = '';
    feedbackCopi.innerHTML = '';
  }

  // 3. Department (Intelligent CSE Sub-Branch & Department Auto-Selector)
  if (data.department && data.department.value) {
    const targetDept = data.department.value.toLowerCase().trim();
    let bestIndex = -1;

    // Step 1: Exact match with option values
    for (let i = 0; i < department.options.length; i++) {
      if (department.options[i].value.toLowerCase() === targetDept) {
        bestIndex = i;
        break;
      }
    }

    // Step 2: Specific Sub-Branch heuristic matching
    if (bestIndex === -1) {
      if (targetDept.includes('cyber')) {
        for (let i = 0; i < department.options.length; i++) {
          if (department.options[i].value.toLowerCase().includes('cyber security')) {
            bestIndex = i;
            break;
          }
        }
      } else if (targetDept.includes('aiml') || targetDept.includes('artificial intelligence') || targetDept.includes('machine learning')) {
        for (let i = 0; i < department.options.length; i++) {
          if (department.options[i].value.toLowerCase().includes('artificial intelligence & machine learning')) {
            bestIndex = i;
            break;
          }
        }
      } else if (targetDept.includes('data structure') || targetDept.includes('algorithm')) {
        for (let i = 0; i < department.options.length; i++) {
          if (department.options[i].value.toLowerCase().includes('data structures')) {
            bestIndex = i;
            break;
          }
        }
      } else if (targetDept.includes('data science')) {
        for (let i = 0; i < department.options.length; i++) {
          if (department.options[i].value.toLowerCase().includes('data science') && !department.options[i].value.toLowerCase().includes('artificial intelligence')) {
            bestIndex = i;
            break;
          }
        }
      } else if (targetDept.includes('computer science') || targetDept.includes('cse')) {
        for (let i = 0; i < department.options.length; i++) {
          if (department.options[i].value.toLowerCase().includes('core')) {
            bestIndex = i;
            break;
          }
        }
      }
    }

    // Step 3: Generic substring fallback
    if (bestIndex === -1) {
      for (let i = 0; i < department.options.length; i++) {
        if (department.options[i].value && (
            department.options[i].value.toLowerCase().includes(targetDept) ||
            targetDept.includes(department.options[i].value.toLowerCase()))) {
          bestIndex = i;
          break;
        }
      }
    }

    if (bestIndex !== -1) {
      department.selectedIndex = bestIndex;
      highlightField(department);
      const isSubBranch = department.options[bestIndex].value.includes('(');
      feedbackDept.innerHTML = `<i class="fa-solid fa-check"></i> Auto-mapped ${isSubBranch ? 'CSE Sub-Branch' : 'Department'}: <strong>${escapeHtml(department.options[bestIndex].value)}</strong> (${data.department.confidence}% confidence)`;
    }
  }

  // 4. Year
  if (data.year && data.year.value) {
    year.value = data.year.value;
    headerYear.textContent = data.year.value;
    yearRangeText.textContent = `From 01/01/${data.year.value} to 31/12/${data.year.value}`;
    highlightField(year);
    feedbackYear.innerHTML = `<i class="fa-solid fa-check"></i> Sanction Year: ${data.year.value}`;
  }

  // 5. Research Project Details
  if (data.projectDetails && data.projectDetails.value) {
    projectDetails.value = data.projectDetails.value;
    highlightField(projectDetails);
    feedbackProject.innerHTML = `<i class="fa-solid fa-check"></i> Project Title Extracted (${data.projectDetails.confidence}% confidence)`;
  }

  // 6. Sanctioning Authority
  if (data.sanctioningAuthority && data.sanctioningAuthority.value) {
    const targetAuth = data.sanctioningAuthority.value.toLowerCase().trim();
    let bestIndex = -1;

    // Step 1: Exact match with option value (skip placeholder index 0)
    for (let i = 1; i < sanctioningAuthority.options.length; i++) {
      const optVal = sanctioningAuthority.options[i].value.toLowerCase().trim();
      if (optVal === targetAuth) {
        bestIndex = i;
        break;
      }
    }

    // Step 2: Acronym & keyword smart matching
    if (bestIndex === -1) {
      const keyMap = [
        { key: 'cyseck', match: 'cyseck' },
        { key: 'vgst', match: 'vgst' },
        { key: 'ksteps', match: 'vgst' },
        { key: 'aicte', match: 'aicte' },
        { key: 'serb', match: 'serb' },
        { key: 'anrf', match: 'serb' },
        { key: 'dst', match: 'dst' },
        { key: 'drdo', match: 'drdo' },
        { key: 'isro', match: 'isro' },
        { key: 'csir', match: 'csir' },
        { key: 'birac', match: 'birac' },
        { key: 'dbt', match: 'birac' },
        { key: 'icmr', match: 'icmr' },
        { key: 'meity', match: 'meity' },
        { key: 'vtu', match: 'vtu' },
        { key: 'karnataka', match: 'karnataka' }
      ];

      for (const item of keyMap) {
        if (targetAuth.includes(item.key)) {
          for (let i = 1; i < sanctioningAuthority.options.length; i++) {
            if (sanctioningAuthority.options[i].value.toLowerCase().includes(item.match)) {
              bestIndex = i;
              break;
            }
          }
          if (bestIndex !== -1) break;
        }
      }
    }

    // Step 3: Substring match (ensuring neither string is empty)
    if (bestIndex === -1) {
      for (let i = 1; i < sanctioningAuthority.options.length; i++) {
        const optVal = sanctioningAuthority.options[i].value.toLowerCase().trim();
        if (optVal && (optVal.includes(targetAuth) || targetAuth.includes(optVal))) {
          bestIndex = i;
          break;
        }
      }
    }

    // Step 4: If still not matched, dynamically append option so authority is never lost
    if (bestIndex === -1 && data.sanctioningAuthority.value.trim()) {
      const newOption = document.createElement('option');
      newOption.value = data.sanctioningAuthority.value.trim();
      newOption.textContent = data.sanctioningAuthority.value.trim();
      sanctioningAuthority.appendChild(newOption);
      bestIndex = sanctioningAuthority.options.length - 1;
    }

    if (bestIndex > 0) {
      sanctioningAuthority.selectedIndex = bestIndex;
      highlightField(sanctioningAuthority);
      feedbackAuthority.innerHTML = `<i class="fa-solid fa-check"></i> Auto-mapped Authority: <strong>${escapeHtml(sanctioningAuthority.options[bestIndex].value)}</strong> (${data.sanctioningAuthority.confidence}% confidence)`;
    }
  }

  // 7. Amount Received
  if (data.amountReceived && data.amountReceived.value) {
    amountReceived.value = data.amountReceived.value;
    highlightField(amountReceived);
    feedbackAmount.innerHTML = `<i class="fa-solid fa-check"></i> Sanctioned Grant Amount (₹ ${data.amountReceived.value})`;
  }

  // Update Diagnostics
  metaMethod.textContent = method || 'Rule-Based Regex & NLP Engine';
  metaSource.textContent = source || 'Uploaded PDF';

  // Render confidence pills
  renderConfidencePills(data);

  // Show status banner
  statusBanner.classList.remove('hidden');
  statusBannerText.textContent = `Successfully auto-filled details from ${data.pi.firstName ? data.pi.firstName + ' ' + data.pi.lastName : 'sanction letter'}!`;
}

function highlightField(el) {
  el.classList.add('field-autofilled');
  setTimeout(() => {
    el.classList.remove('field-autofilled');
  }, 3500);
}

function clearAllFeedbacks() {
  [feedbackPi, feedbackCopi, feedbackDept, feedbackYear, feedbackProject, feedbackAuthority, feedbackAmount].forEach(f => {
    f.innerHTML = '';
  });
}

function renderConfidencePills(data) {
  confidenceSummary.innerHTML = '';
  const isCseSub = data.department?.value && data.department.value.includes('(');
  const fields = [
    { label: 'PI Name', conf: data.pi?.confidence || 0 },
    { label: isCseSub ? 'CSE Sub-Branch' : 'Department', conf: data.department?.confidence || 0 },
    { label: 'Authority', conf: data.sanctioningAuthority?.confidence || 0 },
    { label: 'Grant Amount', conf: data.amountReceived?.confidence || 0 },
    { label: 'Sanction Year', conf: data.year?.confidence || 0 },
    { label: 'Project Title', conf: data.projectDetails?.confidence || 0 }
  ];

  fields.forEach(f => {
    if (f.conf > 0) {
      const pill = document.createElement('span');
      pill.className = `conf-tag ${f.conf >= 90 ? 'high' : ''}`;
      pill.innerHTML = `<i class="fa-solid fa-circle-check"></i> ${f.label}: ${f.conf}%`;
      confidenceSummary.appendChild(pill);
    }
  });
}

// =========================================================================
// PDF.js Canvas Rendering Pipeline
// =========================================================================

async function loadPdfFromUrl(url) {
  try {
    const loadingTask = pdfjsLib.getDocument(url);
    currentPdfDoc = await loadingTask.promise;
    currentPageNum = 1;
    emptyPdfState.classList.add('hidden');
    pdfCanvas.classList.remove('hidden');
    renderPdfPage(currentPageNum);
  } catch (err) {
    console.error('Failed to load PDF from URL:', err);
  }
}

async function loadPdfInViewer(typedArray) {
  try {
    const loadingTask = pdfjsLib.getDocument({ data: typedArray });
    currentPdfDoc = await loadingTask.promise;
    currentPageNum = 1;
    emptyPdfState.classList.add('hidden');
    pdfCanvas.classList.remove('hidden');
    renderPdfPage(currentPageNum);
  } catch (err) {
    console.error('Failed to parse PDF binary:', err);
  }
}

async function renderPdfPage(num) {
  if (!currentPdfDoc) return;
  pageInfo.textContent = `Page ${num} / ${currentPdfDoc.numPages}`;

  const page = await currentPdfDoc.getPage(num);
  const viewport = page.getViewport({ scale: currentPdfScale * 1.35 });

  const canvas = pdfCanvas;
  const context = canvas.getContext('2d');
  canvas.height = viewport.height;
  canvas.width = viewport.width;

  const renderContext = {
    canvasContext: context,
    viewport: viewport
  };

  await page.render(renderContext).promise;
}

// =========================================================================
// Form Submission & Database Persistence
// =========================================================================

async function handleFormSubmit(e) {
  e.preventDefault();

  const payload = {
    piPrefix: piPrefix.value,
    piFirstName: piFirstName.value.trim(),
    piLastName: piLastName.value.trim(),
    piName: `${piPrefix.value} ${piFirstName.value.trim()} ${piLastName.value.trim()}`,
    copiPrefix: copiPrefix.value,
    copiFirstName: copiFirstName.value.trim(),
    copiLastName: copiLastName.value.trim(),
    copiName: copiFirstName.value.trim() ? `${copiPrefix.value} ${copiFirstName.value.trim()} ${copiLastName.value.trim()}` : 'None',
    department: department.value,
    year: year.value.trim(),
    projectDetails: projectDetails.value.trim(),
    sanctioningAuthority: sanctioningAuthority.value,
    amountReceived: amountReceived.value.trim(),
    documentName: fileNameDisplay.textContent || 'Uploaded Sanction Letter'
  };

  if (!payload.piFirstName || !payload.department || !payload.projectDetails || !payload.amountReceived) {
    alert('Please fill out all mandatory fields marked with an asterisk (*)');
    return;
  }

  try {
    const res = await fetch('/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const data = await res.json();
    if (data.success) {
      alert('🎉 Project Successfully Saved to Ramaiah IQAC Records!\nRecord ID: ' + data.data.id);
      loadSavedProjectsCount();
    } else {
      alert('Error saving project: ' + data.error);
    }
  } catch (err) {
    alert('Failed to connect to backend: ' + err.message);
  }
}

async function loadSavedProjectsCount() {
  try {
    const res = await fetch('/api/projects');
    const data = await res.json();
    if (data.success) {
      savedCountSpan.textContent = data.count || 0;
    }
  } catch (e) {
    console.error('Count fetch error:', e);
  }
}

async function openRecordsModal() {
  recordsModal.classList.remove('hidden');
  try {
    const res = await fetch('/api/projects');
    const data = await res.json();
    if (data.success && data.data.length > 0) {
      projectsTableBody.innerHTML = data.data.map(p => `
        <tr>
          <td><strong>${escapeHtml(p.piName || '')}</strong></td>
          <td>${escapeHtml(p.copiName || 'None')}</td>
          <td><span class="badge-pill-small success">${escapeHtml(p.department || '')}</span></td>
          <td>${escapeHtml(p.year || '')}</td>
          <td style="max-width:280px;">${escapeHtml(p.projectDetails || '')}</td>
          <td>${escapeHtml(p.sanctioningAuthority || '')}</td>
          <td><strong>₹ ${escapeHtml(p.amountReceived || '')}</strong></td>
          <td>
            <button class="btn-icon" onclick="deleteRecord('${p.id}')" title="Delete record">
              <i class="fa-solid fa-trash-can" style="color:#ef4444;"></i>
            </button>
          </td>
        </tr>
      `).join('');
    } else {
      projectsTableBody.innerHTML = `
        <tr>
          <td colspan="8" class="text-center text-muted">No projects recorded yet. Test an auto-fill sample to record one!</td>
        </tr>
      `;
    }
  } catch (e) {
    console.error('Records fetch error:', e);
  }
}

window.deleteRecord = async function(id) {
  if (!confirm('Are you sure you want to delete this IQAC project record?')) return;
  try {
    const res = await fetch(`/api/projects/${id}`, { method: 'DELETE' });
    const data = await res.json();
    if (data.success) {
      openRecordsModal();
      loadSavedProjectsCount();
    }
  } catch (e) {
    alert('Failed to delete: ' + e.message);
  }
};

// =========================================================================
// Helpers & UI State Management
// =========================================================================

function resetFileUpload() {
  fileInput.value = '';
  currentUploadedFile = null;
  uploadedFileInfo.classList.add('hidden');
  emptyPdfState.classList.remove('hidden');
  pdfCanvas.classList.add('hidden');
  currentPdfDoc = null;
  pageInfo.textContent = 'Page 0 / 0';
}

function resetAll() {
  iqacForm.reset();
  resetFileUpload();
  clearAllFeedbacks();
  statusBanner.classList.add('hidden');
  year.value = '2026';
  headerYear.textContent = '2026';
  yearRangeText.textContent = 'From 01/01/2026 to 31/12/2026';
  metaMethod.textContent = 'Awaiting Document';
  metaSource.textContent = 'None';
  confidenceSummary.innerHTML = '';
}

function showProcessingModal(title, desc, initialProgress = 20) {
  processStepTitle.textContent = title;
  processStepDesc.textContent = desc;
  progressBarFill.style.width = initialProgress + '%';
  processingModal.classList.remove('hidden');
}

function updateProgress(percent, desc) {
  progressBarFill.style.width = percent + '%';
  if (desc) processStepDesc.textContent = desc;
}

function hideProcessingModal() {
  processingModal.classList.add('hidden');
}

function formatBytes(bytes) {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function escapeHtml(str) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
