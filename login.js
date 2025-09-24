/**
 * =============================================================================
 * MGS TECNOLOGIA - JAVASCRIPT OTIMIZADO
 * Login, Workspace, Chat IA com design moderno em tons de vermelho
 * =============================================================================
 */

/* -------------------------
   LOGIN MANAGER
------------------------- */
class LoginManager {
  constructor() {
    this.form = document.getElementById("loginForm");
    if (this.form) {
      this.username = document.getElementById("username");
      this.password = document.getElementById("password");
      this.rememberMe = document.getElementById("rememberMe");
      this.btn = document.getElementById("loginBtn");
      this.toggle = document.getElementById("passwordToggle");
      this.init();
    }
  }

  init() {
    this.form.addEventListener("submit", e => this.handleSubmit(e));
    if (this.toggle) {
      this.toggle.addEventListener("click", () => this.togglePassword());
    }
  }

  handleSubmit(e) {
    e.preventDefault();
    this.setLoading(true);

    setTimeout(() => {
      if (this.username.value === "admin" && this.password.value === "admin123") {
        sessionStorage.setItem("mgs-authenticated", "true");
        this.showNotification("Login realizado com sucesso!", "success");
        this.setLoading(false);
        setTimeout(() => window.location.href = "index.html", 800);
      } else {
        this.showNotification("Usuário ou senha inválidos", "error");
        this.shakeForm();
        this.setLoading(false);
      }
    }, 1200);
  }

  togglePassword() {
    const type = this.password.type === "password" ? "text" : "password";
    this.password.type = type;
    this.toggle.innerHTML = type === "password"
      ? '<i class="fa-solid fa-eye"></i>'
      : '<i class="fa-solid fa-eye-slash"></i>';
  }

  setLoading(loading) {
    if (!this.btn) return;
    this.btn.disabled = loading;

    if (loading) {
      this.btn.innerHTML = `<span class="btn-text">Carregando...</span>
        <div class="loading-bar"></div>`;
    } else {
      this.btn.innerHTML = `<span class="btn-text">Entrar</span>`;
    }
  }

  shakeForm() {
    this.form.style.animation = "shake 0.4s";
    setTimeout(() => (this.form.style.animation = ""), 400);
  }

  showNotification(message, type = "info") {
    const notification = document.createElement("div");
    notification.className = `modern-notification ${type}`;
    notification.innerHTML = `
      <i class="fa-solid ${type === "error" ? "fa-triangle-exclamation" : "fa-check"}"></i>
      <span>${message}</span>
    `;
    Object.assign(notification.style, {
      position: "fixed",
      top: "20px",
      right: "20px",
      padding: "14px 18px",
      background: type === "error" ? "var(--error-color)" : "var(--success-color)",
      color: "#fff",
      borderRadius: "8px",
      boxShadow: "0 6px 16px rgba(0,0,0,0.2)",
      animation: "slideInRight 0.4s ease"
    });
    document.body.appendChild(notification);
    setTimeout(() => {
      notification.style.animation = "slideOutRight 0.4s ease";
      setTimeout(() => notification.remove(), 400);
    }, 3000);
  }
}

/* -------------------------
   WORKSPACE MANAGER
------------------------- */
class WorkspaceManager {
  constructor() {
    this.sidebar = document.querySelector(".sidebar");
    this.sidebarToggle = document.getElementById("sidebarToggle");
    this.themeBtn = document.getElementById("themeToggle");
    this.themeBtnMain = document.getElementById("themeToggleMain");
    this.logoutBtn = document.getElementById("logoutBtn");
    this.navItems = document.querySelectorAll(".nav-item");
    this.init();
  }

  init() {
    if (this.sidebarToggle) {
      this.sidebarToggle.addEventListener("click", () => this.toggleSidebar());
    }
    if (this.themeBtn) this.themeBtn.addEventListener("click", () => this.toggleTheme());
    if (this.themeBtnMain) this.themeBtnMain.addEventListener("click", () => this.toggleTheme());
    if (this.logoutBtn) this.logoutBtn.addEventListener("click", () => this.logout());

    this.navItems.forEach(item => {
      item.addEventListener("click", () => this.activateNavItem(item));
    });

    if (this.sidebar) {
      this.checkAuth();
    }
    this.loadTheme();
  }

  toggleSidebar() {
    this.sidebar.classList.toggle("collapsed");
  }

  activateNavItem(item) {
    this.navItems.forEach(i => i.classList.remove("active"));
    item.classList.add("active");
  }

  toggleTheme() {
    document.body.classList.toggle("dark");
    localStorage.setItem("mgs-theme", document.body.classList.contains("dark") ? "dark" : "light");
  }

  loadTheme() {
    const theme = localStorage.getItem("mgs-theme");
    if (theme === "dark") document.body.classList.add("dark");
  }

  logout() {
    sessionStorage.clear();
    localStorage.removeItem("mgs-remember");
    window.location.href = "login.html";
  }

  checkAuth() {
    if (!sessionStorage.getItem("mgs-authenticated")) {
      window.location.href = "login.html";
    }
  }
}

/* -------------------------
   CHAT MANAGER
------------------------- */
class ChatManager {
  constructor() {
    this.chatMessages = document.getElementById("chatMessages");
    this.chatInput = document.getElementById("chatInput");
    this.sendButton = document.getElementById("sendMessage");
    this.messages = [];
    if (this.chatMessages) this.init();
  }

  init() {
    this.sendButton.addEventListener("click", () => this.sendMessage());
    this.chatInput.addEventListener("keypress", e => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        this.sendMessage();
      }
    });
    this.addMessage("Olá! Sou a IA DeepSeek. Como posso ajudar?", "ai");
  }

  sendMessage() {
    const text = this.chatInput.value.trim();
    if (!text) return;
    this.chatInput.value = "";
    this.addMessage(text, "user");
    this.showTyping();
    setTimeout(() => {
      this.hideTyping();
      this.addMessage("Esta é uma resposta simulada da IA.", "ai");
    }, 1500);
  }

  addMessage(text, type) {
    const div = document.createElement("div");
    div.className = `message ${type}-message`;
    div.innerHTML = `
      <div class="message-avatar"><i class="fa-solid ${type === "ai" ? "fa-robot" : "fa-user"}"></i></div>
      <div class="message-content">
        <div class="message-text">${text}</div>
      </div>
    `;
    div.style.animation = "fadeInUp 0.3s ease";
    this.chatMessages.appendChild(div);
    this.chatMessages.scrollTop = this.chatMessages.scrollHeight;
  }

  showTyping() {
    const div = document.createElement("div");
    div.id = "typing";
    div.className = "message ai-message typing";
    div.innerHTML = `
      <div class="message-avatar"><i class="fa-solid fa-robot"></i></div>
      <div class="message-content">
        <div class="typing-dots">
          <span></span><span></span><span></span>
        </div>
      </div>
    `;
    this.chatMessages.appendChild(div);
    this.chatMessages.scrollTop = this.chatMessages.scrollHeight;
  }

  hideTyping() {
    const typing = document.getElementById("typing");
    if (typing) typing.remove();
  }
}

/* -------------------------
   FUNÇÕES GLOBAIS
------------------------- */
function showSection(sectionId) {
  // Remove classe active de todas as seções
  const sections = document.querySelectorAll('.section');
  sections.forEach(section => section.classList.remove('active'));

  // Adiciona classe active à seção selecionada
  const targetSection = document.getElementById(sectionId);
  if (targetSection) {
    targetSection.classList.add('active');
  }

  // Atualiza navegação ativa
  const navItems = document.querySelectorAll('.nav-item');
  navItems.forEach(item => item.classList.remove('active'));

  const activeNavItem = document.querySelector(`[data-section="${sectionId}"]`);
  if (activeNavItem) {
    activeNavItem.classList.add('active');
  }
}

/* -------------------------
   INICIALIZAÇÃO
------------------------- */
window.addEventListener("DOMContentLoaded", () => {
  new LoginManager();
  new WorkspaceManager();
  new ChatManager();
});