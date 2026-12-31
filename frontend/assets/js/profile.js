/* Halaman Profil Saya */
function fillProfile(user) {
    document.querySelector('#p-name').value = user.name || '';
    document.querySelector('#p-email').value = user.email || '';
    document.querySelector('#p-phone').value = user.phone || '';
    document.querySelector('#profile-since').textContent = user.created_at
        ? 'Bergabung sejak ' + new Date(user.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
        : '';
}

function bindForm(selector, action) {
    const form = document.querySelector(selector);
    form.addEventListener('submit', async e => {
        e.preventDefault();
        const button = form.querySelector('button');
        button.disabled = true;
        try {
            await action(form, Object.fromEntries(new FormData(form)));
        } catch (err) {
            showToast(Object.values(err.errors || {})[0]?.[0] || err.message);
        } finally {
            button.disabled = false;
        }
    });
}

document.addEventListener('DOMContentLoaded', async () => {
    if (!getToken()) {
        location.replace('login.html');
        return;
    }

    bindForm('#profile-form', async (form, body) => {
        const res = await apiFetch('/auth/profile', { method: 'PATCH', body });
        saveSession(getToken(), res.data);
        fillProfile(res.data);
        const greeting = document.querySelector('.account-name');
        if (greeting) greeting.textContent = res.data.name;
        showToast('Profil berhasil disimpan.');
    });

    bindForm('#password-form', async (form, body) => {
        await apiFetch('/auth/change-password', { method: 'POST', body });
        form.reset();
        showToast('Kata sandi berhasil diganti.');
    });

    try {
        const res = await apiFetch('/auth/me');
        fillProfile(res.data);
    } catch (err) {
        document.querySelector('#profile-since').textContent = err.message;
    }
});