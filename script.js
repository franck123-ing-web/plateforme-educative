document.addEventListener("DOMContentLoaded", () => {
  const subjectSelect = document.getElementById("subject");
  const customSubjectInput = document.getElementById("customSubject");
  const startLearningBtn = document.getElementById("startLearning");
  const learningSection = document.getElementById("learningSection");
  const chatBox = document.getElementById("chatBox");
  const userQuestionInput = document.getElementById("userQuestion");
  const sendQuestionBtn = document.getElementById("sendQuestion");
  const historyContainer = document.getElementById("historyContainer");

  let chosenSubject = "";
  let conversationHistory = [];
  let savedConversations = [];

  startLearningBtn.addEventListener("click", () => {
    chosenSubject = customSubjectInput.value || subjectSelect.value;
    document.getElementById("chosenSubject").innerText = chosenSubject;
    learningSection.style.display = "block";
  });

  sendQuestionBtn.addEventListener("click", () => {
    sendUserMessage();
  });

  userQuestionInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      sendUserMessage();
    }
  });

  function sendUserMessage() {
    const userQuestion = userQuestionInput.value.trim();
    if (userQuestion !== "") {
      const messageId = Date.now();
      addMessage(userQuestion, "user-message", messageId);
      conversationHistory.push({ role: "user", content: userQuestion, id: messageId });
      userQuestionInput.value = "";
      fetchAnswerFromAssistant(userQuestion, messageId);
    }
  }

  async function fetchAnswerFromAssistant(question, messageId) {
    const OPENAI_API_KEY = process.env.OPENAI_API_KEY || '';

    try {
      const response = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${OPENAI_API_KEY}`,
        },
        body: JSON.stringify({
          model: "gpt-4",
          messages: [
            { role: "system", content: `Tu es un assistant d'apprentissage pour le sujet : ${chosenSubject}.` },
            ...conversationHistory.map((msg) => ({ role: msg.role, content: msg.content })),
          ],
          max_tokens: 1000,
        }),
      });

      if (!response.ok) {
        throw new Error(`Erreur API : ${response.statusText}`);
      }

      const data = await response.json();
      const assistantResponse = data.choices[0].message.content.trim();

      addMessage(assistantResponse, "assistant-message", messageId);
      conversationHistory.push({ role: "assistant", content: assistantResponse, id: messageId });
    } catch (error) {
      console.error("Erreur lors de la communication avec l'IA :", error);
      addMessage("Erreur de connexion à l'assistant.", "assistant-message");
    }
  }

  function addMessage(content, className, messageId) {
    const messageDiv = document.createElement("div");
    messageDiv.className = `message ${className}`;
    messageDiv.innerText = content;
    messageDiv.setAttribute("data-id", messageId);
    messageDiv.addEventListener("click", handleMessageEdit);
    chatBox.appendChild(messageDiv);
    chatBox.scrollTop = chatBox.scrollHeight;
  }

  function handleMessageEdit(event) {
    const messageDiv = event.target;
    const messageId = messageDiv.getAttribute("data-id");
    const currentMessage = messageDiv.innerText;

    const newMessage = prompt("Modifiez votre message :", currentMessage);
    if (newMessage && newMessage !== currentMessage) {
      messageDiv.innerText = newMessage;

      const assistantMessage = document.querySelector(`.assistant-message[data-id="${messageId}"]`);
      if (assistantMessage) assistantMessage.remove();

      const messageIndex = conversationHistory.findIndex((msg) => msg.id === Number(messageId));
      if (messageIndex !== -1) {
        conversationHistory[messageIndex].content = newMessage;
        fetchAnswerFromAssistant(newMessage, messageId);
      }
    }
  }

  document.getElementById("showHistory").addEventListener("click", () => {
    historyContainer.innerHTML = "";
    savedConversations.forEach((conversation, index) => {
      const conversationDiv = document.createElement("div");
      conversationDiv.className = "conversation";

      const title = document.createElement("h4");
      title.innerText = `Discussion ${index + 1}`;
      conversationDiv.appendChild(title);

      conversation.forEach((msg) => {
        const msgDiv = document.createElement("p");
        msgDiv.className = msg.role === "user" ? "user-message" : "assistant-message";
        msgDiv.innerText = msg.content;
        conversationDiv.appendChild(msgDiv);
      });

      historyContainer.appendChild(conversationDiv);
    });
    historyContainer.style.display = "block";
  });

  document.getElementById("saveConversation").addEventListener("click", () => {
    savedConversations.push([...conversationHistory]);
    alert("Conversation sauvegardée !");
  });
});
