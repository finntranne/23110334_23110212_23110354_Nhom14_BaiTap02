const { GoogleGenerativeAI } = require("@google/generative-ai");

/**
 * AI Service to handle automated support chat responses.
 */
class AIService {
  constructor() {
    this.apiKey = process.env.GEMINI_API_KEY || "";
    this.isConfigured = this.apiKey && !this.apiKey.startsWith("AIzaSy_placeholder");
    
    if (this.isConfigured) {
      this.genAI = new GoogleGenerativeAI(this.apiKey);
    } else {
      console.warn("⚠️ GEMINI_API_KEY is not configured or is using the placeholder. AI Auto-Responder will run in fallback mode.");
    }
  }

  /**
   * Generates a supportive, contextual response for the student.
   * @param {Array} history - The chat history array from server's messageStore.
   * @param {string} newQuestion - The latest message text sent by the student.
   * @returns {Promise<string>} - The AI generated answer.
   */
  async generateSupportResponse(history, newQuestion) {
    if (!this.isConfigured) {
      return "Xin chào! Hiện tại ban quản trị hệ thống đang ngoại tuyến. Trợ lý ảo AI của DevLearn chưa được cấu hình khóa API (Gemini API Key). Bạn vui lòng quay lại sau hoặc liên hệ với chúng tôi qua email hỗ trợ nhé!";
    }

    try {
      // Use gemini-2.5-flash (which is supported by your key) for fast and cost-effective responses
      const model = this.genAI.getGenerativeModel({
        model: "gemini-2.5-flash",
        systemInstruction: 
          "Bạn là Trợ lý AI tư vấn và hỗ trợ trực tuyến của hệ thống học lập trình DevLearn. " +
          "Hãy trả lời một cách lịch sự, thân thiện, ngắn gọn và hữu ích bằng tiếng Việt. " +
          "Tập trung trả lời các thắc mắc về khóa học, lập trình, thanh toán, hoặc kỹ thuật. " +
          "Nếu có câu hỏi nằm ngoài phạm vi hỗ trợ học tập, hãy khéo léo từ chối và đề nghị học viên để lại thông tin để giáo vụ liên hệ lại."
      });

      // Format history array to Gemini chat schema: [{ role: 'user'|'model', parts: [{ text: '...' }] }]
      // Limit to last 10 messages to save context tokens and keep responses prompt
      const recentHistory = history.slice(-10);
      const formattedHistory = recentHistory.map((msg) => ({
        role: msg.from === "user" ? "user" : "model",
        parts: [{ text: msg.text }]
      }));

      // Initialize chat session with history
      const chatSession = model.startChat({
        history: formattedHistory,
      });

      // Send the student's new question
      const result = await chatSession.sendMessage(newQuestion);
      const response = await result.response;
      return response.text();
    } catch (error) {
      console.error("Error generating Gemini AI response:", error);
      return "Xin chào! Hiện tại kết nối đến Trợ lý AI đang gián đoạn. Bạn vui lòng để lại câu hỏi, ban quản trị của chúng tôi sẽ liên hệ hỗ trợ bạn sớm nhất có thể!";
    }
  }
}

module.exports = new AIService();
