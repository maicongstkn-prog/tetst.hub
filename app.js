/**
 * MGS Tecnologia - Sistema Completo de Relatórios Fotográficos
 * JavaScript unificado com todas as funcionalidades
 */

// =============================================================================
//    DADOS DA APLICAÇÃO
// =============================================================================
const appData = {
  folders: JSON.parse(localStorage.getItem('mgs-folders')) || [
    {
      id: 'default',
      name: 'Principal',
      reports: []
    }
  ],
  currentReport: JSON.parse(localStorage.getItem('mgs-current-report')) || {
    id: generateId(),
    title: 'Novo Relatório',
    folderId: 'default',
    status: 'draft',
    date: new Date(),
    photos: []
  },
  aiAnalysis: JSON.parse(localStorage.getItem('mgs-ai-analysis')) || {} // Cache para análises IA
};

// =============================================================================
//    FUNÇÕES UTILITÁRIAS
// =============================================================================
function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
}

function saveData() {
   localStorage.setItem('mgs-folders', JSON.stringify(appData.folders));
   localStorage.setItem('mgs-current-report', JSON.stringify(appData.currentReport));
   localStorage.setItem('mgs-ai-analysis', JSON.stringify(appData.aiAnalysis));
}

function formatDate(date) {
  return new Date(date).toLocaleString('pt-BR');
}

function showNotification(message, type = 'info') {
  const notification = document.createElement('div');
  notification.className = `notification ${type}`;
  notification.innerHTML = `<span>${message}</span>`;
  notification.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    padding: 14px 18px;
    background: ${type === 'error' ? '#dc3545' : type === 'success' ? '#28a745' : '#17a2b8'};
    color: #fff;
    border-radius: 8px;
    box-shadow: 0 6px 16px rgba(0,0,0,0.2);
    animation: slideInRight 0.4s ease;
    z-index: 1000;
    font-family: Arial, sans-serif;
    font-size: 14px;
  `;
  document.body.appendChild(notification);
  setTimeout(() => {
    notification.style.animation = 'slideOutRight 0.4s ease';
    setTimeout(() => notification.remove(), 400);
  }, 3000);
}


// =============================================================================
//    GERENCIADOR DO WORKSPACE
// =============================================================================
class WorkspaceManager {
  constructor() {
    this.sidebar = document.querySelector('.sidebar');
    this.sidebarToggle = document.getElementById('sidebarToggle');
    this.logoutBtn = document.getElementById('logoutBtn');
    this.navItems = document.querySelectorAll('.nav-item');
    this.tabs = document.querySelectorAll('.tab');
    this.tabContents = document.querySelectorAll('.tab-content');
    this.init();
  }

  init() {
    if (this.sidebarToggle) {
      this.sidebarToggle.addEventListener('click', () => this.toggleSidebar());
    }
    if (this.logoutBtn) {
      this.logoutBtn.addEventListener('click', () => this.logout());
    }

    this.navItems.forEach(item => {
      item.addEventListener('click', () => this.activateNavItem(item));
    });

    this.tabs.forEach(tab => {
      tab.addEventListener('click', () => this.switchTab(tab));
    });

    if (this.sidebar) {
      this.checkAuth();
    }
    this.loadInitialData();
  }

  toggleSidebar() {
    const isMobile = window.innerWidth <= 768;
    if (isMobile) {
      // Mobile: desliza totalmente para fora
      this.sidebar.classList.toggle('mobile-open');
      this.sidebar.style.transition = 'transform 0.4s ease';
      if (this.sidebar.classList.contains('mobile-open')) {
        this.sidebar.style.transform = 'translateX(0)';
      } else {
        this.sidebar.style.transform = 'translateX(-100%)';
      }
    } else {
      // Desktop: modo compacto
      this.sidebar.classList.toggle('collapsed');
    }
  }

  activateNavItem(item) {
    this.navItems.forEach(i => i.classList.remove('active'));
    item.classList.add('active');

    // Handle navigation based on section
    const sectionId = item.dataset.section;
    this.navigateToSection(sectionId);
  }

  navigateToSection(sectionId) {
    // Hide all sections
    const sections = document.querySelectorAll('.main-content > div:not(.tab-container)');
    sections.forEach(section => section.style.display = 'none');

    // Show the selected section
    const targetSection = document.getElementById(sectionId + '-section');
    if (targetSection) {
      targetSection.style.display = 'block';
    } else {
      // Default to dashboard
      const dashboardSection = document.getElementById('dashboard-section');
      if (dashboardSection) {
        dashboardSection.style.display = 'block';
      }
    }

    // Update URL hash for navigation
    window.location.hash = sectionId;
  }

  switchTab(tab) {
    const tabId = tab.dataset.tab;

    this.tabs.forEach(t => t.classList.remove('active'));
    this.tabContents.forEach(c => c.classList.remove('active'));

    tab.classList.add('active');
    document.getElementById(tabId).classList.add('active');
  }

  logout() {
    sessionStorage.clear();
    localStorage.removeItem('mgs-remember');
    window.location.href = 'login.html';
  }

  checkAuth() {
    if (!sessionStorage.getItem('mgs-authenticated')) {
      window.location.href = 'login.html';
      return;
    }

    // Get user role and apply UI restrictions
    const userData = sessionStorage.getItem('mgs-user');
    if (userData) {
      const user = JSON.parse(userData);
      this.applyRoleBasedUI(user.role);
    }
  }

  applyRoleBasedUI(role) {
    if (role === 'technician') {
      document.querySelectorAll('[data-role="admin-only"]').forEach(el => el.style.display = 'none');
    }
  }

  loadInitialData() {
    renderCurrentReport();
    renderFolders();
    renderCompletedReports();
    setupReportEventListeners();
    setupSearchAndFilters();
    updateDashboardStats();
    renderAllPhotos();
    updatePDFPreview();
    setupDashboardEventListeners();
    setupAIChatEventListeners();

    // Melhorar sidebar para mobile
    window.addEventListener('resize', () => {
      const sidebar = document.querySelector('.sidebar');
      if (window.innerWidth <= 768) sidebar.classList.add('collapsed');
    });
  }
}

// =============================================================================
//    GERENCIADOR DE CÂMERA
// =============================================================================
class CameraManager {
  constructor() {
    this.video = document.getElementById('camera-video');
    this.canvas = document.getElementById('camera-canvas');
    this.captureBtn = document.getElementById('capture-btn');
    this.retakeBtn = document.getElementById('retake-btn');
    this.saveBtn = document.getElementById('save-photo-btn');
    this.closeBtn = document.querySelector('.close-modal');
    this.stream = null;
    this.capturedImage = null;
    this.init();
  }

  init() {
    if (this.captureBtn) {
      this.captureBtn.addEventListener('click', () => this.capturePhoto());
    }
    if (this.retakeBtn) {
      this.retakeBtn.addEventListener('click', () => this.retakePhoto());
    }
    if (this.saveBtn) {
      this.saveBtn.addEventListener('click', () => this.savePhoto());
    }
    if (this.closeBtn) {
      this.closeBtn.addEventListener('click', () => this.closeModal());
    }
  }

  async openCamera() {
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' }
      });
      this.video.srcObject = this.stream;
      document.getElementById('camera-modal').style.display = 'block';
      this.captureBtn.style.display = 'inline-block';
      this.retakeBtn.style.display = 'none';
      this.saveBtn.style.display = 'none';
    } catch (error) {
      showNotification('Erro ao acessar câmera: ' + error.message, 'error');
    }
  }

  capturePhoto() {
    const context = this.canvas.getContext('2d');
    this.canvas.width = this.video.videoWidth;
    this.canvas.height = this.video.videoHeight;
    context.drawImage(this.video, 0, 0);

    this.capturedImage = this.canvas.toDataURL('image/jpeg', 0.8);
    this.video.style.display = 'none';
    this.canvas.style.display = 'block';

    this.captureBtn.style.display = 'none';
    this.retakeBtn.style.display = 'inline-block';
    this.saveBtn.style.display = 'inline-block';

    // Análise IA simulada
    this.analyzeImageAI();
  }

  retakePhoto() {
    this.video.style.display = 'block';
    this.canvas.style.display = 'none';
    this.captureBtn.style.display = 'inline-block';
    this.retakeBtn.style.display = 'none';
    this.saveBtn.style.display = 'none';
    this.capturedImage = null;
  }

  savePhoto() {
    if (this.capturedImage) {
      const photo = {
        id: generateId(),
        imageSrc: this.capturedImage,
        description: '',
        date: new Date(),
        aiAnalysis: appData.aiAnalysis[this.capturedImage] || null
      };

      appData.currentReport.photos.push(photo);
      saveData();
      createPhotoCard(photo);
      updateDashboardStats();
      renderAllPhotos();
      updatePDFPreview();

      this.closeModal();
      showNotification('Foto capturada e salva com sucesso!', 'success');
    }
  }

  closeModal() {
    if (this.stream) {
      this.stream.getTracks().forEach(track => track.stop());
    }
    document.getElementById('camera-modal').style.display = 'none';
    this.video.style.display = 'block';
    this.canvas.style.display = 'none';
  }

  analyzeImageAI() {
    // Simulação de análise IA
    const analysis = {
      defects: Math.random() > 0.7 ? ['Rachadura detectada', 'Corrosão identificada'] : [],
      suggestions: [
        'Verificar integridade estrutural',
        'Aplicar tratamento preventivo',
        'Documentar condições ambientais'
      ],
      confidence: Math.floor(Math.random() * 30) + 70 // 70-100%
    };

    appData.aiAnalysis[this.capturedImage] = analysis;

    // Mostrar resultado
    setTimeout(() => {
      const result = analysis.defects.length > 0
        ? `Análise IA: ${analysis.defects.join(', ')} (Confiança: ${analysis.confidence}%)`
        : `Análise IA: Nenhuma anomalia detectada (Confiança: ${analysis.confidence}%)`;

      showNotification(result, analysis.defects.length > 0 ? 'warning' : 'success');
    }, 2000);
  }
}

// =============================================================================
//    GERENCIADOR DE RELATÓRIOS
// =============================================================================
function setupReportEventListeners() {
  const photoUpload = document.getElementById('photo-upload');
  const uploadArea = document.getElementById('upload-area');
  const cameraBtn = document.getElementById('camera-btn');
  const addMoreBtn = document.getElementById('add-more-btn');
  const completeBtn = document.getElementById('complete-btn');
  const printBtn = document.getElementById('print-btn');
  const newFolderBtn = document.getElementById('new-folder-btn');

  // Upload de fotos
  uploadArea.addEventListener('click', () => photoUpload.click());
  uploadArea.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploadArea.style.borderColor = '#c1121f';
    uploadArea.style.backgroundColor = 'rgba(193, 18, 31, 0.05)';
  });
  uploadArea.addEventListener('dragleave', () => {
    uploadArea.style.borderColor = '';
    uploadArea.style.backgroundColor = '';
  });
  uploadArea.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadArea.style.borderColor = '';
    uploadArea.style.backgroundColor = '';
    if (e.dataTransfer.files.length > 0) {
      handleFiles(e.dataTransfer.files);
    }
  });
  photoUpload.addEventListener('change', (e) => {
    if (e.target.files.length > 0) {
      handleFiles(e.target.files);
    }
  });

  // Câmera
  if (cameraBtn) {
    cameraBtn.addEventListener('click', () => {
      const cameraManager = new CameraManager();
      cameraManager.openCamera();
    });
  }

  addMoreBtn.addEventListener('click', () => photoUpload.click());
  completeBtn.addEventListener('click', completeReport);
  printBtn.addEventListener('click', generatePDF);
  newFolderBtn.addEventListener('click', createNewFolder);
}

function handleFiles(files) {
  const imageFiles = Array.from(files).filter(file => file.type.startsWith('image/'));

  if (imageFiles.length === 0) {
    showNotification('Por favor, selecione apenas arquivos de imagem.', 'error');
    return;
  }

  imageFiles.forEach(file => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const photo = {
        id: generateId(),
        imageSrc: e.target.result,
        description: '',
        date: new Date()
      };

      appData.currentReport.photos.push(photo);
      saveData();
      createPhotoCard(photo);
      updateDashboardStats();
      renderAllPhotos();
      updatePDFPreview();
    };
    reader.readAsDataURL(file);
  });

  photoUpload.value = '';
}

function createPhotoCard(photo) {
  const card = document.createElement('div');
  card.className = 'photo-card';
  card.dataset.photoId = photo.id;

  card.innerHTML = `
    <img src="${photo.imageSrc}" class="photo-img" alt="Foto do relatório">
    <button class="delete-photo-btn" aria-label="Remover foto">
      <i class="fas fa-times"></i>
    </button>
    <div class="photo-details">
      <div class="photo-date">
        <i class="far fa-clock"></i> ${formatDate(photo.date)}
      </div>
      <textarea class="photo-desc" placeholder="Descreva esta foto...">${photo.description || ''}</textarea>
      ${photo.aiAnalysis ? `
        <div class="ai-analysis" style="margin-top: 0.5rem; padding: 0.5rem; background: #e3f2fd; border-radius: 4px; font-size: 0.8rem;">
          <strong>IA:</strong> ${photo.aiAnalysis.defects.length > 0 ? photo.aiAnalysis.defects.join(', ') : 'Nenhuma anomalia'}
          (Confiança: ${photo.aiAnalysis.confidence}%)
        </div>
      ` : ''}
    </div>
  `;

  const deleteBtn = card.querySelector('.delete-photo-btn');
  const descTextarea = card.querySelector('.photo-desc');

  deleteBtn.addEventListener('click', () => removePhoto(photo.id));
  descTextarea.addEventListener('input', () => {
    const photoIndex = appData.currentReport.photos.findIndex(p => p.id === photo.id);
    if (photoIndex !== -1) {
      appData.currentReport.photos[photoIndex].description = descTextarea.value;
      saveData();
    }
  });

  document.getElementById('photo-container').appendChild(card);
}

function removePhoto(photoId) {
  if (confirm('Tem certeza que deseja remover esta foto?')) {
    appData.currentReport.photos = appData.currentReport.photos.filter(p => p.id !== photoId);
    saveData();
    renderCurrentReport();
    updateDashboardStats();
    renderAllPhotos();
    updatePDFPreview();
  }
}

function renderCurrentReport() {
  const container = document.getElementById('photo-container');
  container.innerHTML = '';
  appData.currentReport.photos.forEach(photo => createPhotoCard(photo));
}

function completeReport() {
  if (appData.currentReport.photos.length === 0) {
    showNotification('Adicione fotos antes de concluir o relatório!', 'error');
    return;
  }

  // Validar campos obrigatórios
  const requiredFields = ['os-number', 'client-name', 'project-address', 'technical-manager', 'service-date'];
  const missingFields = [];

  requiredFields.forEach(fieldId => {
    const field = document.getElementById(fieldId);
    if (!field || !field.value.trim()) {
      missingFields.push(fieldId);
    }
  });

  if (missingFields.length > 0) {
    showNotification('Por favor, preencha todos os campos obrigatórios antes de concluir o relatório!', 'error');
    return;
  }

  const reportTitle = prompt('Digite um título para o relatório:', appData.currentReport.title);
  if (!reportTitle) return;

  // Mostrar lista de pastas disponíveis
  let folderList = 'Selecione a pasta para salvar:\n';
  appData.folders.forEach((folder, index) => {
    folderList += `${index + 1}. ${folder.name}\n`;
  });

  const folderChoice = prompt(`${folderList}\nDigite o número da pasta ou 0 para criar nova pasta:`);

  if (folderChoice === null) return;

  let folderId;
  if (folderChoice === '0') {
    const newFolderName = prompt('Digite o nome da nova pasta:');
    if (!newFolderName) return;

    const newFolder = {
      id: generateId(),
      name: newFolderName,
      reports: []
    };
    appData.folders.push(newFolder);
    folderId = newFolder.id;
  } else {
    const folderIndex = parseInt(folderChoice) - 1;
    if (isNaN(folderIndex) || folderIndex < 0 || folderIndex >= appData.folders.length) {
      showNotification('Opção inválida!', 'error');
      return;
    }
    folderId = appData.folders[folderIndex].id;
  }

  // Atualiza o relatório atual
  appData.currentReport.title = reportTitle;
  appData.currentReport.folderId = folderId;
  appData.currentReport.status = 'completed';
  appData.currentReport.dateCompleted = new Date();

  // Adiciona à pasta selecionada
  const folder = appData.folders.find(f => f.id === folderId);
  if (folder) {
    folder.reports.unshift({...appData.currentReport});
  }

  // Cria novo relatório em branco
  appData.currentReport = {
    id: generateId(),
    title: 'Novo Relatório',
    folderId: folderId,
    status: 'draft',
    date: new Date(),
    photos: []
  };

  saveData();
  renderCurrentReport();
  renderFolders();
  renderCompletedReports();
  updateDashboardStats();
  renderAllPhotos();
  updatePDFPreview();
  showNotification('Relatório concluído e salvo com sucesso!', 'success');
}

async function generatePDF() {
  const preview = document.getElementById('pdf-template-preview');
  showNotification('Gerando PDF — aguarde...', 'info');
  try {
    const canvas = await html2canvas(preview, { scale: 2, useCORS: true });
    const imgData = canvas.toDataURL('image/jpeg', 0.95);
    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });

    // Calcular dimensões para caber em A4
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = pdf.internal.pageSize.getHeight();
    const imgWidth = canvas.width;
    const imgHeight = canvas.height;
    const ratio = Math.min(pdfWidth / imgWidth, pdfHeight / imgHeight);
    const imgScaledWidth = imgWidth * ratio;
    const imgScaledHeight = imgHeight * ratio;

    pdf.addImage(imgData, 'JPEG', (pdfWidth - imgScaledWidth) / 2, 20, imgScaledWidth, imgScaledHeight);
    const filename = `Relatorio_${(document.getElementById('os-number').value || 'semOS')}_${new Date().toISOString().slice(0,10)}.pdf`;
    pdf.save(filename);
    showNotification('PDF gerado com sucesso!', 'success');
  } catch (err) {
    console.error(err);
    showNotification('Erro ao gerar PDF', 'error');
  }
}

// =============================================================================
//    GERENCIADOR DE PASTAS
// =============================================================================
function renderFolders() {
  const container = document.getElementById('folders-container');
  container.innerHTML = '';

  appData.folders.forEach(folder => {
    const folderElement = document.createElement('div');
    folderElement.className = 'folder';
    folderElement.dataset.folderId = folder.id;

    folderElement.innerHTML = `
      <div class="folder-icon">
        <i class="fas fa-folder"></i>
      </div>
      <h3>${folder.name}</h3>
      <p>${folder.reports.length} relatório(s)</p>
    `;

    folderElement.addEventListener('click', () => {
      alert(`Abrindo pasta: ${folder.name}`);
      // Aqui você implementaria a navegação para a pasta
    });

    container.appendChild(folderElement);
  });
}

function createNewFolder() {
  const folderName = prompt('Digite o nome da nova pasta:');
  if (!folderName) return;

  const newFolder = {
    id: generateId(),
    name: folderName,
    reports: []
  };

  appData.folders.push(newFolder);
  saveData();
  renderFolders();
  updateFolderFilter();
  updateDashboardStats();
}

// =============================================================================
//    GERENCIADOR DE RELATÓRIOS CONCLUÍDOS
// =============================================================================
function renderCompletedReports() {
  const container = document.getElementById('completed-reports');
  container.innerHTML = '';

  // Coletar todos os relatórios concluídos
  let completedReports = [];
  appData.folders.forEach(folder => {
    folder.reports.forEach(report => {
      if (report.status === 'completed') {
        completedReports.push({
          ...report,
          folderName: folder.name
        });
      }
    });
  });

  // Aplicar filtros
  const searchTerm = document.getElementById('search-input')?.value.toLowerCase() || '';
  const selectedFolder = document.getElementById('filter-folder')?.value || '';

  if (searchTerm) {
    completedReports = completedReports.filter(report =>
      report.title.toLowerCase().includes(searchTerm) ||
      report.folderName.toLowerCase().includes(searchTerm)
    );
  }

  if (selectedFolder) {
    completedReports = completedReports.filter(report => report.folderId === selectedFolder);
  }

  // Ordenar por data de conclusão (mais recente primeiro)
  completedReports.sort((a, b) => new Date(b.dateCompleted) - new Date(a.dateCompleted));

  if (completedReports.length === 0) {
    container.innerHTML = '<div style="text-align: center; padding: 2rem; color: #6c757d;"><i class="fas fa-folder-open" style="font-size: 3rem; margin-bottom: 1rem; opacity: 0.5;"></i><p>Nenhum relatório encontrado.</p></div>';
    return;
  }

  completedReports.forEach(report => {
    const reportElement = document.createElement('div');
    reportElement.className = 'report-item completed-report';

    reportElement.innerHTML = `
      <div>
        <h3>${report.title}</h3>
        <p>Pasta: ${report.folderName} | ${report.photos.length} foto(s)</p>
        <small>Concluído em: ${formatDate(report.dateCompleted)}</small>
      </div>
      <div style="display: flex; gap: 0.5rem;">
        <button class="btn btn-primary" style="padding: 0.5rem;" type="button" onclick="viewReport('${report.id}')">
          <i class="fas fa-eye"></i>
        </button>
        <button class="btn btn-success" style="padding: 0.5rem;" type="button" onclick="generateReportPDF('${report.id}')">
          <i class="fas fa-file-pdf"></i>
        </button>
        <button class="btn btn-info" style="padding: 0.5rem;" type="button" onclick="shareReport('${report.id}')">
          <i class="fas fa-share"></i>
        </button>
        <button class="btn btn-danger" style="padding: 0.5rem;" type="button" onclick="deleteReport('${report.id}')">
          <i class="fas fa-trash"></i>
        </button>
      </div>
    `;

    container.appendChild(reportElement);
  });
}

function setupSearchAndFilters() {
  const searchInput = document.getElementById('search-input');
  const filterFolder = document.getElementById('filter-folder');

  if (searchInput) {
    searchInput.addEventListener('input', () => renderCompletedReports());
  }

  if (filterFolder) {
    updateFolderFilter();
    filterFolder.addEventListener('change', () => renderCompletedReports());
  }
}

function updateFolderFilter() {
  const filterFolder = document.getElementById('filter-folder');
  if (!filterFolder) return;

  filterFolder.innerHTML = '<option value="">Todas as pastas</option>';
  appData.folders.forEach(folder => {
    const option = document.createElement('option');
    option.value = folder.id;
    option.textContent = folder.name;
    filterFolder.appendChild(option);
  });
}

function viewReport(reportId) {
  // Encontrar o relatório
  let report = null;
  appData.folders.forEach(folder => {
    const found = folder.reports.find(r => r.id === reportId);
    if (found) report = found;
  });

  if (!report) {
    showNotification('Relatório não encontrado', 'error');
    return;
  }

  // Mostrar modal com detalhes do relatório
  const modal = document.createElement('div');
  modal.style.cssText = `
    position: fixed; top: 0; left: 0; width: 100%; height: 100%;
    background: rgba(0,0,0,0.8); z-index: 2000; display: flex;
    justify-content: center; align-items: center;
  `;

  modal.innerHTML = `
    <div style="background: white; padding: 2rem; border-radius: 12px; max-width: 800px; max-height: 80vh; overflow-y: auto;">
      <h2>${report.title}</h2>
      <p><strong>Data:</strong> ${formatDate(report.dateCompleted)}</p>
      <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 1rem; margin-top: 1rem;">
        ${report.photos.map(photo => `
          <div style="border: 1px solid #ddd; border-radius: 8px; overflow: hidden;">
            <img src="${photo.imageSrc}" style="width: 100%; height: 150px; object-fit: cover;">
            <div style="padding: 0.5rem;">
              <p style="font-size: 0.8rem; color: #666;">${formatDate(photo.date)}</p>
              <p>${photo.description || 'Sem descrição'}</p>
            </div>
          </div>
        `).join('')}
      </div>
      <button onclick="this.parentElement.parentElement.remove()" style="margin-top: 1rem; padding: 0.5rem 1rem; background: #c1121f; color: white; border: none; border-radius: 4px; cursor: pointer;">Fechar</button>
    </div>
  `;

  document.body.appendChild(modal);
}

function generateReportPDF(reportId) {
  // Similar ao generatePDF, mas para relatório específico
  showNotification('Funcionalidade de PDF para relatório específico em desenvolvimento', 'info');
}

function shareReport(reportId) {
  // Simular compartilhamento
  const shareUrl = `${window.location.origin}/report/${reportId}`;
  navigator.clipboard.writeText(shareUrl).then(() => {
    showNotification('Link copiado para área de transferência!', 'success');
  }).catch(() => {
    showNotification('Link: ' + shareUrl, 'info');
  });
}

function deleteReport(reportId) {
  if (confirm('Tem certeza que deseja excluir este relatório?')) {
    appData.folders.forEach(folder => {
      folder.reports = folder.reports.filter(r => r.id !== reportId);
    });
    saveData();
    renderFolders();
    renderCompletedReports();
    updateDashboardStats();
    showNotification('Relatório excluído com sucesso', 'success');
  }
}

// =============================================================================
//    DASHBOARD E ESTATÍSTICAS
// =============================================================================
function updateDashboardStats() {
  // Contar pastas
  const foldersCount = appData.folders.length;
  document.getElementById('folders-count').textContent = foldersCount;

  // Contar relatórios concluídos
  let reportsCount = 0;
  appData.folders.forEach(folder => {
    reportsCount += folder.reports.filter(r => r.status === 'completed').length;
  });
  document.getElementById('reports-count').textContent = reportsCount;

  // Contar fotos totais
  let photosCount = 0;
  appData.folders.forEach(folder => {
    folder.reports.forEach(report => {
      photosCount += report.photos.length;
    });
  });
  // Adicionar fotos do relatório atual
  photosCount += appData.currentReport.photos.length;
  document.getElementById('photos-count').textContent = photosCount;

  // Contar análises IA
  const aiCount = Object.keys(appData.aiAnalysis).length;
  document.getElementById('ai-count').textContent = aiCount;
}

// =============================================================================
//    GALERIA DE FOTOS
// =============================================================================
function renderAllPhotos() {
  const container = document.getElementById('all-photos-container');
  if (!container) return;

  container.innerHTML = '';

  // Coletar todas as fotos
  const allPhotos = [];

  // Fotos do relatório atual
  appData.currentReport.photos.forEach(photo => {
    allPhotos.push({
      ...photo,
      source: 'Relatório Atual'
    });
  });

  // Fotos dos relatórios concluídos
  appData.folders.forEach(folder => {
    folder.reports.forEach(report => {
      report.photos.forEach(photo => {
        allPhotos.push({
          ...photo,
          source: `${folder.name} - ${report.title}`
        });
      });
    });
  });

  // Ordenar por data (mais recente primeiro)
  allPhotos.sort((a, b) => new Date(b.date) - new Date(a.date));

  if (allPhotos.length === 0) {
    container.innerHTML = '<div style="text-align: center; padding: 2rem; color: #6c757d;"><i class="fas fa-images" style="font-size: 3rem; margin-bottom: 1rem; opacity: 0.5;"></i><p>Nenhuma foto encontrada.</p></div>';
    return;
  }

  allPhotos.forEach(photo => {
    const card = document.createElement('div');
    card.className = 'photo-card';

    card.innerHTML = `
      <img src="${photo.imageSrc}" class="photo-img" alt="Foto">
      <div class="photo-details">
        <div class="photo-date">
          <i class="far fa-clock"></i> ${formatDate(photo.date)}
        </div>
        <div style="font-size: 0.8rem; color: #666; margin-bottom: 0.5rem;">
          ${photo.source}
        </div>
        ${photo.description ? `<p>${photo.description}</p>` : '<p style="color: #999; font-style: italic;">Sem descrição</p>'}
        ${photo.aiAnalysis ? `
          <div class="ai-analysis" style="margin-top: 0.5rem; padding: 0.5rem; background: #e3f2fd; border-radius: 4px; font-size: 0.8rem;">
            <strong>IA:</strong> ${photo.aiAnalysis.defects.length > 0 ? photo.aiAnalysis.defects.join(', ') : 'Nenhuma anomalia'}
            (Confiança: ${photo.aiAnalysis.confidence}%)
          </div>
        ` : ''}
      </div>
    `;

    container.appendChild(card);
  });

  // Adicionar event listener para o botão da câmera na galeria
  const cameraBtnGallery = document.getElementById('camera-btn-gallery');
  if (cameraBtnGallery) {
    cameraBtnGallery.addEventListener('click', () => {
      const cameraManager = new CameraManager();
      cameraManager.openCamera();
    });
  }
}

// =============================================================================
//    DASHBOARD - PRÉVIA PDF E AÇÕES
// =============================================================================
function updatePDFPreview() {
  // Sincronizar campos do formulário com a prévia
  document.getElementById('preview-os-number').textContent = document.getElementById('os-number').value || '-';
  document.getElementById('preview-client-name').textContent = document.getElementById('client-name').value || '-';
  document.getElementById('preview-project-address').textContent = document.getElementById('project-address').value || '-';
  document.getElementById('preview-technical-manager').textContent = document.getElementById('technical-manager').value || '-';
  const serviceDate = document.getElementById('service-date').value;
  document.getElementById('preview-service-date').textContent = serviceDate ? new Date(serviceDate).toLocaleDateString('pt-BR') : '-';
  document.getElementById('preview-date').textContent = new Date().toLocaleString('pt-BR');
  document.getElementById('current-date').textContent = new Date().toLocaleDateString('pt-BR');

  // Preencher grid de fotos na prévia
  const grid = document.getElementById('preview-photo-grid');
  grid.innerHTML = '';
  const photos = appData.currentReport.photos || [];
  const maxSlots = 8;
  for (let i = 0; i < maxSlots; i++) {
    const slot = document.createElement('div');
    slot.className = 'photo-slot';
    if (photos[i]) {
      slot.innerHTML = `<div class="photo-preview"><img src="${photos[i].imageSrc}" alt="Foto ${i+1}"/></div><div class="photo-caption"><div class="desc">${photos[i].description || 'Foto ' + (i+1)}</div></div>`;
    } else {
      slot.innerHTML = `<div class="photo-preview placeholder"><span>Sem foto</span></div><div class="photo-caption"><div class="desc">Foto ${i+1}</div></div>`;
    }
    grid.appendChild(slot);
  }
}

function setupDashboardEventListeners() {
  const saveBtn = document.getElementById('save-report-btn');
  const generateBtn = document.getElementById('generate-pdf-btn');
  const shareBtn = document.getElementById('share-report-btn');

  if (saveBtn) {
    saveBtn.addEventListener('click', () => {
      if (appData.currentReport.photos.length === 0) {
        showNotification('Adicione fotos antes de salvar o relatório!', 'error');
        return;
      }

      // Salvar como rascunho
      saveData();
      showNotification('Relatório salvo como rascunho!', 'success');
      updateDashboardStats();
    });
  }

  if (generateBtn) {
    generateBtn.addEventListener('click', () => {
      generatePDF();
    });
  }

  if (shareBtn) {
    shareBtn.addEventListener('click', () => {
      const reportData = {
        title: 'Relatório Técnico MGS',
        os: document.getElementById('os-number').value,
        client: document.getElementById('client-name').value,
        photos: appData.currentReport.photos.length
      };

      const shareText = `Relatório Técnico MGS\nOS: ${reportData.os}\nCliente: ${reportData.client}\nFotos: ${reportData.photos}`;
      navigator.clipboard.writeText(shareText).then(() => {
        showNotification('Dados do relatório copiados para compartilhamento!', 'success');
      }).catch(() => {
        showNotification('Erro ao copiar dados', 'error');
      });
    });
  }

  // Admin buttons
  const manageUsersBtn = document.getElementById('manage-users-btn');
  const systemSettingsBtn = document.getElementById('system-settings-btn');

  if (manageUsersBtn) {
    manageUsersBtn.addEventListener('click', () => openUserManagementModal());
  }

  if (systemSettingsBtn) {
    systemSettingsBtn.addEventListener('click', () => openSystemSettingsModal());
  }

  // Atualizar prévia quando campos mudarem
  ['os-number','client-name','project-address','technical-manager','service-date'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('input', updatePDFPreview);
  });
}

// =============================================================================
//    GERENCIADOR DE CHAT IA
// =============================================================================
function setupAIChatEventListeners() {
  const chatInput = document.getElementById('chat-input');
  const sendBtn = document.getElementById('send-btn');
  const quickPrompts = document.querySelectorAll('.quick-prompt-btn');

  if (chatInput) {
    chatInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
        sendMessage();
      }
    });
  }

  if (sendBtn) {
    sendBtn.addEventListener('click', sendMessage);
  }

  quickPrompts.forEach(btn => {
    btn.addEventListener('click', () => {
      const prompt = btn.dataset.prompt;
      sendMessage(prompt);
    });
  });
}

function sendMessage(message = null) {
  const input = document.getElementById('chat-input');
  const msg = message || input.value.trim();
  if (!msg) return;

  // Add user message
  addMessage(msg, 'user');
  input.value = '';

  // Send to AI
  fetch('/api/ai-chat', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      message: msg,
      context: getCurrentReportContext()
    })
  })
  .then(response => response.json())
  .then(data => {
    addMessage(data.response, 'ai');
  })
  .catch(error => {
    addMessage('Erro ao conectar com IA. Tente novamente.', 'ai');
    console.error('AI Chat error:', error);
  });
}

function addMessage(text, type) {
  const container = document.getElementById('chat-messages');
  const messageDiv = document.createElement('div');
  messageDiv.className = `message ${type}-message`;
  messageDiv.innerHTML = `
    <div class="message-avatar">${type === 'ai' ? '🤖' : '👤'}</div>
    <div class="message-content">
      <p>${text.replace(/\n/g, '<br>')}</p>
    </div>
  `;
  container.appendChild(messageDiv);
  container.scrollTop = container.scrollHeight;
}

function getCurrentReportContext() {
  return {
    os: document.getElementById('os-number')?.value || '',
    client: document.getElementById('client-name')?.value || '',
    project: document.getElementById('project-name')?.value || '',
    address: document.getElementById('project-address')?.value || '',
    manager: document.getElementById('technical-manager')?.value || '',
    date: document.getElementById('service-date')?.value || '',
    photos: appData.currentReport.photos.length
  };
}

// Admin functions
function openUserManagementModal() {
  fetch('/api/users')
    .then(response => response.json())
    .then(data => {
      const modal = createModal('Gerenciar Usuários', createUserManagementContent(data.users));
      document.body.appendChild(modal);
    })
    .catch(error => showNotification('Erro ao carregar usuários', 'error'));
}

function openSystemSettingsModal() {
  fetch('/api/users')
    .then(response => response.json())
    .then(data => {
      const modal = createModal('Configurações do Sistema', createSystemSettingsContent(data.settings));
      document.body.appendChild(modal);
    })
    .catch(error => showNotification('Erro ao carregar configurações', 'error'));
}

function createModal(title, content) {
  const modal = document.createElement('div');
  modal.style.cssText = `
    position: fixed; top: 0; left: 0; width: 100%; height: 100%;
    background: rgba(0,0,0,0.8); z-index: 2000; display: flex;
    justify-content: center; align-items: center;
  `;

  modal.innerHTML = `
    <div style="background: white; padding: 2rem; border-radius: 12px; max-width: 600px; max-height: 80vh; overflow-y: auto; width: 90%;">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
        <h2 style="margin: 0; color: var(--primary-color);">${title}</h2>
        <button onclick="this.closest('div').parentElement.remove()" style="background: none; border: none; font-size: 1.5rem; cursor: pointer;">&times;</button>
      </div>
      ${content}
    </div>
  `;

  return modal;
}

function createUserManagementContent(users) {
  let content = `
    <button id="add-user-btn" class="btn btn-primary" style="margin-bottom: 1rem;">Adicionar Usuário</button>
    <div class="users-list">
  `;

  users.forEach(user => {
    content += `
      <div class="user-item" style="display: flex; justify-content: space-between; align-items: center; padding: 1rem; border: 1px solid #ddd; border-radius: 8px; margin-bottom: 0.5rem;">
        <div>
          <strong>${user.name}</strong> (${user.username}) - ${user.role === 'admin' ? 'Administrador' : 'Técnico'}
        </div>
        <button class="btn btn-danger" onclick="deleteUser(${user.id})" style="padding: 0.5rem;">Excluir</button>
      </div>
    `;
  });

  content += '</div>';

  // Add event listener after modal is created
  setTimeout(() => {
    const addBtn = document.getElementById('add-user-btn');
    if (addBtn) {
      addBtn.addEventListener('click', () => openAddUserModal());
    }
  }, 100);

  return content;
}

function createSystemSettingsContent(settings) {
  return `
    <form id="settings-form">
      <div style="margin-bottom: 1rem;">
        <label style="display: block; margin-bottom: 0.5rem;">
          <input type="checkbox" id="allow-photo-upload" ${settings.allowPhotoUpload ? 'checked' : ''}> Permitir upload de fotos
        </label>
      </div>
      <div style="margin-bottom: 1rem;">
        <label style="display: block; margin-bottom: 0.5rem;">
          <input type="checkbox" id="allow-ai-chat" ${settings.allowAIChat ? 'checked' : ''}> Permitir chat com IA
        </label>
      </div>
      <div style="margin-bottom: 1rem;">
        <label style="display: block; margin-bottom: 0.5rem;">Máximo de fotos por relatório:</label>
        <input type="number" id="max-photos" value="${settings.maxPhotosPerReport}" min="1" max="50">
      </div>
      <div style="margin-bottom: 1rem;">
        <label style="display: block; margin-bottom: 0.5rem;">
          <input type="checkbox" id="require-approval" ${settings.requireApproval ? 'checked' : ''}> Exigir aprovação para relatórios
        </label>
      </div>
      <button type="submit" class="btn btn-primary">Salvar Configurações</button>
    </form>
  `;

  // Add form submit handler
  setTimeout(() => {
    const form = document.getElementById('settings-form');
    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        saveSystemSettings();
      });
    }
  }, 100);
}

function openAddUserModal() {
  const modal = createModal('Adicionar Usuário', `
    <form id="add-user-form">
      <div style="margin-bottom: 1rem;">
        <label style="display: block; margin-bottom: 0.5rem;">Nome:</label>
        <input type="text" id="new-user-name" required style="width: 100%; padding: 0.5rem; border: 1px solid #ddd; border-radius: 4px;">
      </div>
      <div style="margin-bottom: 1rem;">
        <label style="display: block; margin-bottom: 0.5rem;">Usuário:</label>
        <input type="text" id="new-user-username" required style="width: 100%; padding: 0.5rem; border: 1px solid #ddd; border-radius: 4px;">
      </div>
      <div style="margin-bottom: 1rem;">
        <label style="display: block; margin-bottom: 0.5rem;">Senha:</label>
        <input type="password" id="new-user-password" required style="width: 100%; padding: 0.5rem; border: 1px solid #ddd; border-radius: 4px;">
      </div>
      <div style="margin-bottom: 1rem;">
        <label style="display: block; margin-bottom: 0.5rem;">Função:</label>
        <select id="new-user-role" style="width: 100%; padding: 0.5rem; border: 1px solid #ddd; border-radius: 4px;">
          <option value="technician">Técnico</option>
          <option value="admin">Administrador</option>
        </select>
      </div>
      <button type="submit" class="btn btn-primary">Adicionar</button>
    </form>
  `);

  // Add form submit handler
  setTimeout(() => {
    const form = document.getElementById('add-user-form');
    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        addNewUser();
        modal.remove();
      });
    }
  }, 100);

  document.body.appendChild(modal);
}

function addNewUser() {
  const name = document.getElementById('new-user-name').value;
  const username = document.getElementById('new-user-username').value;
  const password = document.getElementById('new-user-password').value;
  const role = document.getElementById('new-user-role').value;

  fetch('/api/users', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, username, password, role })
  })
  .then(response => response.json())
  .then(data => {
    showNotification('Usuário adicionado com sucesso', 'success');
    // Refresh user management modal
    const existingModal = document.querySelector('.modal');
    if (existingModal) existingModal.remove();
    openUserManagementModal();
  })
  .catch(error => showNotification('Erro ao adicionar usuário', 'error'));
}

function deleteUser(userId) {
  if (confirm('Tem certeza que deseja excluir este usuário?')) {
    fetch(`/api/users/${userId}`, { method: 'DELETE' })
    .then(response => response.json())
    .then(data => {
      showNotification('Usuário excluído com sucesso', 'success');
      // Refresh user management modal
      const existingModal = document.querySelector('.modal');
      if (existingModal) existingModal.remove();
      openUserManagementModal();
    })
    .catch(error => showNotification('Erro ao excluir usuário', 'error'));
  }
}

function saveSystemSettings() {
  const settings = {
    allowPhotoUpload: document.getElementById('allow-photo-upload').checked,
    allowAIChat: document.getElementById('allow-ai-chat').checked,
    maxPhotosPerReport: parseInt(document.getElementById('max-photos').value),
    requireApproval: document.getElementById('require-approval').checked
  };

  fetch('/api/settings', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(settings)
  })
  .then(response => response.json())
  .then(data => {
    showNotification('Configurações salvas com sucesso', 'success');
    const existingModal = document.querySelector('.modal');
    if (existingModal) existingModal.remove();
  })
  .catch(error => showNotification('Erro ao salvar configurações', 'error'));
}

// =============================================================================
//    GERENCIADOR DE SINCRONIZAÇÃO OFFLINE
// =============================================================================
class OfflineManager {
  constructor() {
    this.isOnline = navigator.onLine;
    this.init();
  }

  init() {
    window.addEventListener('online', () => this.handleOnline());
    window.addEventListener('offline', () => this.handleOffline());

    // Verificar status inicial
    this.updateStatus();
  }

  handleOnline() {
    this.isOnline = true;
    this.updateStatus();
    showNotification('Conexão restaurada', 'success');
    // Aqui você implementaria sincronização com servidor
  }

  handleOffline() {
    this.isOnline = false;
    this.updateStatus();
    showNotification('Modo offline ativado', 'warning');
  }

  updateStatus() {
    // Atualizar indicador visual se existir
    const statusIndicator = document.getElementById('connection-status');
    if (statusIndicator) {
      statusIndicator.textContent = this.isOnline ? 'Online' : 'Offline';
      statusIndicator.style.color = this.isOnline ? '#10b981' : '#f59e0b';
    }
  }
}

// =============================================================================
//    INICIALIZAÇÃO
// =============================================================================
document.addEventListener('DOMContentLoaded', () => {
   new WorkspaceManager();
   new OfflineManager();

  // Notificações push simuladas
  if ('serviceWorker' in navigator && 'PushManager' in window) {
    // Simular notificações
    setTimeout(() => {
      showNotification('Sistema inicializado com sucesso!', 'success');
    }, 1000);
  }
});