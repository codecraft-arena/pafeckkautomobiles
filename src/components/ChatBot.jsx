import React, { useState, useRef, useEffect } from 'react';
import { MessageSquare, Send, X, Bot, User, RotateCcw } from 'lucide-react';
import './ChatBot.css';
import { sendMessageToChatbot } from '../services/api';

const ChatBot = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState([
    { 
      id: 1, 
      text: "Bonjour ! Je suis pafeckkautomobiles_ChatBot, votre assistant expert. Je peux vous répondre en français, anglais, ou toute autre langue. Comment puis-je vous aider ?", 
      sender: 'bot' 
    }
  ]);
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);
  const chatWindowRef = useRef(null);

  const quickActions = [
    { label: "🚗 Pièces Auto", query: "Quelles pièces auto avez-vous ?" },
    { label: "💻 Tech & Gadgets", query: "Quels produits tech proposez-vous ?" },
    { label: "👕 Mode & Lifestyle", query: "Avez-vous des vêtements ?" },
    { label: "📦 Livraison", query: "Quelles sont les options de livraison ?" }
  ];

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  // Close on click outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (isOpen && chatWindowRef.current && !chatWindowRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  const handleSend = async (text) => {
    if (!text.trim()) return;

    const userMessage = { id: Date.now(), text: text, sender: 'user' };
    setMessages(prev => [...prev, userMessage]);
    setMessage('');
    setIsTyping(true);

    try {
      const response = await sendMessageToChatbot(text);
      
      const botMessage = { 
        id: Date.now() + 1, 
        text: response.reply, 
        sender: 'bot',
        sources: response.sources
      };
      setMessages(prev => [...prev, botMessage]);
    } catch (error) {
      console.error("Chatbot error:", error);
      setMessages(prev => [...prev, { 
        id: Date.now() + 1, 
        text: "Désolé, j'ai rencontré une erreur technique. N'hésitez pas à nous contacter directement.", 
        sender: 'bot' 
      }]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleReset = () => {
    setMessages([
      { 
        id: Date.now(), 
        text: "Nouvelle discussion lancée ! Comment puis-je vous aider ?", 
        sender: 'bot' 
      }
    ]);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    handleSend(message);
  };

  return (
    <div className="chatbot-container">
      {!isOpen && (
        <button className="chatbot-toggle" onClick={() => setIsOpen(true)}>
          <div className="toggle-badge">AI</div>
          <MessageSquare size={28} />
        </button>
      )}

      {isOpen && (
        <div className="chatbot-window glass" ref={chatWindowRef}>
          <div className="chatbot-header">
            <div className="bot-status">
              <div className="status-dot"></div>
              <div>
                <h3>PAFECKK Automobiles Assistant</h3>
                <span className="multilingual-tag">Multilingue</span>
              </div>
            </div>
            <div className="header-actions">
              <button onClick={handleReset} className="reset-btn" title="Nouvelle discussion">
                <RotateCcw size={18} />
              </button>
              <button onClick={() => setIsOpen(false)} className="close-btn">
                <X size={20} />
              </button>
            </div>
          </div>

          <div className="chatbot-messages">
            {messages.map((msg) => (
              <div key={msg.id} className={`message-wrapper ${msg.sender}`}>
                <div className="avatar">
                  {msg.sender === 'bot' ? <Bot size={16} /> : <User size={16} />}
                </div>
                <div className={`message ${msg.sender}`}>
                  <div className="text">{msg.text}</div>
                  {msg.sources && msg.sources.length > 0 && (
                    <div className="sources">
                      <div className="sources-title">Sources :</div>
                      <div className="sources-list">
                        {msg.sources.slice(0, 2).map((source, idx) => (
                          <a key={idx} href={source.url} target="_blank" rel="noopener noreferrer" className="source-item">
                            {source.title}
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}
            
            {messages.length === 1 && !isTyping && (
              <div className="quick-actions">
                <p className="actions-label">Suggestions :</p>
                <div className="actions-grid">
                  {quickActions.map((action, idx) => (
                    <button 
                      key={idx} 
                      className="action-btn"
                      onClick={() => handleSend(action.query)}
                    >
                      {action.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {isTyping && (
              <div className="message-wrapper bot">
                <div className="avatar"><Bot size={16} /></div>
                <div className="typing-indicator">
                  <span></span><span></span><span></span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <div className="chatbot-input-area">
            <form className="chatbot-input-form" onSubmit={handleSubmit}>
              <input
                type="text"
                placeholder="Posez votre question..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                disabled={isTyping}
              />
              <button type="submit" className="chatbot-send-btn" disabled={!message.trim() || isTyping}>
                <Send size={18} />
              </button>
            </form>
            <p className="chatbot-disclaimer">PAFECKK Automobiles AI Engine • Toutes langues supportées</p>
          </div>
        </div>
      )}
    </div>
  );
};



export default ChatBot;
