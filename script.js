document.addEventListener('DOMContentLoaded', () => {
    // Configuração de URL dinâmica (Troque 'SUA-URL' pela do Render)
    // URL do Backend (Ajuste se necessário)
    const backendUrl = 'http://localhost:3000';
    // const backendUrl = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
    //     ? 'http://localhost:3000'
    //     : 'https://sua-url-no-render.onrender.com';

    let lastContext = {};

    // Preview e Validação
    document.getElementById('modelImage').onchange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        document.getElementById('modelPreview').src = URL.createObjectURL(file);
        document.getElementById('modelPreview').style.display = 'block';
        
        const feedback = document.getElementById('validationFeedback');
        feedback.value = "Analisando foto...";
        
        const fd = new FormData();
        fd.append('modelImage', file);

        try {
            const res = await fetch(`${backendUrl}/validate-image`, { method: 'POST', body: fd });
            const data = await res.json();
            
            // Fallback para evitar undefined
            const nota = data.score !== undefined ? data.score : "0";
            const texto = data.feedback_pt || "Análise indisponível";
            
            feedback.value = `Nota: ${nota}/10 - ${texto}`;
            feedback.style.backgroundColor = nota >= 7 ? "#d4edda" : "#f8d7da";
        } catch (err) {
            feedback.value = "Erro: Servidor não respondeu.";
        }
    };

    document.getElementById('dressImage').onchange = (e) => {
        document.getElementById('dressPreview').src = URL.createObjectURL(e.target.files[0]);
        document.getElementById('dressPreview').style.display = 'block';
    };

    // Ação Principal
    document.getElementById('tryOnBtn').onclick = async () => {
        const btn = document.getElementById('tryOnBtn');
        const fd = new FormData();
        fd.append('modelImage', document.getElementById('modelImage').files[0]);
        fd.append('dressImage', document.getElementById('dressImage').files[0]);
        fd.append('prompt', document.getElementById('userPrompt').value);

        // const measures = {
        //     model: { h: document.getElementById('mH').value, b: document.getElementById('mB').value, w: document.getElementById('mW').value, q: document.getElementById('mQ').value },
        //     dress: { l: document.getElementById('dL').value, b: document.getElementById('dB').value, w: document.getElementById('dW').value, q: document.getElementById('dQ').value }
        // };
        // fd.append('measurements', JSON.stringify(measures));

        btn.innerText = "Processando...";
        document.getElementById('loading').style.display = 'block';

        try {
            const res = await fetch(`${backendUrl}/try-on`, { method: 'POST', body: fd });
            if (!res.ok) {
                const errorData = await res.json();
                throw new Error(errorData.error || "Erro desconhecido");
            }
            const data = await res.json();

            if (data.imageUrl) {
                const img = document.getElementById('resultImage');
                img.src = `${backendUrl}${data.imageUrl}`;
                img.style.display = 'block';
                document.getElementById('placeholder').style.display = 'none';
                document.getElementById('feedbackArea').style.display = 'block';
                // lastContext = { prompt: data.fullPrompt, measures, imageUrl: img.src };
                lastContext = { prompt: data.fullPrompt, imageUrl: img.src };
            }
            btn.innerText = "GERAR PROVA";
            document.getElementById('loading').style.display = 'none';
        } catch (e) {
                console.error(e);
                alert("Erro na geração: " + e.message);
        }        
    };

    // Envio de Feedback
    document.getElementById('sendFeedbackBtn').onclick = async () => {
        const comment = document.getElementById('feedbackText').value;
        await fetch(`${backendUrl}/feedback`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ...lastContext, comment })
        });
        alert("Feedback salvo com sucesso!");
    };
});