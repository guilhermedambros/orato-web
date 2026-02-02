import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

function Onboarding() {
  const [step, setStep] = useState(1);
  const [englishLevel, setEnglishLevel] = useState('');
  const [objectives, setObjectives] = useState([]);
  const [loading, setLoading] = useState(false);
  
  const { completeOnboarding } = useAuth();
  const navigate = useNavigate();

  const toggleObjective = (objective) => {
    setObjectives(prev =>
      prev.includes(objective)
        ? prev.filter(o => o !== objective)
        : [...prev, objective]
    );
  };

  const handleComplete = async () => {
    if (!englishLevel || objectives.length === 0) {
      alert('Por favor, complete todas as etapas');
      return;
    }

    setLoading(true);

    try {
      await completeOnboarding(englishLevel, objectives);
      navigate('/practice');
    } catch (error) {
      console.error('Erro no onboarding', error);
      alert('Erro ao completar configuração');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: '600px', margin: '50px auto', padding: '20px' }}>
      <h1 style={{ textAlign: 'center', marginBottom: '10px' }}>
        Bem-vindo ao Orato! 🎉
      </h1>
      <p style={{ textAlign: 'center', color: '#666', marginBottom: '40px' }}>
        Vamos personalizar sua experiência
      </p>

      {/* Progress indicator */}
      <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '40px', gap: '10px' }}>
        <div style={{ 
          width: '40px', 
          height: '40px', 
          borderRadius: '50%', 
          backgroundColor: step >= 1 ? '#3b82f6' : '#ddd',
          color: 'white',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontWeight: 'bold'
        }}>1</div>
        <div style={{ 
          width: '40px', 
          height: '40px', 
          borderRadius: '50%', 
          backgroundColor: step >= 2 ? '#3b82f6' : '#ddd',
          color: 'white',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontWeight: 'bold'
        }}>2</div>
      </div>

      {step === 1 && (
        <div>
          <h2 style={{ marginBottom: '20px' }}>Qual é o seu nível de inglês?</h2>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
            {[
              { value: 'BEGINNER', label: 'Iniciante', desc: 'Estou começando agora' },
              { value: 'INTERMEDIATE', label: 'Intermediário', desc: 'Consigo me comunicar, mas com dificuldades' },
              { value: 'ADVANCED', label: 'Avançado', desc: 'Falo com fluência, quero aprimorar' },
            ].map((level) => (
              <button
                key={level.value}
                onClick={() => setEnglishLevel(level.value)}
                style={{
                  padding: '20px',
                  border: englishLevel === level.value ? '2px solid #3b82f6' : '1px solid #ddd',
                  borderRadius: '10px',
                  backgroundColor: englishLevel === level.value ? '#eff6ff' : 'white',
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'all 0.2s'
                }}
              >
                <div style={{ fontWeight: '600', fontSize: '18px', marginBottom: '5px' }}>
                  {level.label}
                </div>
                <div style={{ color: '#666', fontSize: '14px' }}>
                  {level.desc}
                </div>
              </button>
            ))}
          </div>

          <button
            onClick={() => setStep(2)}
            disabled={!englishLevel}
            style={{
              width: '100%',
              marginTop: '30px',
              padding: '12px',
              fontSize: '16px',
              fontWeight: '600',
              backgroundColor: englishLevel ? '#3b82f6' : '#ccc',
              color: 'white',
              border: 'none',
              borderRadius: '5px',
              cursor: englishLevel ? 'pointer' : 'not-allowed'
            }}
          >
            Próximo
          </button>
        </div>
      )}

      {step === 2 && (
        <div>
          <h2 style={{ marginBottom: '20px' }}>Por que você quer aprender inglês?</h2>
          <p style={{ color: '#666', marginBottom: '20px' }}>Selecione um ou mais objetivos:</p>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
            {[
              { value: 'TRAVEL', label: 'Viagens', icon: '✈️' },
              { value: 'WORK', label: 'Trabalho/Carreira', icon: '💼' },
              { value: 'STUDIES', label: 'Estudos/Acadêmico', icon: '📚' },
              { value: 'PERSONAL_DEVELOPMENT', label: 'Desenvolvimento Pessoal', icon: '🌱' },
              { value: 'IMMIGRATION', label: 'Imigração', icon: '🌍' },
            ].map((obj) => (
              <button
                key={obj.value}
                onClick={() => toggleObjective(obj.value)}
                style={{
                  padding: '20px',
                  border: objectives.includes(obj.value) ? '2px solid #10b981' : '1px solid #ddd',
                  borderRadius: '10px',
                  backgroundColor: objectives.includes(obj.value) ? '#ecfdf5' : 'white',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '15px',
                  transition: 'all 0.2s'
                }}
              >
                <span style={{ fontSize: '24px' }}>{obj.icon}</span>
                <span style={{ fontWeight: '600', fontSize: '16px' }}>{obj.label}</span>
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', gap: '10px', marginTop: '30px' }}>
            <button
              onClick={() => setStep(1)}
              style={{
                flex: 1,
                padding: '12px',
                fontSize: '16px',
                fontWeight: '600',
                backgroundColor: 'white',
                color: '#3b82f6',
                border: '1px solid #3b82f6',
                borderRadius: '5px',
                cursor: 'pointer'
              }}
            >
              Voltar
            </button>
            <button
              onClick={handleComplete}
              disabled={objectives.length === 0 || loading}
              style={{
                flex: 2,
                padding: '12px',
                fontSize: '16px',
                fontWeight: '600',
                backgroundColor: (objectives.length > 0 && !loading) ? '#10b981' : '#ccc',
                color: 'white',
                border: 'none',
                borderRadius: '5px',
                cursor: (objectives.length > 0 && !loading) ? 'pointer' : 'not-allowed'
              }}
            >
              {loading ? 'Concluindo...' : 'Começar a Praticar!'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default Onboarding;
