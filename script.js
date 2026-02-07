// --- CONFIGURAÇÃO ---
const API_URL = 'http://localhost:3000';

// --- ELEMENTOS DA INTERFACE ---
const modelInput = document.getElementById('modelImage');
const dressInput = document.getElementById('dressImage');
const tryOnBtn = document.getElementById('tryOnBtn');
const resultImage = document.getElementById('resultImage');
const loading = document.getElementById('loading');
const placeholder = document.getElementById('placeholder');
const feedbackArea = document.getElementById('feedbackArea');

// --- PREVIEW DAS IMAGENS SELECIONADAS ---
function setupPreview(inputId, previewId) {
    document.getElementById(inputId).addEventListener('change', function(e) {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (event) => {
                const img = document.getElementById(previewId);
                img.src = event.target.result;
                img.style.display = 'block';
            };
            reader.readAsDataURL(file);
            
            // Se for a imagem da pessoa, podemos disparar a validação automática aqui
            if (inputId === 'modelImage') validarImagemPessoa(file);
        }
    });
}

setupPreview('modelImage', 'modelPreview');
setupPreview('dressImage', 'dressPreview');

// --- 1. VALIDAÇÃO DA IMAGEM (ROTA /validate-image) ---
async function validarImagemPessoa(file) {
    const feedbackField = document.getElementById('validationFeedback');
    feedbackField.value = "Analisando qualidade da foto...";

    const formData = new FormData();
    formData.append('modelImage', file);

    try {
        const response = await fetch(`${API_URL}/validate-image`, {
            method: 'POST',
            body: formData
        });
        const data = await response.json();
        feedbackField.value = `Nota: ${data.score}/10 - ${data.feedback_pt}`;
    } catch (error) {
        feedbackField.value = "Erro ao validar imagem.";
    }
}

// --- 2. EXECUÇÃO DO TRY-ON (ROTA /try-on) ---
tryOnBtn.addEventListener('click', async () => {
    // Verificação básica
    if (!modelInput.files[0] || !dressInput.files[0]) {
        alert("Selecione as duas fotos antes de gerar.");
        return;
    }

    // Coleta todas as medidas dos inputs do seu HTML
    const measurements = {
        model: {
            h: document.getElementById('mH').value, // Altura
            b: document.getElementById('mB').value, // Busto
            w: document.getElementById('mW').value, // Cintura
            q: document.getElementById('mQ').value  // Quadril
        },
        dress: {
            l: document.getElementById('dL').value, // Comprimento
            b: document.getElementById('dB').value, // Busto Peça
            w: document.getElementById('dW').value, // Cintura Peça
            q: document.getElementById('dQ').value  // Quadril Peça
        }
    };

    const formData = new FormData();
    formData.append('modelImage', modelInput.files[0]);
    formData.append('dressImage', dressInput.files[0]);
    formData.append('measurements', JSON.stringify(measurements));
    formData.append('prompt', document.getElementById('userPrompt').value);
    formData.append('altPrompt', document.getElementById('altPrompt').value);    
    formData.append('bodyParts', document.getElementById('bodyParts').value);    
    formData.append('priority', document.getElementById('priority').value);
    formData.append('swimwear', document.getElementById('swimwear').value);

    // Interface de carregamento
    tryOnBtn.disabled = true;
    loading.style.display = 'block';
    placeholder.style.display = 'none';
    // resultImage.style.display = 'none';
    feedbackArea.style.display = 'none';

    try {
        const response = await fetch(`${API_URL}/try-on`, {
            method: 'POST',
            body: formData
        });

        const data = await response.json();

        if (data.imageUrl) {
            // Sucesso: Exibe o resultado
            resultImage.src = `${API_URL}${data.imageUrl}`;
            resultImage.style.display = 'block';
            loading.style.display = 'none';
            feedbackArea.style.display = 'block';
        } else {
            alert("Erro: " + (data.error || "A IA não conseguiu gerar a imagem."));
            loading.style.display = 'none';
            placeholder.style.display = 'block';
        }
    } catch (error) {
        console.error(error);
        alert("Erro de conexão com o servidor.");
        loading.style.display = 'none';
        placeholder.style.display = 'block';
    } finally {
        tryOnBtn.disabled = false;
    }
});

// --- 3. ENVIO DE FEEDBACK ---
document.getElementById('sendFeedbackBtn').addEventListener('click', async () => {
    const text = document.getElementById('feedbackText').value;
    if (!text) return;

    try {
        await fetch(`${API_URL}/feedback`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ feedback: text, timestamp: Date.now() })
        });
        alert("Feedback enviado! Obrigado.");
        document.getElementById('feedbackText').value = "";
    } catch (e) {
        alert("Erro ao enviar feedback.");
    }
});