import React, { useState, useEffect, useRef } from 'react';
import './App.scss';

interface Message {
  id: string;
  text: string;
  isBot: boolean;
  timestamp: Date;
}

interface ChatResponse {
  success: boolean;
  response: string;
  sessionId: string;
  sources?: any[];
  isNewsQuery?: boolean;
  metadata?: any;
  error?: string;
}

// Use environment variable or fallback to localhost for development
const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

const App: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [sessionId, setSessionId] = useState<string>('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Initialize session on component mount
  useEffect(() => {
    initializeSession();
  }, []);

  // Auto-scroll to bottom
  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const initializeSession = async () => {
    try {
      console.log('🔄 Creating new session...');
      const response = await fetch(`${API_URL}/api/sessions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error('Failed to create session');
      }

      const data = await response.json();
      console.log('✅ Session created:', data.sessionId);
      setSessionId(data.sessionId);
      
      // Add welcome message
      setMessages([{
        id: '1',
        text: 'Hello! I\'m your news assistant. Ask me anything about the latest news!',
        isBot: true,
        timestamp: new Date()
      }]);
    } catch (error) {
      console.error('❌ Error creating session:', error);
      // Fallback to client-generated session ID
      const fallbackSessionId = 'session_' + Math.random().toString(36).substr(2, 9) + '_' + Date.now();
      setSessionId(fallbackSessionId);
      setMessages([{
        id: '1',
        text: 'Hello! I\'m your news assistant. Ask me anything about the latest news!',
        isBot: true,
        timestamp: new Date()
      }]);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const sendMessage = async () => {
    if (!inputText.trim() || isLoading) return;

    console.log('📤 Sending message:', inputText);
    console.log('🔑 Using session ID:', sessionId);
    console.log('🌐 API URL:', API_URL);

    const userMessage: Message = {
      id: Date.now().toString(),
      text: inputText,
      isBot: false,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    const currentInputText = inputText;
    setInputText('');
    setIsLoading(true);

    try {
      const response = await fetch(`${API_URL}/api/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: currentInputText,
          sessionId: sessionId
        }),
      });

      console.log('📡 Response status:', response.status);
      const data: ChatResponse = await response.json();
      console.log('📨 Response data:', data);

      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Failed to send message');
      }

      const botMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: data.response,
        isBot: true,
        timestamp: new Date()
      };

      setMessages(prev => [...prev, botMessage]);
    } catch (error) {
      console.error('❌ Error sending message:', error);
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: `Sorry, I encountered an error: ${error instanceof Error ? error.message : 'Unknown error'}. Please try again.`,
        isBot: true,
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const resetSession = async () => {
    try {
      if (sessionId) {
        console.log('🗑️ Clearing session:', sessionId);
        await fetch(`${API_URL}/api/sessions/${sessionId}`, {
          method: 'DELETE',
        });
      }
      
      // Initialize new session
      await initializeSession();
    } catch (error) {
      console.error('❌ Error resetting session:', error);
      // Fallback: just create new session ID and reset messages
      const fallbackSessionId = 'session_' + Math.random().toString(36).substr(2, 9) + '_' + Date.now();
      setSessionId(fallbackSessionId);
      setMessages([{
        id: '1',
        text: 'Hello! I\'m your news assistant. Ask me anything about the latest news!',
        isBot: true,
        timestamp: new Date()
      }]);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="app">
      <div className="chat-container">
        <div className="chat-header">
          <h1>News Chatbot</h1>
          <div className="header-info">
            <span className="session-info">Session: {sessionId.slice(-8)}</span>
            <button className="reset-btn" onClick={resetSession}>
              Reset Session
            </button>
          </div>
        </div>
        
        <div className="messages-container">
          {messages.map((message) => (
            <div key={message.id} className={`message ${message.isBot ? 'bot' : 'user'}`}>
              <div className="message-content">
                <p>{message.text}</p>
                <span className="timestamp">
                  {message.timestamp.toLocaleTimeString()}
                </span>
              </div>
            </div>
          ))}
          
          {isLoading && (
            <div className="message bot">
              <div className="message-content">
                <div className="typing-indicator">
                  <span></span>
                  <span></span>
                  <span></span>
                </div>
              </div>
            </div>
          )}
          
          <div ref={messagesEndRef} />
        </div>
        
        <div className="input-container">
          <textarea
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Ask me about the latest news..."
            disabled={isLoading}
            rows={2}
          />
          <button 
            onClick={sendMessage} 
            disabled={isLoading || !inputText.trim()}
            className="send-btn"
          >
            Send
          </button>
        </div>
      </div>
    </div>
  );
};

export default App;