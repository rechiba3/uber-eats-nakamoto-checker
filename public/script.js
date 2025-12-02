document.getElementById('checkForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const url = document.getElementById('urlInput').value;
    const loading = document.getElementById('loading');
    const result = document.getElementById('result');
    
    // UI更新
    loading.classList.remove('hidden');
    result.classList.add('hidden');
    
    try {
        const response = await fetch('/api/check', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ url })
        });
        
        const data = await response.json();
        
        if (!response.ok) {
            throw new Error(data.error);
        }
        
        // 結果表示
        document.getElementById('address').innerHTML = `<strong>住所:</strong> ${data.address}`;
        
        let statusHTML = `
            <div class="${data.deliverable ? 'deliverable' : 'not-deliverable'}">
                ${data.deliverable ? '✅' : '❌'} ${data.message}
            </div>
        `;
        
        if (data.specialMessage) {
            statusHTML += `<div class="special-message">${data.specialMessage}</div>`;
        }
        
        document.getElementById('deliveryStatus').innerHTML = statusHTML;
        
        result.classList.remove('hidden');
        
    } catch (error) {
        alert(`エラー: ${error.message}`);
    } finally {
        loading.classList.add('hidden');
    }
});