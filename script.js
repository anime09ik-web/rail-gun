(() => {
  const $ = (id) => document.getElementById(id);
  const form = $('chatForm');
  const input = $('prompt');
  const messages = $('messages');
  const modal = $('settingsModal');
  const apiInput = $('apiKey');
  const modelSelect = $('modelSelect');
  const rememberKey = $('rememberKey');
  const note = $('connectionNote');
  const sendButton = form.querySelector('button[type="submit"]');
  let sessionKey = '';
  let chatHistory = [];
  const OWNER_USERNAME = 'RAKANDAR';
  let currentUser = '';
  let isOwner = false;

  // Username gate: this is a lightweight local profile selector, not secure authentication.
  const loginForm = $('loginForm');
  const usernameInput = $('usernameInput');
  const loginScreen = $('loginScreen');
  function enterApp(username) {
    currentUser = username.trim();
    isOwner = currentUser.toUpperCase() === OWNER_USERNAME;
    localStorage.setItem('orbit_current_username', currentUser);
    $('userChip').textContent = isOwner ? OWNER_USERNAME + ' · OWNER' : currentUser;
    $('settingsButton').hidden = !isOwner;
    $('footerSettings').hidden = !isOwner;
    loginScreen.style.display = 'none';
    $('appShell').classList.add('logged-in');
    if (!isOwner) {
      $('systemState').textContent = sessionKey ? 'AI READY' : 'OWNER SETUP REQUIRED';
    }
  }
  loginForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const username = usernameInput.value.trim();
    if (!/^[a-zA-Z0-9_]{2,32}$/.test(username)) {
      $('loginError').textContent = 'Use 2–32 letters, numbers or underscores.';
      return;
    }
    enterApp(username);
  });
  $('logoutButton').addEventListener('click', () => {
    localStorage.removeItem('orbit_current_username');
    currentUser = ''; isOwner = false;
    loginScreen.style.display = 'grid';
    $('appShell').classList.remove('logged-in');
    usernameInput.value = '';
    usernameInput.focus();
  });

  const savedKey = localStorage.getItem('orbit_gemini_key') || '';
  const savedModel = localStorage.getItem('orbit_gemini_model') || 'gemini-3.8-flash';
  const previousUser = localStorage.getItem('orbit_current_username');
  if (previousUser) enterApp(previousUser);

  // 100+ language choices. Browser-native language names are used where available.
  const languageCodes = `af am ar az be bg bn bs ca ceb co cs cy da de el en eo es et eu fa fi fil fr fy ga gd gl gu ha haw he hi hmn hr ht hu hy id ig is it ja jv ka kk km kn ko ku ky la lb lo lt lv mg mi mk ml mn mr ms mt my ne nl no ny pa pl ps pt ro ru rw sd si sk sl sm sn so sq sr st su sv sw ta te th tk tl tr tt ug uk ur uz vi xh yi yo zh zu ace ach ada ak aln alt an ang arn ast av ba bal ban bar bas bcl bfd bho bi bik bin bla bm br bra bug bua bxr cbk chr chv ckb crh csb cv dcc din doi dsb dty dv dz ee eml esu ext ff fj fon fur gag gan gil gom gor grc gsw gv hak haw hif hil hsb iba ilo inh jam kab kbd kcg kkj kl kmr kok krc krl kru ks ksh lad lez lij lmo lrc ltg lua luo mad mai mak map-bms mdf mhr min mni mos mrj mwl nap nds new nia nov nso nv oc or os ota pag pam pap pcd pdc pdt pfl pms pnb qu rm rn rup sah sc scn sco se sgs shn sli srn ss szl szy tet tig tk tly tpi ts tsd ttj tum tyv udm vec vep vls vro wal war wo wuu xal yue za`.split(/\s+/);
  const languageNames = new Intl.DisplayNames([navigator.language || 'en'], { type: 'language' });
  const languageSelect = $('languageSelect');
  languageCodes.forEach((code) => {
    const option = document.createElement('option');
    option.value = code;
    try { option.textContent = languageNames.of(code) || code; } catch { option.textContent = code; }
    languageSelect.appendChild(option);
  });
  const translations = {
    en: { title:'Think beyond', subtitle:'Your space to think, create, plan and explore.', conversation:'Conversation', clear:'Clear chat', placeholder:'Message ORBIT...', settings:'ORBIT settings', language:'App language', greeting:'Hello. I\'m ORBIT, your personal AI assistant. Add your Gemini API key in Settings to activate my intelligence. What shall we explore?' },
    id: { title:'Berpikir lebih jauh', subtitle:'Ruang untuk berpikir, berkreasi, merencanakan, dan menjelajah.', conversation:'Percakapan', clear:'Hapus chat', placeholder:'Kirim pesan ke ORBIT...', settings:'Pengaturan ORBIT', language:'Bahasa aplikasi', greeting:'Halo. Saya ORBIT, asisten AI pribadi Anda. Tambahkan kunci API Gemini di Pengaturan untuk mengaktifkan kecerdasan saya. Apa yang ingin kita jelajahi?' },
    hi: { title:'सीमाओं से आगे सोचें', subtitle:'सोचने, बनाने, योजना बनाने और खोजने की आपकी जगह।', conversation:'बातचीत', clear:'चैट साफ़ करें', placeholder:'ORBIT को संदेश भेजें...', settings:'ORBIT सेटिंग्स', language:'ऐप की भाषा', greeting:'नमस्ते! मैं ORBIT हूँ, आपका निजी AI सहायक। अपनी AI सुविधा चालू करने के लिए सेटिंग्स में Gemini API key जोड़ें।' },
    ar: { title:'فكّر خارج الحدود', subtitle:'مساحتك للتفكير والإبداع والتخطيط والاستكشاف.', conversation:'المحادثة', clear:'مسح المحادثة', placeholder:'أرسل رسالة إلى ORBIT...', settings:'إعدادات ORBIT', language:'لغة التطبيق', greeting:'مرحبًا، أنا ORBIT مساعدك الشخصي. أضف مفتاح Gemini API من الإعدادات لتفعيل الذكاء الاصطناعي.' },
    es: { title:'Piensa más allá', subtitle:'Tu espacio para pensar, crear, planificar y explorar.', conversation:'Conversación', clear:'Borrar chat', placeholder:'Escribe a ORBIT...', settings:'Configuración de ORBIT', language:'Idioma de la aplicación', greeting:'Hola. Soy ORBIT, tu asistente personal de IA. Añade tu clave API de Gemini en Ajustes para activar mi inteligencia.' },
    fr: { title:'Pensez autrement', subtitle:'Votre espace pour réfléchir, créer, planifier et explorer.', conversation:'Conversation', clear:'Effacer la discussion', placeholder:'Écrivez à ORBIT...', settings:'Paramètres ORBIT', language:'Langue de l’application', greeting:'Bonjour. Je suis ORBIT, votre assistant IA personnel. Ajoutez votre clé API Gemini dans les paramètres pour activer mon intelligence.' }
  };
  function applyLanguage(code) {
    const t = translations[code] || translations.en;
    document.documentElement.lang = code;
    document.querySelector('h1').textContent = t.title;
    document.querySelector('.hero-subtitle').textContent = t.subtitle;
    document.querySelector('.chat-heading strong').textContent = t.conversation;
    $('clearChat').textContent = t.clear;
    input.placeholder = t.placeholder;
    $('settingsTitle').textContent = t.settings;
    document.querySelector('label[for="languageSelect"]').textContent = t.language;
    const greeting = messages.querySelector('.message.assistant .bubble p');
    if (greeting) greeting.textContent = t.greeting;
    localStorage.setItem('orbit_language', code);
  }
  const initialLanguage = localStorage.getItem('orbit_language') || 'en';
  languageSelect.value = languageCodes.includes(initialLanguage) ? initialLanguage : 'en';
  applyLanguage(languageSelect.value);
  languageSelect.addEventListener('change', () => applyLanguage(languageSelect.value));
  sessionKey = savedKey;
  modelSelect.value = savedModel;
  $('systemState').textContent = savedKey ? 'AI KEY SAVED' : 'SETUP REQUIRED';
  $('orbCaption').textContent = savedKey ? 'ORBIT IS READY' : 'ADD YOUR API KEY TO ACTIVATE';

  window.addEventListener('load', () => {
    window.setTimeout(() => $('launchScreen').classList.add('hide'), 1900);
  });

  function openSettings() {
    if (!isOwner) return;
    apiInput.value = sessionKey;
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    note.textContent = sessionKey ? 'A Gemini key is configured on this device.' : 'Your API key has not been configured yet.';
    setTimeout(() => apiInput.focus(), 100);
  }
  function closeSettings() {
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
  }
  $('settingsButton').addEventListener('click', openSettings);
  $('footerSettings').addEventListener('click', openSettings);
  $('closeSettings').addEventListener('click', closeSettings);
  modal.addEventListener('click', (event) => { if (event.target === modal) closeSettings(); });
  document.addEventListener('keydown', (event) => { if (event.key === 'Escape') closeSettings(); });

  $('toggleKey').addEventListener('click', () => {
    const show = apiInput.type === 'password';
    apiInput.type = show ? 'text' : 'password';
    $('toggleKey').textContent = show ? 'Hide' : 'Show';
  });

  $('saveSettings').addEventListener('click', () => {
    const key = apiInput.value.trim();
    if (!key) {
      note.textContent = 'Paste your Gemini API key first.';
      apiInput.focus();
      return;
    }
    sessionKey = key;
    if (rememberKey.checked) localStorage.setItem('orbit_gemini_key', key);
    else localStorage.removeItem('orbit_gemini_key');
    localStorage.setItem('orbit_gemini_model', modelSelect.value);
    $('systemState').textContent = 'AI KEY READY';
    $('orbCaption').textContent = 'ORBIT IS READY';
    note.textContent = 'Key saved on this device. This local APK setup does not share the key across other devices.';
  });

  $('removeKey').addEventListener('click', () => {
    sessionKey = '';
    apiInput.value = '';
    localStorage.removeItem('orbit_gemini_key');
    $('systemState').textContent = 'SETUP REQUIRED';
    $('orbCaption').textContent = 'ADD YOUR API KEY TO ACTIVATE';
    note.textContent = 'Saved API key removed from this app.';
  });

  function addMessage(text, role, isError = false) {
    const row = document.createElement('div');
    row.className = `message ${role}${isError ? ' error' : ''}`;
    const avatar = document.createElement('div');
    avatar.className = 'avatar';
    avatar.textContent = role === 'user' ? 'Y' : 'O';
    const bubble = document.createElement('div');
    bubble.className = 'bubble';
    if (role === 'assistant') {
      const name = document.createElement('span');
      name.className = 'message-name';
      name.textContent = 'ORBIT';
      bubble.appendChild(name);
    }
    const paragraph = document.createElement('p');
    paragraph.textContent = text;
    bubble.appendChild(paragraph);
    row.append(avatar, bubble);
    messages.appendChild(row);
    messages.scrollTop = messages.scrollHeight;
    return paragraph;
  }

  async function askGemini(userText) {
    if (!sessionKey) {
      openSettings();
      addMessage('Before I can answer, add your Gemini API key in Settings. Your key is not included in the app download.', 'assistant');
      return;
    }
    const placeholder = addMessage('Thinking…', 'assistant');
    sendButton.disabled = true;
    input.disabled = true;
    $('orbCaption').textContent = 'ORBIT IS THINKING';
    $('orbStage').classList.add('thinking');
    try {
      // The key is sent only with this request to the local PHP bridge; it is not embedded in the source files.
      const response = await fetch('api.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiKey: sessionKey, model: modelSelect.value, message: userText, history: chatHistory.slice(-12) })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || `Request failed (${response.status})`);
      placeholder.textContent = data.reply || 'Gemini returned an empty response.';
      chatHistory.push({ role: 'user', text: userText }, { role: 'model', text: data.reply || '' });
      $('systemState').textContent = 'GEMINI CONNECTED';
    } catch (error) {
      placeholder.textContent = `I couldn't connect to Gemini: ${error.message}. Check your key, model access and PHP runtime.`;
      $('systemState').textContent = 'CONNECTION ISSUE';
    } finally {
      sendButton.disabled = false;
      input.disabled = false;
      input.focus();
      $('orbCaption').textContent = 'ORBIT IS STANDING BY';
      $('orbStage').classList.remove('thinking');
      messages.scrollTop = messages.scrollHeight;
    }
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const text = input.value.trim();
    if (!text || sendButton.disabled) return;
    addMessage(text, 'user');
    input.value = '';
    await askGemini(text);
  });

  document.querySelectorAll('.suggestion').forEach((button) => {
    button.addEventListener('click', () => {
      input.value = button.dataset.prompt || '';
      input.focus();
      form.requestSubmit();
    });
  });

  $('clearChat').addEventListener('click', () => {
    chatHistory = [];
    messages.innerHTML = '';
    addMessage('Conversation cleared. What would you like to work on next?', 'assistant');
  });
})();
