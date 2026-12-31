/* Tombol "Masuk dengan Google" di halaman login */
document.addEventListener('DOMContentLoaded', async () => {
    const form = document.querySelector('#register-form');
    let clientId;
    try {
        clientId = (await apiFetch('/auth/google', { auth: false })).data.client_id;
    } catch (e) { return; }
    if (!clientId || !form) return;

    const box = document.createElement('div');
    box.innerHTML = '<p style="text-align:center;margin:16px 0 10px;color:#888;font-size:13px">atau</p><div style="display:flex;justify-content:center"></div>';
    form.parentElement.append(box);

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.onload = () => {
        google.accounts.id.initialize({
            client_id: clientId,
            callback: async ({ credential }) => {
                try {
                    const res = await apiFetch('/auth/google', { method: 'POST', body: { credential }, auth: false });
                    saveSession(res.data.token, res.data.user);
                    location.href = 'index.html';
                } catch (e) { showToast(e.message); }
            }
        });
        google.accounts.id.renderButton(box.lastChild, { theme: 'outline', size: 'large', text: 'continue_with', locale: 'id', width: 300 });
    };
    document.head.append(script);
});