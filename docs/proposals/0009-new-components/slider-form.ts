/**
 * The slider page's form: what it sent, read back from the form's own data, to show the slider is
 * joined to it as every field is.
 */
import './slider.js';

const form = document.querySelector('#volume-form');
const sent = document.querySelector('#sent');

form?.addEventListener('submit', (event) => {
    event.preventDefault();

    if (form instanceof HTMLFormElement && sent !== null) {
        const entries = [...new FormData(form).entries()].map(
            ([name, value]) => `${name}=${typeof value === 'string' ? value : value.name}`,
        );

        sent.textContent = `Sent: ${entries.join(', ')}`;
    }
});
