const API_URL = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
    ? 'http://localhost:3000' 
    : 'https://tryonbr-backend.onrender.com'; // <--- Coloque sua URL do Render aqui

// const API_URL = 'http://localhost:3000';     

// Elementos
const modelInput = document.getElementById('modelImage');
const dressInput = document.getElementById('dressImage');
const tryOnBtn = document.getElementById('tryOnBtn');

// Preview e Validação Automática da Foto da Pessoa
function setupPreview(inputId, previewId, placeholderId) {
    document.getElementById(inputId).addEventListener('change', function(e) {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (event) => {
                document.getElementById(previewId).src = event.target.result;
                document.getElementById(previewId).style.display = 'block';
                document.getElementById(placeholderId).style.display = 'none';
            };
            reader.readAsDataURL(file);
            
            // Dispara validação da foto original assim que selecionada
            if (inputId === 'modelImage') validarFotoOriginal(file) 
            else if (inputId === 'dressImage') validarFotoRoupa(file) 
        }
    });
}

setupPreview('modelImage', 'modelPreview', 'modelPlaceholder');
setupPreview('dressImage', 'dressPreview', 'dressPlaceholder');

// Validação da Foto da Pessoa (A nota 8/10 que você mencionou)
async function validarFotoOriginal(file) {
    const feedbackField = document.getElementById('validationFeedback');
    feedbackField.value = "Analisando compatibilidade técnica da foto...";

    const formData = new FormData();
    formData.append('modelImage', file);

    try {
        const response = await fetch(`${API_URL}/validate-image`, {
            method: 'POST',
            body: formData
        });
        const data = await response.json();
        // Aqui é onde aparece a nota de calibragem da entrada
        feedbackField.value = `Nota de Entrada: ${data.score}/10\nFeedback: ${data.feedback_pt}`;
    } catch (error) {
        feedbackField.value = "Erro ao conectar com validador.";
    }
}

async function validarFotoRoupa(file) {
    const feedbackField = document.getElementById('dressValidationFeedback');
    feedbackField.value = "Analisando viabilidade técnica do produto...";

    const formData = new FormData();
    formData.append('dressImage', file); // Certifique-se que o backend espera 'dressImage'

    try {
        const response = await fetch(`${API_URL}/validate-dress`, { // Nova rota
            method: 'POST',
            body: formData
        });
        const data = await response.json();
        feedbackField.value = `Nota Peça: ${data.score}/10\nFeedback: ${data.feedback_pt}`;
        
        // Estilização opcional baseada na nota
        feedbackField.style.borderColor = data.score >= 7 ? "#28a745" : "#dc3545";
    } catch (error) {
        feedbackField.value = "Erro ao validar produto.";
    }
}

// Execução do Try-On
tryOnBtn.addEventListener('click', async () => {
    if (!modelInput.files[0] || !dressInput.files[0]) {
        alert("Selecione ambas as imagens.");
        return;
    }

    const formData = new FormData();
    formData.append('modelImage', modelInput.files[0]);
    formData.append('dressImage', dressInput.files[0]);
    
    // Organizando as medidas para o formato esperado pelo seu server
    const measurements = {
        model: { h: document.getElementById('mH').value, b: document.getElementById('mB').value, w: document.getElementById('mW').value, q: document.getElementById('mQ').value },
        dress: { l: document.getElementById('dL').value, b: document.getElementById('dB').value, w: document.getElementById('dW').value, q: document.getElementById('dQ').value }
    };
    
    formData.append('measurements', JSON.stringify(measurements));
    formData.append('priority', document.getElementById('priority').value);
    formData.append('bodyParts', document.getElementById('bodyParts').value);
    formData.append('swimwear', document.getElementById('swimwear').value);
    formData.append('altPrompt', document.getElementById('altPrompt').value);

    // UI Updates
    tryOnBtn.disabled = true;
    document.getElementById('loading').style.display = 'block';
    document.getElementById('placeholder').style.display = 'none';
    document.getElementById('resultImage').style.display = 'none';

    try {
        const response = await fetch(`${API_URL}/try-on`, {
            method: 'POST',
            body: formData
        });

        const data = await response.json();

        if (data.imageUrl) {
            const img = document.getElementById('resultImage');
            img.src = `${API_URL}${data.imageUrl}`;
            img.style.display = 'block';
            
            // Exibe a crítica da auditoria de saída apenas como log técnico
            document.getElementById('feedbackArea').style.display = 'block';
            document.getElementById('feedbackText').value = data.audit_report ? data.audit_report.critica : "Processado.";
        } else {
            alert("Falha: " + (data.error || "A IA não gerou a imagem."));
        }
    } catch (error) {
        alert("Erro de conexão.");
    } finally {
        document.getElementById('loading').style.display = 'none';
        tryOnBtn.disabled = false;
    }
});