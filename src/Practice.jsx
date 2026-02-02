import { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import { Mic, Square, Play, Loader2, Volume2, LogOut, User, Settings, Check, HelpCircle, X, Languages } from 'lucide-react';
import { useAuth } from './context/AuthContext';
import { useNavigate } from 'react-router-dom';
import './App.css'; // Vamos usar o CSS padrão do Vite por enquanto

function Practice() {
  const [isRecording, setIsRecording] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [conversation, setConversation] = useState([]); // Histórico na tela
  const [currentObjective, setCurrentObjective] = useState(null);
  const [showObjectiveMenu, setShowObjectiveMenu] = useState(false);
  const [showTutorial, setShowTutorial] = useState(false);
  const [translations, setTranslations] = useState({}); // {messageIndex: {user: "tradução", ai: "tradução"}}
  const [translatingIndex, setTranslatingIndex] = useState(null);
  
  const { user, logout, updateUser } = useAuth();
  const navigate = useNavigate();
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // Map objective to scenario for backend
  const objectiveToScenario = {
    'TRAVEL': 'travel',
    'WORK': 'interview',
    'STUDIES': 'daily',
    'DAILY_LIFE': 'daily'
  };

  const objectiveLabels = {
    'TRAVEL': '✈️ Viagens',
    'WORK': '💼 Trabalho',
    'STUDIES': '📚 Estudos',
    'DAILY_LIFE': '🗣️ Dia a Dia'
  };

  // Get current objective from user (use first one or default)
  const getCurrentObjective = () => {
    if (currentObjective) return currentObjective;
    if (user?.objectives && user.objectives.length > 0) {
      return user.objectives[0];
    }
    return 'WORK'; // default
  };

  const handleChangeObjective = async (newObjective) => {
    setCurrentObjective(newObjective);
    setShowObjectiveMenu(false);
    
    // Optionally update in backend
    try {
      await axios.put('http://localhost:8080/api/user/profile', {
        objectives: [newObjective]
      });
      // Update local user state
      if (updateUser) {
        updateUser({ ...user, objectives: [newObjective] });
      }
    } catch (error) {
      console.error('Error updating objective:', error);
    }
  };

  // 1. Iniciar Gravação
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      // Tenta usar audio/webm;codecs=opus que é mais compatível com OpenAI Whisper
      // Se não suportar, usa o formato padrão do navegador
      let options = { mimeType: 'audio/webm;codecs=opus' };
      if (!MediaRecorder.isTypeSupported(options.mimeType)) {
        options = { mimeType: 'audio/webm' };
        if (!MediaRecorder.isTypeSupported(options.mimeType)) {
          options = {}; // Usa padrão do navegador
        }
      }
      
      mediaRecorderRef.current = new MediaRecorder(stream, options);
      audioChunksRef.current = [];

      mediaRecorderRef.current.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorderRef.current.onstop = handleUpload;
      mediaRecorderRef.current.start();
      setIsRecording(true);
    } catch (err) {
      console.error("Erro ao acessar microfone:", err);
      alert("Permita o acesso ao microfone!");
    }
  };

  // 2. Parar Gravação
  const stopRecording = () => {
    if (mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  // Cancelar Gravação
  const cancelRecording = () => {
    if (mediaRecorderRef.current) {
      // Remove o listener de onstop para não processar o áudio
      mediaRecorderRef.current.onstop = null;
      mediaRecorderRef.current.stop();
      
      // Para todas as tracks do stream
      const stream = mediaRecorderRef.current.stream;
      stream.getTracks().forEach(track => track.stop());
      
      // Limpa os chunks
      audioChunksRef.current = [];
      setIsRecording(false);
    }
  };

  // 3. Enviar para o Java e Processar Resposta
  const handleUpload = async () => {
    setIsLoading(true);
    
    // Detecta o tipo MIME usado pelo MediaRecorder
    const mimeType = mediaRecorderRef.current?.mimeType || 'audio/webm';
    const audioBlob = new Blob(audioChunksRef.current, { type: mimeType });
    
    // Preparar formulário
    const formData = new FormData();
    // Envia sempre como .webm (o backend vai forçar .mp3 no nome para compatibilidade com Whisper)
    formData.append('audio', audioBlob, 'recording.webm');
    
    const activeObjective = getCurrentObjective();
    const scenario = objectiveToScenario[activeObjective] || 'daily';
    formData.append('scenario', scenario);

    try {
      // Adicionei userTranscription temporario na tela antes de enviar só pra UX (opcional)
      
      const response = await axios.post('http://localhost:8080/api/conversations/1/talk', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      const data = response.data;

      // Adiciona ao histórico visual
      const newInteraction = {
        user: data.userTranscription,
        ai: data.aiResponseText,
        audio: data.aiAudioData // Base64
      };
      
      setConversation(prev => [...prev, newInteraction]);
      
      // Tocar o áudio automaticamente
      playAudio(data.aiAudioData);

    } catch (error) {
      console.error(error);
      
      // Tratamento específico para arquivo muito grande
      if (error.response?.status === 413 || error.response?.data?.error === 'FILE_TOO_LARGE') {
        alert("Sua gravação ficou longa demais, tente novamente");
      } else {
        alert("Erro ao falar com a IA. O Backend está rodando?");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const playAudio = (base64Audio) => {
    const audio = new Audio(`data:audio/mp3;base64,${base64Audio}`);
    audio.play();
  };

  // Translate message
  const translateMessage = async (messageIndex, text, type) => {
    setTranslatingIndex(messageIndex);
    try {
      const response = await axios.post('http://localhost:8080/api/conversations/translate', {
        text: text,
        targetLanguage: 'pt-BR'
      });

      setTranslations(prev => ({
        ...prev,
        [messageIndex]: {
          ...prev[messageIndex],
          [type]: response.data.translatedText
        }
      }));
    } catch (error) {
      console.error('Translation error:', error);
      alert('Erro ao traduzir. Tente novamente.');
    } finally {
      setTranslatingIndex(null);
    }
  };

  // Show tutorial on first visit
  useEffect(() => {
    const hasSeenTutorial = localStorage.getItem('hasSeenTutorial');
    if (!hasSeenTutorial) {
      setShowTutorial(true);
      localStorage.setItem('hasSeenTutorial', 'true');
    }
  }, []);

  return (
    <div style={{ maxWidth: '600px', margin: '0 auto', padding: '20px', fontFamily: 'sans-serif' }}>
      {/* Tutorial Modal */}
      {showTutorial && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: '20px'
        }}>
          <div style={{
            backgroundColor: 'white',
            borderRadius: '12px',
            maxWidth: '500px',
            width: '100%',
            maxHeight: '80vh',
            overflowY: 'auto',
            padding: '24px',
            position: 'relative'
          }}>
            <button
              onClick={() => setShowTutorial(false)}
              style={{
                position: 'absolute',
                top: '16px',
                right: '16px',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                padding: '4px'
              }}
            >
              <X size={24} color="#64748b" />
            </button>
            
            <h2 style={{ marginTop: 0, marginBottom: '20px', color: '#1e293b' }}>📚 Como usar o Orato</h2>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
                  <div style={{ 
                    backgroundColor: '#ef4444', 
                    borderRadius: '50%', 
                    width: '40px', 
                    height: '40px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'white',
                    fontWeight: 'bold'
                  }}>1</div>
                  <h3 style={{ margin: 0 }}>Clique no microfone</h3>
                </div>
                <p style={{ margin: 0, marginLeft: '52px', color: '#64748b' }}>
                  Pressione o botão vermelho do microfone e permita o acesso ao seu microfone quando solicitado.
                </p>
              </div>

              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
                  <div style={{ 
                    backgroundColor: '#3b82f6', 
                    borderRadius: '50%', 
                    width: '40px', 
                    height: '40px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'white',
                    fontWeight: 'bold'
                  }}>2</div>
                  <h3 style={{ margin: 0 }}>Fale em inglês</h3>
                </div>
                <p style={{ margin: 0, marginLeft: '52px', color: '#64748b' }}>
                  Fale naturalmente em inglês sobre o contexto escolhido. Seja você mesmo!
                </p>
              </div>

              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
                  <div style={{ 
                    backgroundColor: '#10b981', 
                    borderRadius: '50%', 
                    width: '40px', 
                    height: '40px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'white',
                    fontWeight: 'bold'
                  }}>3</div>
                  <h3 style={{ margin: 0 }}>Envie sua gravação</h3>
                </div>
                <p style={{ margin: 0, marginLeft: '52px', color: '#64748b' }}>
                  Clique no botão azul para parar de gravar. Sua fala será enviada automaticamente para a IA.
                </p>
              </div>

              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
                  <div style={{ 
                    backgroundColor: '#8b5cf6', 
                    borderRadius: '50%', 
                    width: '40px', 
                    height: '40px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'white',
                    fontWeight: 'bold'
                  }}>4</div>
                  <h3 style={{ margin: 0 }}>Ouça e responda</h3>
                </div>
                <p style={{ margin: 0, marginLeft: '52px', color: '#64748b' }}>
                  A IA responderá com voz e texto. Continue a conversa praticando seu inglês!
                </p>
              </div>

              <div style={{
                backgroundColor: '#f0f9ff',
                padding: '16px',
                borderRadius: '8px',
                border: '1px solid #bfdbfe'
              }}>
                <h4 style={{ margin: '0 0 8px 0', color: '#1e40af' }}>💡 Dicas</h4>
                <ul style={{ margin: 0, paddingLeft: '20px', color: '#64748b' }}>
                  <li>Fale de forma clara e natural</li>
                  <li>Use o botão "Alterar" para mudar o contexto da conversa</li>
                  <li>Você pode ouvir novamente as respostas da IA clicando no ícone de volume</li>
                  <li>Pratique todos os dias para melhores resultados!</li>
                </ul>
              </div>
            </div>

            <button
              onClick={() => setShowTutorial(false)}
              style={{
                width: '100%',
                marginTop: '24px',
                padding: '12px',
                backgroundColor: '#3b82f6',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                fontSize: '16px',
                fontWeight: '600',
                cursor: 'pointer'
              }}
            >
              Começar a praticar!
            </button>
          </div>
        </div>
      )}

      {/* Header with user info and logout */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h1 style={{ margin: 0 }}>🇺🇸 Orato</h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <User size={20} />
            <span>{user?.name}</span>
            <span style={{ 
              backgroundColor: user?.role === 'PRO' || user?.role === 'PREMIUM' ? '#10b981' : '#e5e7eb',
              color: user?.role === 'PRO' || user?.role === 'PREMIUM' ? 'white' : '#374151',
              padding: '2px 8px',
              borderRadius: '12px',
              fontSize: '12px',
              fontWeight: '600'
            }}>
              {user?.role}
            </span>
          </div>
          <button 
            onClick={() => setShowTutorial(true)}
            style={{ 
              backgroundColor: '#3b82f6', 
              color: 'white', 
              border: 'none',
              borderRadius: '50%',
              width: '36px',
              height: '36px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '20px',
              fontWeight: 'bold'
            }}
            title="Tutorial de uso"
          >
            ?
          </button>
          <button 
            onClick={handleLogout}
            style={{ 
              backgroundColor: '#ef4444', 
              color: 'white', 
              border: 'none',
              borderRadius: '5px',
              padding: '8px 12px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '5px'
            }}
          >
            <LogOut size={16} />
            Sair
          </button>
        </div>
      </div>
      
      {/* Current Objective Display */}
      <div style={{ 
        marginBottom: '20px', 
        padding: '12px 16px', 
        backgroundColor: '#f0f9ff',
        border: '2px solid #3b82f6',
        borderRadius: '8px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <div>
          <span style={{ fontSize: '14px', color: '#64748b', fontWeight: '500' }}>Contexto atual:</span>
          <div style={{ fontSize: '18px', fontWeight: '600', color: '#1e293b', marginTop: '4px' }}>
            {objectiveLabels[getCurrentObjective()]}
          </div>
        </div>
        <div style={{ position: 'relative' }}>
          <button 
            onClick={() => setShowObjectiveMenu(!showObjectiveMenu)}
            style={{ 
              backgroundColor: 'white', 
              border: '1px solid #e2e8f0',
              borderRadius: '6px',
              padding: '8px 12px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '14px',
              fontWeight: '500'
            }}
          >
            <Settings size={16} />
            Alterar
          </button>
          
          {showObjectiveMenu && (
            <div style={{
              position: 'absolute',
              top: '100%',
              right: 0,
              marginTop: '8px',
              backgroundColor: 'white',
              border: '1px solid #e2e8f0',
              borderRadius: '8px',
              boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
              minWidth: '200px',
              zIndex: 10
            }}>
              {Object.entries(objectiveLabels).map(([key, label]) => (
                <button
                  key={key}
                  onClick={() => handleChangeObjective(key)}
                  style={{
                    width: '100%',
                    padding: '12px 16px',
                    border: 'none',
                    backgroundColor: getCurrentObjective() === key ? '#eff6ff' : 'white',
                    cursor: 'pointer',
                    textAlign: 'left',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontSize: '14px',
                    fontWeight: getCurrentObjective() === key ? '600' : '400',
                    color: getCurrentObjective() === key ? '#2563eb' : '#334155',
                    borderRadius: key === 'TRAVEL' ? '8px 8px 0 0' : key === 'DAILY_LIFE' ? '0 0 8px 8px' : '0'
                  }}
                  onMouseEnter={(e) => {
                    if (getCurrentObjective() !== key) {
                      e.target.style.backgroundColor = '#f8fafc';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (getCurrentObjective() !== key) {
                      e.target.style.backgroundColor = 'white';
                    }
                  }}
                >
                  {label}
                  {getCurrentObjective() === key && <Check size={16} />}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Área de Chat */}
      <div style={{ 
        border: '1px solid #ddd', 
        borderRadius: '8px', 
        height: '400px', 
        overflowY: 'auto', 
        padding: '15px',
        marginBottom: '20px',
        backgroundColor: '#f9f9f9',
        display: 'flex',
        flexDirection: 'column',
        gap: '15px'
      }}>
        {conversation.length === 0 && <p style={{color: '#999', textAlign: 'center', marginTop: '150px'}}>Press the microphone to start talking...</p>}
        
        {conversation.map((msg, index) => (
          <div key={index}>
            {/* Balão do Usuário */}
            <div style={{ alignSelf: 'flex-end', backgroundColor: '#e3f2fd', padding: '10px', borderRadius: '10px 10px 0 10px', marginBottom: '5px', marginLeft: '40px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
                <strong>You:</strong>
                <button 
                  onClick={() => translateMessage(index, msg.user, 'user')}
                  disabled={translatingIndex === index}
                  title="Traduzir para português"
                  style={{border: 'none', background: 'transparent', cursor: 'pointer', opacity: translatingIndex === index ? 0.5 : 1}}
                >
                  <Languages size={16} color="#1976d2" />
                </button>
              </div>
              <div>{msg.user}</div>
              {translations[index]?.user && (
                <div style={{ 
                  marginTop: '8px', 
                  paddingTop: '8px', 
                  borderTop: '1px solid #90caf9',
                  fontSize: '14px',
                  color: '#555',
                  fontStyle: 'italic'
                }}>
                  🇧🇷 {translations[index].user}
                </div>
              )}
            </div>

            {/* Balão da IA */}
            <div style={{ alignSelf: 'flex-start', backgroundColor: '#fff', border: '1px solid #eee', padding: '10px', borderRadius: '10px 10px 10px 0', marginRight: '40px' }}>
              <div style={{display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '5px', justifyContent: 'space-between'}}>
                <div style={{display: 'flex', alignItems: 'center', gap: '8px'}}>
                  <strong>AI:</strong> 
                  <button onClick={() => playAudio(msg.audio)} title="Replay Audio" style={{border: 'none', background: 'transparent', cursor: 'pointer'}}>
                    <Volume2 size={16} />
                  </button>
                </div>
                <button 
                  onClick={() => translateMessage(index, msg.ai, 'ai')}
                  disabled={translatingIndex === index}
                  title="Traduzir para português"
                  style={{border: 'none', background: 'transparent', cursor: 'pointer', opacity: translatingIndex === index ? 0.5 : 1}}
                >
                  <Languages size={16} color="#666" />
                </button>
              </div>
              <div>{msg.ai}</div>
              {translations[index]?.ai && (
                <div style={{ 
                  marginTop: '8px', 
                  paddingTop: '8px', 
                  borderTop: '1px solid #eee',
                  fontSize: '14px',
                  color: '#555',
                  fontStyle: 'italic'
                }}>
                  🇧🇷 {translations[index].ai}
                </div>
              )}
            </div>
          </div>
        ))}

        {isLoading && <div style={{display: 'flex', alignItems: 'center', gap: '10px', color: '#666'}}>
          <Loader2 className="spin" size={20}/> 
          <em>Thinking...</em>
        </div>}
      </div>

      {/* Controles */}
      <div style={{ display: 'flex', justifyContent: 'center', gap: '15px', alignItems: 'center' }}>
        {!isRecording ? (
          <button 
            onClick={startRecording}
            disabled={isLoading}
            style={{ 
              backgroundColor: isLoading ? '#ccc' : '#ef4444', 
              color: 'white', 
              border: 'none', 
              borderRadius: '50%', 
              width: '60px', 
              height: '60px', 
              cursor: isLoading ? 'not-allowed' : 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center'
            }}
          >
            <Mic size={28} />
          </button>
        ) : (
          <>
            <button 
              onClick={cancelRecording}
              style={{ 
                backgroundColor: '#ef4444', 
                color: 'white', 
                border: 'none', 
                borderRadius: '50%', 
                width: '50px', 
                height: '50px', 
                cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center'
              }}
              title="Cancelar gravação"
            >
              <X size={24} />
            </button>
            <button 
              onClick={stopRecording}
              style={{ 
                backgroundColor: '#10b981', 
                color: 'white', 
                border: 'none', 
                borderRadius: '50%', 
                width: '60px', 
                height: '60px', 
                cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center'
              }}
              title="Parar e enviar"
            >
              <Check size={32} />
            </button>
          </>
        )}
      </div>
      
      <p style={{textAlign: 'center', color: '#888', marginTop: '10px'}}>
        {isRecording ? "Recording... Click ✓ to send or ✕ to cancel." : "Click to speak"}
      </p>
    </div>
  );
}

export default Practice;
