const userInput = document.getElementById("userInput");
const sendBtn = document.getElementById("sendBtn");
const chatContainer = document.getElementById("chatContainer");

const menuItems = document.querySelectorAll(".menu-item");
const pdfInput = document.getElementById("pdfInput");
const pdfModeBtn = document.getElementById("pdfModeBtn");

const uploadedFilePreview = document.getElementById(
  "uploadedFilePreview"
);

const uploadedFileName = document.getElementById(
  "uploadedFileName"
);

const removePdfBtn = document.getElementById(
  "removePdfBtn"
);

const chatHistory = document.getElementById(
  "chatHistory"
);


// =========================
// CHAT HISTORY DATA
// =========================

let chats = JSON.parse(
  localStorage.getItem("studyMateChats")
) || [];

let currentChatId = null;


// =========================
// PDF STATE
// =========================

let pdfMode = false;
let uploadedPdf = false;
let documentId = null;
function discardDocument() {
  if (documentId) fetch("/api/document/" + encodeURIComponent(documentId), {method: "DELETE"}).catch(() => {});
  documentId = null;
  uploadedPdf = false;
}


// =========================
// SAVE CHATS
// =========================

function saveChats() {
  localStorage.setItem(
    "studyMateChats",
    JSON.stringify(chats)
  );
}


// =========================
// CREATE CHAT
// =========================

function createChat() {

  const newChat = {
    id: Date.now().toString(),

    title: "New Chat",

    messages: [],

    createdAt: new Date().toISOString()
  };

  chats.unshift(newChat);

  currentChatId = newChat.id;

  saveChats();

  renderChatHistory();

  return newChat;
}


// =========================
// GET CURRENT CHAT
// =========================

function getCurrentChat() {

  return chats.find(
    (chat) =>
      chat.id === currentChatId
  );
}


// =========================
// SAVE MESSAGE
// =========================

function saveMessage(
  text,
  sender
) {

  let currentChat =
    getCurrentChat();

  // Create chat automatically
  if (!currentChat) {

    currentChat =
      createChat();
  }

  currentChat.messages.push({
    text: text,
    sender: sender
  });


  // Set title from first user message
  if (
    sender === "user" &&
    (
      currentChat.title ===
      "New Chat"
    )
  ) {

    currentChat.title =
      text.length > 28
        ? text.substring(0, 28) + "..."
        : text;
  }


  saveChats();

  renderChatHistory();
}


// =========================
// RENDER CHAT HISTORY
// =========================

function renderChatHistory() {

  if (!chatHistory) return;


  chatHistory.innerHTML = `
    <p class="history-title">
      CHAT HISTORY
    </p>
  `;


  chats.forEach(
    (chat) => {

      const historyItem =
        document.createElement(
          "button"
        );

      historyItem.className =
        "history-item";


      if (
        chat.id ===
        currentChatId
      ) {

        historyItem.classList.add(
          "active"
        );
      }


      historyItem.innerHTML = `
        <span class="history-icon">
          💬
        </span>

        <span class="history-text">
          ${escapeHTML(chat.title)}
        </span>
      `;


      historyItem.addEventListener(
        "click",
        function () {

          loadChat(chat.id);
        }
      );


      chatHistory.appendChild(
        historyItem
      );
    }
  );
}


// =========================
// LOAD OLD CHAT
// =========================

function loadChat(chatId) {

  const chat =
    chats.find(
      (item) =>
        item.id === chatId
    );


  if (!chat) return;


  currentChatId =
    chat.id;


  // Reset PDF mode
  pdfMode = false;

  discardDocument();


  if (pdfInput) {

    pdfInput.value = "";
  }


  if (
    uploadedFilePreview
  ) {

    uploadedFilePreview.classList.add(
      "hidden"
    );
  }


  if (
    uploadedFileName
  ) {

    uploadedFileName.textContent =
      "";
  }


  // Clear chat screen
  chatContainer.innerHTML = "";


  // Add saved messages
  chat.messages.forEach(
    (message) => {

      addMessage(
        message.text,
        message.sender,
        false
      );
    }
  );


  // If empty
  if (
    chat.messages.length === 0
  ) {

    showWelcomeMessage();
  }


  userInput.value = "";

  userInput.placeholder =
    "Ask StudyMate AI anything...";


  // Reset active menu
  setAIStudyChatActive();


  renderChatHistory();

  scrollToBottom();
}


// =========================
// SHOW WELCOME MESSAGE
// =========================

function showWelcomeMessage() {

  chatContainer.innerHTML = `
    <div class="welcome-message">

      <div class="bot-avatar">
        🎓
      </div>

      <h1>
        Hello! I'm StudyMate AI 👋
      </h1>

      <p>
        Your personal AI-powered study assistant.
        Ask me anything and I'll help you learn!
      </p>

      <div class="suggestion-grid">

        <button class="suggestion">
          Explain Machine Learning simply
        </button>

        <button class="suggestion">
          Generate quiz questions about Python
        </button>

        <button class="suggestion">
          Help me understand Artificial Intelligence
        </button>

        <button class="suggestion">
          Create short notes about Data Structures
        </button>

      </div>

    </div>
  `;


  setupSuggestionButtons();
}


// =========================
// SEND MESSAGE
// =========================

async function sendMessage() {

  const message =
    userInput.value.trim();


  if (!message) return;


  // Remove welcome screen
  const welcomeMessage =
    document.querySelector(
      ".welcome-message"
    );


  if (welcomeMessage) {

    welcomeMessage.remove();
  }


  // Create chat if needed
  if (!currentChatId) {

    createChat();
  }


  // Show user message
  addMessage(
    message,
    "user",
    true
  );


  userInput.value = "";


  // Disable send button
  sendBtn.disabled = true;

  sendBtn.innerHTML = "...";


  // Typing indicator
  const typingId =
    showTyping();


  try {

    const endpoint =
      pdfMode &&
      uploadedPdf
        ? "/api/chat-pdf"
        : "/api/chat";


    const requestBody =
      pdfMode &&
      uploadedPdf
        ? {
            question: message,
            documentId: documentId
          }
        : {
            message: message
          };


    const response =
      await fetch(
        endpoint,
        {
          method: "POST",

          headers: {
            "Content-Type":
              "application/json"
          },

          body:
            JSON.stringify(
              requestBody
            )
        }
      );


    const data =
      await response.json();


    const typingElement =
      document.getElementById(
        typingId
      );


    if (typingElement) {

      typingElement.remove();
    }


    if (data.reply) {

      addMessage(
        data.reply,
        "bot",
        true
      );

    } else {

      addMessage(
        data.error ||
          "Sorry, something went wrong.",
        "bot",
        true
      );
    }


  } catch (error) {

    console.error(
      "Chat Error:",
      error
    );


    const typingElement =
      document.getElementById(
        typingId
      );


    if (typingElement) {

      typingElement.remove();
    }


    addMessage(
      "Unable to connect to StudyMate AI. Please try again.",
      "bot",
      true
    );
  }


  // Enable send button
  sendBtn.disabled = false;

  sendBtn.innerHTML = "➤";


  scrollToBottom();
}


// =========================
// ADD MESSAGE
// =========================

function addMessage(
  text,
  sender,
  shouldSave = true
) {

  const messageDiv =
    document.createElement(
      "div"
    );


  messageDiv.classList.add(
    "message",
    sender
  );


  if (sender === "user") {

    messageDiv.innerHTML = `

      <div class="message-avatar">
        👤
      </div>

      <div class="message-content">
        ${escapeHTML(text)}
      </div>

    `;

  } else {

    messageDiv.innerHTML = `

      <div class="message-avatar">
        🎓
      </div>

      <div class="message-content">
        ${formatText(text)}
      </div>

    `;
  }


  chatContainer.appendChild(
    messageDiv
  );


  // Save message
  if (shouldSave) {

    saveMessage(
      text,
      sender
    );
  }


  scrollToBottom();
}


// =========================
// TYPING INDICATOR
// =========================

function showTyping() {

  const id =
    "typing-" +
    Date.now();


  const typingDiv =
    document.createElement(
      "div"
    );


  typingDiv.classList.add(
    "message",
    "bot"
  );


  typingDiv.id = id;


  typingDiv.innerHTML = `

    <div class="message-avatar">
      🎓
    </div>

    <div class="message-content typing">
      <span></span>
      <span></span>
      <span></span>
    </div>

  `;


  chatContainer.appendChild(
    typingDiv
  );


  scrollToBottom();


  return id;
}


// =========================
// FORMAT TEXT
// =========================

function formatText(text) {

  return escapeHTML(text)

    .replace(
      /\n/g,
      "<br>"
    )

    .replace(
      /\*\*(.*?)\*\*/g,
      "<strong>$1</strong>"
    )

    .replace(
      /`(.*?)`/g,
      "<code>$1</code>"
    );
}


// =========================
// ESCAPE HTML
// =========================

function escapeHTML(text) {

  const div =
    document.createElement(
      "div"
    );


  div.textContent =
    text;


  return div.innerHTML;
}


// =========================
// SCROLL
// =========================

function scrollToBottom() {

  chatContainer.scrollTop =
    chatContainer.scrollHeight;
}


// =========================
// SEND BUTTON
// =========================

if (sendBtn) {

  sendBtn.addEventListener(
    "click",
    sendMessage
  );
}


// =========================
// ENTER TO SEND
// =========================

if (userInput) {

  userInput.addEventListener(
    "keydown",
    function (event) {

      if (
        event.key === "Enter" &&
        !event.shiftKey
      ) {

        event.preventDefault();

        sendMessage();
      }
    }
  );
}


// =========================
// SUGGESTION BUTTONS
// =========================

function setupSuggestionButtons() {

  const suggestions =
    document.querySelectorAll(
      ".suggestion"
    );


  suggestions.forEach(
    (button) => {

      // Prevent duplicate listener
      button.onclick =
        function () {

          userInput.value =
            this.innerText.trim();

          sendMessage();
        };
    }
  );
}


// =========================
// SET AI CHAT ACTIVE
// =========================

function setAIStudyChatActive() {

  menuItems.forEach(
    (item) => {

      item.classList.remove(
        "active"
      );


      if (
        item.innerText.includes(
          "AI Study Chat"
        )
      ) {

        item.classList.add(
          "active"
        );
      }
    }
  );
}


// =========================
// SIDEBAR FEATURES
// =========================

menuItems.forEach(
  (button) => {

    button.addEventListener(
      "click",
      function () {

        const text =
          this.innerText.trim();


        menuItems.forEach(
          (item) => {

            item.classList.remove(
              "active"
            );
          }
        );


        this.classList.add(
          "active"
        );


        // AI STUDY CHAT
        if (
          text.includes(
            "AI Study Chat"
          )
        ) {

          pdfMode = false;

          userInput.value = "";

          userInput.placeholder =
            "Ask StudyMate AI anything...";
        }


        // GENERATE NOTES
        if (
          text.includes(
            "Generate Notes"
          )
        ) {

          pdfMode = false;

          userInput.value =
            "Generate clear and well-structured study notes about: ";
        }


        // GENERATE QUIZ
        if (
          text.includes(
            "Generate Quiz"
          )
        ) {

          pdfMode = false;

          userInput.value =
            "Generate a quiz with 10 multiple-choice questions and answers about: ";
        }


        // STUDY PLANNER
        if (
          text.includes(
            "Study Planner"
          )
        ) {

          pdfMode = false;

          userInput.value =
            "Create a detailed study plan. My subjects, available study hours, and exam date are: ";
        }


        userInput.focus();
      }
    );
  }
);


// =========================
// PDF MODE
// =========================

if (pdfModeBtn) {

  pdfModeBtn.addEventListener(
    "click",
    function () {

      pdfMode = true;


      menuItems.forEach(
        (item) => {

          item.classList.remove(
            "active"
          );
        }
      );


      pdfModeBtn.classList.add(
        "active"
      );


      if (uploadedPdf) {

        userInput.placeholder =
          "Ask a question about your uploaded PDF...";

      } else {

        userInput.placeholder =
          "Attach a PDF to start asking questions...";
      }


      userInput.value = "";

      userInput.focus();
    }
  );
}


// =========================
// PDF UPLOAD
// =========================

if (pdfInput) {

  pdfInput.addEventListener(
    "change",
    async function () {

      const file =
        pdfInput.files[0];


      if (!file) return;


      if (
        file.type !==
        "application/pdf"
      ) {

        alert(
          "Please select a PDF file."
        );

        return;
      }


      sendBtn.disabled = true;


      const formData =
        new FormData();


      formData.append(
        "pdf",
        file
      );


      try {

        const response =
          await fetch(
            "/api/upload-pdf",
            {
              method: "POST",
              body: formData
            }
          );


        const data =
          await response.json();


        if (data.success && data.documentId) {
          discardDocument();
          documentId = data.documentId;
          uploadedPdf = true;

          pdfMode = true;


          menuItems.forEach(
            (item) => {

              item.classList.remove(
                "active"
              );
            }
          );


          if (pdfModeBtn) {

            pdfModeBtn.classList.add(
              "active"
            );
          }


          userInput.placeholder =
            `Ask anything about ${data.fileName}`;


          // Show PDF preview
          if (
            uploadedFilePreview &&
            uploadedFileName
          ) {

            uploadedFileName.textContent =
              data.fileName;


            uploadedFilePreview.classList.remove(
              "hidden"
            );


            // Restart animation
            uploadedFilePreview.style.animation =
              "none";


            void uploadedFilePreview.offsetWidth;


            uploadedFilePreview.style.animation =
              "fileUploadAnimation 0.35s ease";
          }


          userInput.focus();


        } else {

          alert(
            data.error ||
            "PDF upload failed."
          );
        }


      } catch (error) {

        console.error(
          "PDF Upload Error:",
          error
        );


        alert(
          "Unable to upload PDF."
        );
      }


      sendBtn.disabled = false;

      sendBtn.innerHTML = "➤";
    }
  );
}


// =========================
// REMOVE PDF
// =========================

if (removePdfBtn) {

  removePdfBtn.addEventListener(
    "click",
    function () {

      discardDocument();

      pdfMode = false;


      if (pdfInput) {

        pdfInput.value = "";
      }


      if (
        uploadedFilePreview
      ) {

        uploadedFilePreview.classList.add(
          "hidden"
        );
      }


      if (
        uploadedFileName
      ) {

        uploadedFileName.textContent =
          "";
      }


      userInput.placeholder =
        "Ask StudyMate AI anything...";


      setAIStudyChatActive();


      userInput.focus();
    }
  );
}


// =========================
// NEW CHAT
// =========================

document.addEventListener(
  "click",
  function (event) {

    const button =
      event.target.closest(
        "#newChatBtn, .new-chat-btn, .new-chat"
      );


    if (!button) return;


    // Create fresh chat
    createChat();


    // Reset chat UI
    showWelcomeMessage();


    // Reset PDF
    pdfMode = false;

    discardDocument();


    if (pdfInput) {

      pdfInput.value = "";
    }


    if (
      uploadedFilePreview
    ) {

      uploadedFilePreview.classList.add(
        "hidden"
      );
    }


    if (
      uploadedFileName
    ) {

      uploadedFileName.textContent =
        "";
    }


    userInput.value = "";

    userInput.placeholder =
      "Ask StudyMate AI anything...";


    setAIStudyChatActive();


    renderChatHistory();


    userInput.focus();
  }
);


// =========================
// INITIAL SETUP
// =========================

setupSuggestionButtons();

renderChatHistory();


// If previous chat exists,
// load latest chat
if (
  chats.length > 0
) {

  currentChatId =
    chats[0].id;


  loadChat(
    currentChatId
  );

} else {

  showWelcomeMessage();
}