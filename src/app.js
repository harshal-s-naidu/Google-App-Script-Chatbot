/**
 * app.js
 * Client-side logic for the Chat App.
 */

// =============================================================================
// STATE & CONFIG
// =============================================================================
const state = {
    currentConversationId: null,
    isSending: false,
    attachments: [] // Array of {file, base64, mimeType}
};

// =============================================================================
// UTILS
// =============================================================================
function runServer(funcName, ...args) {
    return new Promise((resolve, reject) => {
        google.script.run
            .withSuccessHandler(resolve)
            .withFailureHandler(reject)
        [funcName](...args);
    });
}

function el(id) { return document.getElementById(id); }

function formatDate(timestamp) {
    return new Date(timestamp).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

// =============================================================================
// MAIN UI LOGIC
// =============================================================================

function init() {
    loadHistory();

    el('new-chat-btn').addEventListener('click', createNewChat);
    el('send-btn').addEventListener('click', sendMessage);

    // Attachments
    el('attach-btn').addEventListener('click', () => el('file-input').click());
    el('file-input').addEventListener('change', handleFileSelect);

    el('message-input').addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    });
    el('toggle-sidebar').addEventListener('click', () => {
        el('sidebar').classList.toggle('open');
    });
    el('delete-chat-btn').addEventListener('click', deleteCurrentChat);

    // Focus input
    el('message-input').focus();
}

async function loadHistory() {
    const listEl = el('history-list');
    try {
        const response = await runServer('serverListConversations');
        if (!response.ok) throw new Error(response.error.message);

        renderHistory(response.data);

        // Resume first chat if none selected, or stay on new chat
        // If we have history and no current chat, we could load the top one?
        // Behavior: On load, show "Start a conversation" (New Chat state) 
        // unless we persist state. Simplest is start fresh or let user pick.
    } catch (e) {
        listEl.innerHTML = `<div class="loading-small">Error loading history</div>`;
        console.error(e);
    }
}

function renderHistory(conversations) {
    const listEl = el('history-list');
    listEl.innerHTML = "";

    if (conversations.length === 0) {
        listEl.innerHTML = `<div class="loading-small">No chats yet</div>`;
        return;
    }

    const tmpl = el('tmpl-history-item');

    conversations.forEach(c => {
        const item = tmpl.content.cloneNode(true).querySelector('div');
        item.querySelector('.title').textContent = c.title || "New Chat";
        item.querySelector('.date').textContent = formatDate(c.updatedAt);

        item.onclick = () => loadConversation(c.id);

        if (c.id === state.currentConversationId) {
            item.classList.add('active');
        }

        listEl.appendChild(item);
    });
}

async function createNewChat() {
    setLoading(true);
    try {
        const response = await runServer('serverCreateConversation');
        if (!response.ok) throw new Error(response.error.message);

        const conv = response.data;
        state.currentConversationId = conv.id;

        // Refresh history (it will include the new chat)
        // Actually we just created it, we can insert it or reload. 
        // Storage.saveConversation updates the index, so reload is safe.
        await loadHistory();

        // Render empty chat
        renderConversation(conv);

        // Close sidebar on mobile
        el('sidebar').classList.remove('open');
        el('message-input').focus();

    } catch (e) {
        showError(e.message);
    } finally {
        setLoading(false);
    }
}

async function loadConversation(id) {
    state.currentConversationId = id;
    el('sidebar').classList.remove('open');

    // Highlight in sidebar
    document.querySelectorAll('.history-item').forEach(item => item.classList.remove('active'));
    // Note: finding the element to add 'active' is complex without ID on element. 
    // Reloading history is easiest to sync active state.
    await loadHistory();

    setLoading(true);
    try {
        const response = await runServer('serverGetConversation', id);
        if (!response.ok) throw new Error(response.error.message);

        renderConversation(response.data);
    } catch (e) {
        showError(e.message);
    } finally {
        setLoading(false);
    }
}

function renderConversation(conv) {
    const container = el('messages-container');
    container.innerHTML = "";

    el('chat-title').textContent = conv.title || "New Chat";

    if (conv.messages.length === 0) {
        container.innerHTML = `<div id="welcome-message" class="message system"><div class="bubble">Start a conversation!</div></div>`;
        return;
    }

    const userTmpl = el('tmpl-message-user');
    const assistTmpl = el('tmpl-message-assistant');

    conv.messages.forEach(msg => {
        const isUser = msg.role === 'user';
        const tmpl = isUser ? userTmpl : assistTmpl;
        const node = tmpl.content.cloneNode(true).querySelector('div');

        node.querySelector('.bubble').textContent = msg.text;

        // Citations
        if (!isUser && msg.citations && msg.citations.length > 0) {
            const citeDiv = node.querySelector('.citations');
            citeDiv.classList.remove('hidden');
            citeDiv.innerHTML = "<strong>Sources:</strong>";
            msg.citations.forEach(c => {
                const link = document.createElement('a');
                link.className = "citation-link";
                link.href = c.uri;
                link.target = "_blank";
                link.textContent = c.title || c.uri;
                citeDiv.appendChild(link);
            });
        }

        container.appendChild(node);
    });

    scrollToBottom();
}

async function sendMessage() {
    if (state.isSending) return;

    const input = el('message-input');
    const text = input.value.trim();
    if (!text) return;

    // Check if we have a conversation, if not create one
    if (!state.currentConversationId) {
        await createNewChat();
        // After creating, continue
    }

    // UI Optimistic update
    input.value = "";
    autoResizeInput(input);
    appendMessage(text, 'user', null, state.attachments); // Pass attachments to render appropriately

    // Clone attachments for sending, then clear state
    const attachmentsToSend = [...state.attachments];
    state.attachments = [];
    renderAttachments();

    // Placeholder for loading
    const loadingId = "loading-" + Date.now();
    appendLoadingMessage(loadingId);
    scrollToBottom();

    state.isSending = true;
    el('send-btn').disabled = true;

    try {
        const response = await runServer('serverSendMessage', state.currentConversationId, text, attachmentsToSend);

        // Remove loading
        const loadingEl = document.getElementById(loadingId);
        if (loadingEl) loadingEl.remove();

        if (!response.ok) throw new Error(response.error.message);

        // Handle optimization: Server returns only new messages
        if (response.data.newMessages) {
            response.data.newMessages.forEach(msg => {
                // Just ensure we don't duplicate the user message we optimally added
                if (msg.role === 'user') return;
                appendMessage(msg.text, 'assistant', msg.citations);
            });
            // Sync title if it changed (e.g. first mssage)
            if (response.data.title && response.data.title !== el('chat-title').textContent) {
                el('chat-title').textContent = response.data.title;
                // Reload history to see simple update
                loadHistory();
            }
        } else {
            // Fallback or full refresh logic if server changed
            renderConversation(response.data);
            await loadHistory();
        }

    } catch (e) {
        showError(e.message);
        // Maybe Restore input?
    } finally {
        state.isSending = false;
        el('send-btn').disabled = false;
        scrollToBottom();
        el('message-input').focus();
    }
}

function appendMessage(text, role, citations, attachments) {
    const container = el('messages-container');
    // Remove welcome
    const welcome = document.getElementById('welcome-message');
    if (welcome) welcome.remove();

    const tmpl = role === 'user' ? el('tmpl-message-user') : el('tmpl-message-assistant');
    const node = tmpl.content.cloneNode(true).querySelector('div');
    node.querySelector('.bubble').textContent = text;

    // Render local attachments (user side)
    if (attachments && attachments.length > 0) {
        const bubble = node.querySelector('.bubble');
        // Create a container inside bubble or after? Usually inside.
        const attachDiv = document.createElement('div');
        attachDiv.style.marginTop = "8px";
        attachDiv.style.display = "flex";
        attachDiv.style.gap = "4px";
        attachDiv.style.flexWrap = "wrap";

        attachments.forEach(att => {
            if (att.mimeType.startsWith('image/')) {
                const img = document.createElement('img');
                img.src = `data:${att.mimeType};base64,${att.base64}`;
                img.style.maxHeight = "150px";
                img.style.maxWidth = "100%";
                img.style.borderRadius = "8px";
                attachDiv.appendChild(img);
            }
        });
        bubble.appendChild(attachDiv);
    }

    // Render citations if present (for streaming/append mode)
    if (role !== 'user' && citations && citations.length > 0) {
        const citeDiv = node.querySelector('.citations');
        citeDiv.classList.remove('hidden');
        citeDiv.innerHTML = "<strong>Sources:</strong>";
        citations.forEach(c => {
            const link = document.createElement('a');
            link.className = "citation-link";
            link.href = c.uri;
            link.target = "_blank";
            link.textContent = c.title || c.uri;
            citeDiv.appendChild(link);
        });
    }

    container.appendChild(node);
}

function appendLoadingMessage(id) {
    const container = el('messages-container');
    const node = el('tmpl-message-assistant').content.cloneNode(true).querySelector('div');
    node.id = id;
    node.querySelector('.bubble').textContent = "...";
    node.querySelector('.bubble').classList.add('pulsing'); // We could add pulse animation css
    container.appendChild(node);
}

async function deleteCurrentChat() {
    if (!state.currentConversationId) return;
    if (!confirm("Delete this conversation?")) return;

    setLoading(true);
    try {
        await runServer('serverDeleteConversation', state.currentConversationId);
        state.currentConversationId = null;
        await loadHistory();
        // Clear view
        el('messages-container').innerHTML = `<div id="welcome-message" class="message system"><div class="bubble">Start a conversation!</div></div>`;
        el('chat-title').textContent = "New Chat";
    } catch (e) {
        showError(e.message);
    } finally {
        setLoading(false);
    }
}

// Attachments
async function handleFileSelect(e) {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setLoading(true); // Small UI block while reading

    for (let i = 0; i < files.length; i++) {
        const file = files[i];
        try {
            const base64 = await toBase64(file);
            state.attachments.push({
                id: Date.now() + i,
                name: file.name,
                mimeType: file.type,
                base64: base64
            });
        } catch (err) {
            console.error("File read error", err);
            showError("Failed to read file: " + file.name);
        }
    }

    el('file-input').value = ""; // Reset
    renderAttachments();
    setLoading(false);
}

function toBase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => {
            // Remove "data:image/png;base64," prefix for server
            const result = reader.result;
            const base64 = result.split(',')[1];
            resolve(base64);
        };
        reader.onerror = error => reject(error);
    });
}

function renderAttachments() {
    const container = el('attachment-preview');
    container.innerHTML = "";

    if (state.attachments.length === 0) {
        container.classList.add('hidden');
        return;
    }

    container.classList.remove('hidden');

    state.attachments.forEach((att, index) => {
        const thumb = document.createElement('div');
        thumb.className = "attachment-thumb";

        if (att.mimeType.startsWith('image/')) {
            thumb.style.backgroundImage = `url(data:${att.mimeType};base64,${att.base64})`;
        } else {
            thumb.classList.add('file-icon');
            thumb.textContent = att.name;
        }

        const removeBtn = document.createElement('div');
        removeBtn.className = "attachment-remove";
        removeBtn.innerHTML = "&times;";
        removeBtn.onclick = () => {
            state.attachments.splice(index, 1);
            renderAttachments();
        };

        thumb.appendChild(removeBtn);
        container.appendChild(thumb);
    });
}

// Helpers
function scrollToBottom() {
    const c = el('messages-container');
    c.scrollTop = c.scrollHeight;
}

function setLoading(isLoading) {
    // Global loading state if needed
}

function showError(msg) {
    const banner = el('error-banner');
    banner.textContent = msg;
    banner.classList.remove('hidden');
    setTimeout(() => banner.classList.add('hidden'), 5000);
}

function autoResizeInput(element) {
    element.style.height = "auto";
    element.style.height = element.scrollHeight + "px";
}

// Input auto-resize bind
el('message-input').addEventListener('input', function () {
    autoResizeInput(this);
    if (this.value.trim().length > 0) {
        el('send-btn').disabled = false;
    } else {
        el('send-btn').disabled = true;
    }
});

// Init
window.addEventListener('load', init);
